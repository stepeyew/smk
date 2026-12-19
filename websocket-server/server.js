const WebSocket = require('ws');

const PORT = 8080;
const wss = new WebSocket.Server({ port: PORT });

let clientCounter = 0;

function getTimestamp() {
  return new Date().toTimeString().split(' ')[0]; // Format HH:MM:SS
}

function broadcast(dataObj) {
  const payload = JSON.stringify(dataObj);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
}

wss.on('connection', (ws) => {
  clientCounter += 1;
  const userName = `Pengguna-${clientCounter}`;

  // Kirim info jumlah user online terbaru ke semua klien
  broadcast({
    type: 'USER_COUNT',
    onlineUsers: wss.clients.size,
    message: `[${getTimestamp()}] ${userName} bergabung ke sistem monitoring kos.`
  });

  // Terima pesan dari klien & sebarkan dengan timestamp
  ws.on('message', (rawMessage) => {
    const text = rawMessage.toString();
    broadcast({
      type: 'CHAT_MESSAGE',
      onlineUsers: wss.clients.size,
      message: `[${getTimestamp()}] ${userName}: ${text}`
    });
  });

  // Perbarui jumlah user ketika klien terputus
  ws.on('close', () => {
    broadcast({
      type: 'USER_COUNT',
      onlineUsers: wss.clients.size,
      message: `[${getTimestamp()}] ${userName} keluar dari sistem.`
    });
  });
});

// Server Push Berkala setiap 5 detik (setInterval)
const statusSimulasi = [
  'Sensor Meteran Listrik Utama: Normal (220V)',
  'Status Gerbang Kos: Terkunci Otomatis',
  'Pompa Air Toren Utama: Standby (Penuh 95%)',
  'Koneksi WiFi Lantai 1 & 2: Stabil (45 Mbps)'
];

setInterval(() => {
  if (wss.clients.size > 0) {
    const randomStatus = statusSimulasi[Math.floor(Math.random() * statusSimulasi.length)];
    broadcast({
      type: 'SERVER_PUSH',
      onlineUsers: wss.clients.size,
      timestamp: getTimestamp(),
      data: `[${getTimestamp()}] [AUTO-PUSH 5s] ${randomStatus}`
    });
  }
}, 5000);

console.log(`WebSocket Server Kos berjalan di ws://localhost:${PORT}`);
