const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(__dirname + '/public'));

let queue = [];
let activeMatches = {};

io.on('connection', (socket) => {
    // Matchmaking Logic
    socket.on('join_queue', (playerData) => {
        const player = { id: socket.id, name: playerData.name, elo: playerData.elo };
        queue.push(player);

        if (queue.length >= 2) {
            const p1 = queue.shift();
            const p2 = queue.shift();
            const roomName = `room_${p1.id}_${p2.id}`;

            activeMatches[roomName] = { p1, p2, board: Array(9).fill(null) };

            io.to(p1.id).emit('match_ready', { symbol: 'X', opponent: p2, room: roomName });
            io.to(p2.id).emit('match_ready', { symbol: 'O', opponent: p1, room: roomName });

            io.sockets.sockets.get(p1.id).join(roomName);
            io.sockets.sockets.get(p2.id).join(roomName);
        }
    });

    // Handle Moves
    socket.on('player_move', (data) => {
        socket.to(data.room).emit('opponent_move', data);
    });

    // Pro Feature: Emoji Taunts
    socket.on('send_emoji', (data) => {
        socket.to(data.room).emit('receive_emoji', data.emoji);
    });

    socket.on('disconnect', () => {
        queue = queue.filter(p => p.id !== socket.id);
    });
});

server.listen(3000, () => console.log('Pro Server running on port 3000'));