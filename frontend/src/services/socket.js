import { io } from 'socket.io-client';
import { API_URL } from './api';

let socket = null;

// Lazily create a single authenticated socket connection, reused across the app
export const getSocket = () => {
  if (!socket) {
    const token = localStorage.getItem('nexus_token');
    socket = io(API_URL, { auth: { token }, autoConnect: false });
  }
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
