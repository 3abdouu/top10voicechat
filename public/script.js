const socket = io();

let pc;
let localStream;
let nickname;
let isMuted = false;

async function join() {
  nickname = document.getElementById("nickname").value.trim();
  if (!nickname) return;

  document.getElementById("joinScreen").style.display = "none";
  document.getElementById("chatScreen").style.display = "flex";

  socket.emit("join", nickname);

  localStream = await navigator.mediaDevices.getUserMedia({ audio: true });

  pc = new RTCPeerConnection({
    iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
  });

  localStream.getTracks().forEach(track =>
    pc.addTrack(track, localStream)
  );

  pc.ontrack = e => {
    const audio = new Audio();
    audio.srcObject = e.streams[0];
    audio.play();
  };

  pc.onicecandidate = e => {
    if (e.candidate) {
      socket.emit("signal", {
        to: "all",
        signal: e.candidate
      });
    }
  };

  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);

  socket.emit("signal", {
    to: "all",
    signal: offer
  });
}

socket.on("signal", async data => {
  if (data.signal.type === "offer") {
    await pc.setRemoteDescription(new RTCSessionDescription(data.signal));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    socket.emit("signal", {
      to: data.from,
      signal: answer
    });
  } else if (data.signal.type === "answer") {
    await pc.setRemoteDescription(new RTCSessionDescription(data.signal));
  } else if (data.signal.candidate) {
    await pc.addIceCandidate(new RTCIceCandidate(data.signal));
  }
});

socket.on("user-list", users => {
  document.getElementById("userList").innerHTML =
    users.map(u => `<li>${u}</li>`).join("");
});

socket.on("chat-message", data => {
  addMsg(`${data.nickname}: ${data.msg}`);
});

socket.on("user-joined", name => addMsg(`🔵 ${name} joined`));
socket.on("user-left", name => addMsg(`🔴 ${name} left`));

function sendMsg() {
  const box = document.getElementById("msgBox");
  if (!box.value.trim()) return;
  socket.emit("chat-message", box.value.trim());
  box.value = "";
}

function addMsg(text) {
  const div = document.createElement("div");
  div.textContent = text;
  document.getElementById("messages").appendChild(div);
  div.scrollIntoView();
}

function toggleMute() {
  isMuted = !isMuted;
  localStream.getAudioTracks()[0].enabled = !isMuted;
  document.getElementById("muteBtn").innerText = isMuted ? "Unmute" : "Mute";
}

function leave() {
  if (pc) pc.close();
  if (localStream) localStream.getTracks().forEach(t => t.stop());
  window.location.reload();
}
