const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

app.use(express.static("public"));

let users = {}; // socket.id -> nickname

io.on("connection", socket => {

  socket.on("join", nickname => {
    users[socket.id] = nickname;

    io.emit("user-list", Object.values(users));
    io.emit("user-joined", nickname);
  });

  socket.on("signal", data => {
    io.to(data.to).emit("signal", {
      from: socket.id,
      signal: data.signal
    });
  });

  socket.on("chat-message", msg => {
    io.emit("chat-message", {
      nickname: users[socket.id],
      msg
    });
  });

  socket.on("disconnect", () => {
    const name = users[socket.id];
    delete users[socket.id];
    io.emit("user-left", name);
    io.emit("user-list", Object.values(users));
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("Server running on", PORT));
