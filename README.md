# Lab 4: Secure Connect and Communication Platform

A backend practical using Node.js, Express, MongoDB, JWT, bcrypt, dotenv, Socket.IO and Node.js EventEmitter.

## 1. Requirements
- Node.js (LTS)
- MongoDB running locally, or a MongoDB Atlas connection string
- Postman (for testing APIs)

## 2. Setup
1. Extract the ZIP and open this folder in VS Code.
2. Open a terminal in this folder and run:
   ```bash
   npm install
   ```
3. Copy `.env.example` to a new file named `.env`.
4. Set `MONGODB_URI`, `DB_NAME` and a long random `JWT_SECRET` in `.env`.
5. Start MongoDB if using a local database.
6. Run:
   ```bash
   npm start
   ```
7. Server URL: `http://localhost:5000`

## 3. API testing in Postman

### Signup
- Method: `POST`
- URL: `http://localhost:5000/api/auth/signup`
- Body -> raw -> JSON:
  ```json
  {
    "username": "victor",
    "email": "victor@example.com",
    "password": "123456"
  }
  ```

### Login
- Method: `POST`
- URL: `http://localhost:5000/api/auth/login`
- Body -> raw -> JSON:
  ```json
  {
    "email": "victor@example.com",
    "password": "123456"
  }
  ```
- Copy the `token` from the response.

### Create note
- Method: `POST`
- URL: `http://localhost:5000/api/notes`
- Header: `Authorization: Bearer YOUR_TOKEN`
- Body:
  ```json
  {
    "title": "My First Note",
    "content": "This is my first secure note."
  }
  ```

### Get notes
- Method: `GET`
- URL: `http://localhost:5000/api/notes`
- Header: `Authorization: Bearer YOUR_TOKEN`

### Update note
- Method: `PUT`
- URL: `http://localhost:5000/api/notes/NOTE_ID`
- Header: `Authorization: Bearer YOUR_TOKEN`
- Body:
  ```json
  {
    "title": "Updated title",
    "content": "Updated note content"
  }
  ```

### Delete note
- Method: `DELETE`
- URL: `http://localhost:5000/api/notes/NOTE_ID`
- Header: `Authorization: Bearer YOUR_TOKEN`

### Protected route test
- `GET http://localhost:5000/api/notes` without a token should return `401 No token provided`.
- `GET http://localhost:5000/api/admin` requires a valid JWT with role `admin`; normal signups receive role `user`.

## 4. Real-time chat test

Use a Socket.IO client (for example, a small separate Node.js client) and pass the login token in the handshake authentication object:

```javascript
const { io } = require("socket.io-client");

const socket = io("http://localhost:5000", {
  auth: { token: "PASTE_LOGIN_TOKEN_HERE" }
});

socket.on("connect", () => {
  socket.emit("joinRoom", "general");
  socket.emit("chatMessage", {
    room: "general",
    message: "Hello everyone!"
  });
});

socket.on("joinedRoom", (room) => console.log("Joined:", room));
socket.on("newMessage", (data) => console.log("New message:", data));
socket.on("chatError", (error) => console.log(error));
```

For this test client only, install the client package in a separate folder:
```bash
npm install socket.io-client
```
The server uses the `socket.io` package already included in this project.

## 5. RBAC demonstration
Every new account is assigned the `user` role. To test the admin route, manually change one user's `role` field to `admin` in the `users` collection using MongoDB Compass, then log in again to receive a JWT containing the updated role. Visit `GET /api/admin`.

## 6. Main project structure
```text
secure-connect-platform/
├── middleware/
│   └── auth.js
├── routes/
│   ├── auth.js
│   └── notes.js
├── utils/
│   └── eventBus.js
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js
```

## 7. Concepts demonstrated
- bcrypt hashes passwords before saving them.
- JWT is created at login and verified by authentication middleware.
- Protected notes routes require `Authorization: Bearer <token>`.
- Notes are scoped to the authenticated user's ID, so users cannot access another user's notes.
- `authorize("admin")` demonstrates role-based access control.
- Socket.IO provides authenticated, room-based real-time messaging.
- Node.js EventEmitter handles user registration, note creation and chat events.
- dotenv loads configuration from `.env`.

**Important:** Never share your `.env` file or JWT secret. This is a learning project; production systems should also add rate limiting, stricter validation, HTTPS, refresh-token strategy and stronger operational controls.
