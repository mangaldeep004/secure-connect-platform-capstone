require("dotenv").config();

const http = require("http");
const express = require("express");
const { Server } = require("socket.io");
const { MongoClient } = require("mongodb");
const jwt = require("jsonwebtoken");

const authRoutes = require("./routes/auth");
const noteRoutes = require("./routes/notes");
const { eventBus } = require("./utils/eventBus");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());

let db;

app.get("/", (req, res) => {
  res.json({ message: "Secure Connect API is running" });
});

app.use("/api/auth", authRoutes(() => db));
app.use("/api/notes", noteRoutes(() => db));

app.get("/api/admin", require("./middleware/auth").authenticate, require("./middleware/auth").authorize("admin"), (req, res) => {
  res.json({ message: "Welcome, administrator", user: req.user });
});

// Demonstration of Node.js EventEmitter
eventBus.on("userRegistered", (data) => {
  console.log(`[EVENT] New user registered: ${data.email}`);
});
eventBus.on("noteCreated", (data) => {
  console.log(`[EVENT] Note created by user: ${data.owner}`);
});

// Socket.IO authentication: client must send { token: "JWT_TOKEN" }.
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) return next(new Error("Authentication token required"));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = { id: decoded.id, username: decoded.username };
    next();
  } catch (error) {
    next(new Error("Invalid or expired token"));
  }
});

io.on("connection", (socket) => {
  console.log(`User connected: ${socket.user.username}`);

  socket.on("joinRoom", (roomName) => {
    if (typeof roomName !== "string" || !/^[a-zA-Z0-9_-]{1,30}$/.test(roomName)) {
      socket.emit("chatError", "Invalid room name");
      return;
    }
    socket.join(roomName);
    socket.emit("joinedRoom", roomName);
    console.log(`${socket.user.username} joined ${roomName}`);
  });

  socket.on("chatMessage", (payload) => {
    if (!payload || typeof payload.room !== "string" || typeof payload.message !== "string") return;
    const message = payload.message.trim();
    if (!message || message.length > 500) return;

    const chatData = {
      username: socket.user.username,
      message,
      room: payload.room,
      sentAt: new Date().toISOString()
    };
    io.to(payload.room).emit("newMessage", chatData);
    eventBus.emit("chatMessageSent", chatData);
  });

  socket.on("disconnect", () => {
    console.log(`User disconnected: ${socket.user.username}`);
  });
});

eventBus.on("chatMessageSent", (data) => {
  console.log(`[CHAT EVENT] ${data.username}: ${data.message}`);
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    throw new Error("Please set MONGODB_URI and JWT_SECRET in your .env file");
  }

  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  db = client.db(process.env.DB_NAME || "secure_connect");

  await db.collection("users").createIndex({ email: 1 }, { unique: true });
  await db.collection("users").createIndex({ username: 1 }, { unique: true });

  server.listen(PORT, () => {
    console.log(`Server listening at http://localhost:${PORT}`);
    console.log("MongoDB connected");
  });
}

startServer().catch((error) => {
  console.error("Failed to start server:", error.message);
  process.exit(1);
});