const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const crypto = require('crypto');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.ALLOWED_ORIGIN || '*' } });
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY;
const rooms = new Map();
const admins = new Set();
const playerRoom = new Map();

app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_, res) => res.json({ ok: true, game: 'Snowbound 3D' }));

function roomId() { return crypto.randomBytes(3).toString('hex').toUpperCase(); }
function getRoom(id) {
  if (!rooms.has(id)) rooms.set(id, { players: new Map(), started: false });
  return rooms.get(id);
}
function sendPlayers(id) {
  const room = rooms.get(id);
  if (!room) return;
  io.to(id).emit('players', [...room.players.entries()].map(([socketId,p]) => ({
    id: socketId, name: p.name, score: p.score || 0, distance: p.distance || 0, x: p.x || 0
  })).sort((a,b) => b.distance-a.distance));
}
io.on('connection', socket => {
  socket.on('join', ({ action, room, name } = {}) => {
    let id;
    if (action === 'create') id = roomId();
    else if (action === 'join') {
      id = String(room || '').toUpperCase();
      if (!id || !rooms.has(id)) return socket.emit('errorMessage', 'Room not found');
    } else {
      id = [...rooms.entries()].find(([,r]) => !r.started && r.players.size < 8)?.[0];
      if (!id) id = roomId();
    }
    const r = getRoom(id);
    if (r.players.size >= 8) return socket.emit('errorMessage', 'Room is full (8 riders max)');
    socket.join(id);
    playerRoom.set(socket.id,id);
    r.players.set(socket.id,{name:String(name || 'Rider').slice(0,18),score:0,distance:0});
    socket.emit('joined',{room:id,players:r.players.size});
    sendPlayers(id);
  });
  socket.on('state', data => {
    const id = playerRoom.get(socket.id), r = rooms.get(id), p = r?.players.get(socket.id);
    if (!p || !data) return;
    p.score = Math.max(0,Math.min(100000000,Number(data.score)||0));
    p.distance = Math.max(0,Math.min(100000000,Number(data.z)||0));
    p.x = Math.max(-10,Math.min(10,Number(data.x)||0));
    sendPlayers(id);
  });
  socket.on('adminAuth', ({key} = {}) => {
    const supplied = typeof key === 'string' ? Buffer.from(key) : Buffer.alloc(0);
    const expected = ADMIN_KEY ? Buffer.from(ADMIN_KEY) : Buffer.alloc(0);
    const ok = Boolean(ADMIN_KEY) && supplied.length === expected.length &&
      crypto.timingSafeEqual(supplied, expected);
    if (ok) admins.add(socket.id);
    socket.emit('adminAuthResult',{ok});
  });
  socket.on('adminAction', data => {
    if (!admins.has(socket.id)) return socket.emit('adminResult',{message:'Rejected: admin authentication required'});
    const id = playerRoom.get(socket.id), r = rooms.get(id);
    if (data?.action === 'forceStart' && r) {
      r.started = true; io.to(id).emit('raceStart'); socket.emit('adminResult',{message:'Race start signal sent'});
    } else if (data?.action === 'kick' && r && r.players.has(data.id) && data.id !== socket.id) {
      io.to(data.id).emit('errorMessage','Removed from this room by an administrator');
      io.sockets.sockets.get(data.id)?.disconnect(true);
    } else if (['setSpeed','setJump','spawnGift'].includes(data?.action)) {
      socket.emit('adminResult',{message:'Admin command accepted (gameplay setting is client-side in this prototype)'});
    }
  });
  socket.on('disconnect', () => {
    admins.delete(socket.id);
    const id=playerRoom.get(socket.id); playerRoom.delete(socket.id);
    const r=rooms.get(id);
    if (r) { r.players.delete(socket.id); if (!r.players.size) rooms.delete(id); else sendPlayers(id); }
  });
});
server.listen(PORT, () => console.log(`Snowbound 3D server listening on http://localhost:${PORT}`));
