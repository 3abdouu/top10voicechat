const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, "public")));

let users = {}; // socket.id -> nickname

io.on("connection", (socket) => {
  socket.on("join", (name) => {
    users[socket.id] = name || "Guest";

    // notify others
    socket.broadcast.emit("user-joined", {
      id: socket.id,
      name: users[socket.id],
    });

    // send current users to new user
    socket.emit("user-list", users);
  });

  // text messages
  socket.on("chat-message", (msg) => {
    io.emit("chat-message", {
      name: users[socket.id],
      text: msg,
      time: new Date().toLocaleTimeString(),
    });
  });

  // WebRTC signaling relay
  socket.on("signal", (data) => {
    io.to(data.to).emit("signal", {
      from: socket.id,
      signal: data.signal,
    });
  });

  socket.on("disconnect", () => {
    io.emit("user-left", socket.id);
    delete users[socket.id];
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () =>
  console.log("Top10 Voice server running on port " + PORT)
);
