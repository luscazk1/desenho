
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs');

const app = express();
const server = http.createServer(app);

// Configuração do Socket.IO com CORS para produção
const io = new Server(server, {
  cors: {
    origin: "*", // Em produção, você pode restringir ao seu domínio
    methods: ["GET", "POST"]
  }
});

// Porta dinâmica (essencial para Render, Railway, etc)
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'canvas_state.json');

// Servir os arquivos estáticos da pasta raiz (ou 'public' se você mover os arquivos)
app.use(express.static(__dirname));

let canvasHistory = [];
let canvasLayers = [
  { id: 'default', name: 'Camada 1', visible: true, locked: false, opacity: 1 }
];
const MAX_HISTORY = 5000;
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
      const data = JSON.stringify({ history: canvasHistory, layers: canvasLayers }, null, 2);
      fs.writeFile(DATA_FILE, data, (err) => { if (err) console.error('Erro ao salvar arquivo:', err); });
    } catch (err) { console.error('Erro no JSON:', err); }
  }, 5000); // Salvar a cada 5 segundos se houver alterações
}

loadState();

io.on('connection', (socket) => {
  socket.on('join', (userData) => {
    const user = { ...userData, socketId: socket.id };
    activeUsers.set(socket.id, user);
    socket.emit('init', { history: canvasHistory, layers: canvasLayers });
    socket.broadcast.emit('user-joined', user);
    console.log(`Usuário conectado: ${userData.name} (${socket.id})`);
  });

  socket.on('stroke-start', (stroke) => {
    socket.broadcast.emit('stroke-start', stroke);
  });

  socket.on('stroke-point', (data) => {
    socket.broadcast.emit('stroke-point', data);
  });

  socket.on('stroke-end', (userId) => {
    socket.broadcast.emit('stroke-end', userId);
  });

  socket.on('stroke', (stroke) => {
    canvasHistory.push(stroke);
    if (canvasHistory.length > MAX_HISTORY) canvasHistory.shift();
    socket.broadcast.emit('stroke', stroke);
    scheduleSave();
  });

  socket.on('layers-update', (updatedLayers) => {
    canvasLayers = updatedLayers;
    socket.broadcast.emit('layers-update', updatedLayers);
    scheduleSave();
  });

  socket.on('cursor-move', (data) => {
    socket.broadcast.emit('cursor-update', data);
  });

  socket.on('clear-canvas', () => {
    canvasHistory = [];
    canvasLayers = [{ id: 'default', name: 'Camada 1', visible: true, locked: false, opacity: 1 }];
    io.emit('clear-canvas');
    scheduleSave();
  });

  socket.on('undo', (strokeId) => {
    canvasHistory = canvasHistory.filter(s => s.id !== strokeId);
    socket.broadcast.emit('undo', strokeId);
    scheduleSave();
  });

  socket.on('disconnect', () => {
    const user = activeUsers.get(socket.id);
    if (user) {
      console.log(`Usuário desconectado: ${user.name}`);
      activeUsers.delete(socket.id);
      io.emit('user-left', socket.id);
    }
  });
});

// Importante para o Render não dar erro de timeout no health check
app.get('/health', (req, res) => res.status(200).send('OK'));

server.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
