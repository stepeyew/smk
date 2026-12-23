const WebSocket = require("ws");

const wss = new WebSocket.Server({ port: 8080 });
console.log("WebSocket Chat & Monitoring Server berjalan di ws://0.0.0.0:8080");

const chatRooms = [
  {
    id: "general",
    name: "Forum Umum Kos (Semua)",
    type: "public",
    createdBy: "Sistem",
    members: [],
  },
];

const roomMessages = {
  general: [],
};

const connectedClients = new Map();

function sendToClient(ws, payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function getVisibleRoomsForUser(user) {
  return chatRooms.filter((room) => {
    if (room.type === "public") return true;
    if (room.type === "private_dm") {
      if (user.role === "admin") return true;
      return room.id === `dm_${user.username}` || room.members.includes(user.username);
    }
    if (room.type === "tenant_group") {
      if (user.role === "admin") return false;
      return room.members.length === 0 || room.members.includes(user.username);
    }
    if (room.type === "admin_group") {
      if (user.role === "admin") return true;
      return room.members.length === 0 || room.members.includes(user.username);
    }
    return false;
  });
}

function broadcastRoomList() {
  for (const [ws, user] of connectedClients.entries()) {
    sendToClient(ws, {
      event: "ROOM_LIST",
      rooms: getVisibleRoomsForUser(user),
      activeClients: connectedClients.size,
    });
  }
}

function broadcastMessageToRoom(roomId, msgObj) {
  const room = chatRooms.find((r) => r.id === roomId);
  if (!room) return;

  if (!roomMessages[roomId]) roomMessages[roomId] = [];
  roomMessages[roomId].push(msgObj);
  if (roomMessages[roomId].length > 50) roomMessages[roomId].shift();

  for (const [ws, user] of connectedClients.entries()) {
    const visible = getVisibleRoomsForUser(user);
    if (visible.some((r) => r.id === roomId)) {
      sendToClient(ws, {
        event: "NEW_MESSAGE",
        roomId,
        message: msgObj,
        activeClients: connectedClients.size,
      });
    }
  }
}

wss.on("connection", (ws) => {
  connectedClients.set(ws, { username: "tamu", nama: "Tamu", role: "penghuni" });

  ws.on("message", (raw) => {
    try {
      const data = JSON.parse(raw);

      if (data.event === "AUTH") {
        const user = {
          username: data.username || "tamu",
          nama: data.nama || "Pengguna",
          role: data.role || "penghuni",
        };
        connectedClients.set(ws, user);
        sendToClient(ws, {
          event: "INIT_STATE",
          rooms: getVisibleRoomsForUser(user),
          history: roomMessages,
          activeClients: connectedClients.size,
        });
        broadcastRoomList();
        return;
      }

      if (data.event === "OPEN_PRIVATE_CHAT") {
        const tenantUsername = data.tenantUsername;
        const tenantNama = data.tenantNama || tenantUsername;
        const dmRoomId = `dm_${tenantUsername}`;

        let existing = chatRooms.find((r) => r.id === dmRoomId);
        if (!existing) {
          existing = {
            id: dmRoomId,
            name: `Chat Pribadi: ${tenantNama} ↔ Pengelola`,
            type: "private_dm",
            createdBy: tenantNama,
            members: [tenantUsername],
          };
          chatRooms.push(existing);
          roomMessages[dmRoomId] = [
            {
              id: Date.now(),
              senderNama: "Sistem Kos",
              senderRole: "system",
              text: `Percakapan pribadi antara ${tenantNama} dan Pemilik Kos dimulai (bersifat rahasia dari penghuni lain).`,
              timestamp: new Date().toLocaleTimeString("id-ID"),
            },
          ];
        }

        broadcastRoomList();
        sendToClient(ws, { event: "SELECT_ROOM", roomId: dmRoomId });
        return;
      }

      if (data.event === "CREATE_ROOM") {
        const creator = connectedClients.get(ws);
        const newRoomId = `room_${Date.now()}`;
        const roomType = creator.role === "admin" ? "admin_group" : "tenant_group";

        const membersList = Array.isArray(data.members) ? [...data.members] : [];
        if (membersList.length > 0 && !membersList.includes(creator.username)) {
          membersList.push(creator.username);
        }

        const newRoom = {
          id: newRoomId,
          name: data.name.trim(),
          type: roomType,
          createdBy: creator.nama,
          members: membersList,
        };

        chatRooms.push(newRoom);
        roomMessages[newRoomId] = [
          {
            id: Date.now(),
            senderNama: "Sistem Kos",
            senderRole: "system",
            text:
              roomType === "tenant_group"
                ? `Grup khusus penghuni "${newRoom.name}" dibuat oleh ${creator.nama} (Pengelola kos tidak tergabung dalam grup ini).`
                : `Grup resmi "${newRoom.name}" dibuat oleh Pengelola (${creator.nama}).`,
            timestamp: new Date().toLocaleTimeString("id-ID"),
          },
        ];

        broadcastRoomList();
        sendToClient(ws, { event: "SELECT_ROOM", roomId: newRoomId });
        return;
      }

      if (data.event === "SEND_MESSAGE") {
        const sender = connectedClients.get(ws);
        const msgObj = {
          id: Date.now(),
          senderUsername: sender.username,
          senderNama: sender.nama,
          senderRole: sender.role,
          text: data.text,
          timestamp: new Date().toLocaleTimeString("id-ID"),
          readBy: [sender.username],
        };
        broadcastMessageToRoom(data.roomId, msgObj);
      }

      if (data.event === "MARK_READ") {
        const reader = connectedClients.get(ws);
        const targetRoomId = data.roomId;
        const msgs = roomMessages[targetRoomId] || [];
        let changed = false;

        msgs.forEach((m) => {
          if (m.senderRole !== "system" && m.senderUsername !== reader.username) {
            if (!Array.isArray(m.readBy)) m.readBy = [m.senderUsername];
            if (!m.readBy.includes(reader.username)) {
              m.readBy.push(reader.username);
              changed = true;
            }
          }
        });

        if (changed) {
          for (const [clientWs, user] of connectedClients.entries()) {
            const visible = getVisibleRoomsForUser(user);
            if (visible.some((r) => r.id === targetRoomId)) {
              sendToClient(clientWs, {
                event: "MESSAGES_READ",
                roomId: targetRoomId,
                messages: msgs,
              });
            }
          }
        }
      }


    } catch (err) {
      console.error("Invalid WS payload:", err);
    }
  });

  ws.on("close", () => {
    connectedClients.delete(ws);
    broadcastRoomList();
  });
});

setInterval(async () => {
  if (connectedClients.size === 0) return;

  let statusText = "Sistem monitoring kos aktif & terhubung.";
  try {
    const res = await fetch("http://127.0.0");
    if (res.ok) {
      const rooms = await res.json();
      const tersedia = rooms.filter((r) => r.status === "tersedia").length;
      const terisi = rooms.filter((r) => r.status === "terisi").length;
      statusText = `Live Hunian Kos: ${tersedia} Tersedia · ${terisi} Terisi (Total ${rooms.length} Kamar)`;
    }
  } catch {
    // Abaikan jika backend belum menyala
  }

  for (const [ws] of connectedClients.entries()) {
    sendToClient(ws, {
      event: "SERVER_PUSH",
      statusText,
      activeClients: connectedClients.size,
      timestamp: new Date().toLocaleTimeString("id-ID"),
    });
  }
}, 5000);
