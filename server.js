
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'canvas_state.json');

// Servir arquivos estáticos
app.use(express.static(__dirname));

let canvasHistory = [];
let canvasLayers = [
  { id: 'default', name: 'Camada 1', visible: true, locked: false, opacity: 1 }
];
const MAX_HISTORY = 10000;
let activeUsers = new Map();

function loadState() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      canvasHistory = data.history || [];
      canvasLayers = data.layers || [{ id: 'default', name: 'Camada 1', visible: true, locked: false, opacity: 1 }];
    }
  } catch (err) { console.error('Erro ao carregar estado:', err); }
}

let saveTimeout;
function scheduleSave() {
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    try {
      const data = JSON.stringify({ history: canvasHistory, layers: canvasLayers });
      fs.writeFile(DATA_FILE, data, (err) => { if (err) console.error('Erro ao salvar:', err); });
    } catch (err) { console.error('Erro no salvamento:', err); }
  }, 5000);
}

loadState();

io.on('connection', (socket) => {
  socket.on('join', (userData) => {
    activeUsers.set(socket.id, { ...userData, socketId: socket.id });
    socket.emit('init', { history: canvasHistory, layers: canvasLayers });
    console.log(`Usuário: ${userData.name}`);
  });

  socket.on('stroke-start', (stroke) => socket.broadcast.emit('stroke-start', stroke));
  socket.on('stroke-point', (data) => socket.broadcast.emit('stroke-point', data));
  socket.on('stroke-end', (userId) => socket.broadcast.emit('stroke-end', userId));

  socket.on('stroke', (stroke) => {
    canvasHistory.push(stroke);
    if (canvasHistory.length > MAX_HISTORY) canvasHistory.shift();
    socket.broadcast.emit('stroke', stroke);
    scheduleSave();
  });

  socket.on('cursor-move', (data) => {
    socket.broadcast.emit('cursor-update', data);
  });

  socket.on('clear-canvas', () => {
    canvasHistory = [];
    io.emit('clear-canvas');
    scheduleSave();
  });

  socket.on('disconnect', () => {
    activeUsers.delete(socket.id);
    io.emit('user-left', socket.id);
  });
});

// Fallback para o index.html (SPA)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

server.listen(PORT, () => {
  console.log(`Servidor Aggie Clone rodando na porta ${PORT}`);
});
