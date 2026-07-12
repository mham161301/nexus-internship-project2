const jwt = require('jsonwebtoken');

// Tracks which socket belongs to which room, so we can relay
// WebRTC offer/answer/ICE candidates only within the same meeting room.
function initSignaling(io) {
  // Authenticate socket connections with the same JWT used for REST calls
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication token missing'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch (err) {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id} (user ${socket.userId})`);

    // Join a meeting room (roomId comes from the accepted Meeting document)
    socket.on('join-room', ({ roomId }) => {
      socket.join(roomId);
      socket.roomId = roomId;
      // Tell others in the room a new peer joined so they can initiate an offer
      socket.to(roomId).emit('peer-joined', { socketId: socket.id, userId: socket.userId });
    });

    // Relay WebRTC signaling payloads (SDP offer/answer, ICE candidates)
    socket.on('signal', ({ roomId, targetSocketId, data }) => {
      if (targetSocketId) {
        io.to(targetSocketId).emit('signal', { from: socket.id, data });
      } else {
        socket.to(roomId).emit('signal', { from: socket.id, data });
      }
    });

    // Basic in-call controls, purely informational for the other peer's UI
    socket.on('toggle-media', ({ roomId, kind, enabled }) => {
      socket.to(roomId).emit('peer-toggle-media', { socketId: socket.id, kind, enabled });
    });

    socket.on('leave-room', ({ roomId }) => {
      socket.leave(roomId);
      socket.to(roomId).emit('peer-left', { socketId: socket.id });
    });

    socket.on('disconnect', () => {
      if (socket.roomId) {
        socket.to(socket.roomId).emit('peer-left', { socketId: socket.id });
      }
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });
}

module.exports = initSignaling;
