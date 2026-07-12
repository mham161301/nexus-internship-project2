import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSocket } from '../services/socket';

// Basic mesh-free 1:1 WebRTC call using the backend as a signaling relay.
// Good enough for two participants; a production version would add a TURN
// server and support >2 peers, but that's out of scope for this milestone.
const ICE_SERVERS = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
};

export default function VideoCall() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const socketRef = useRef(null);
  const remoteSocketIdRef = useRef(null);
  const localStreamRef = useRef(null);

  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [status, setStatus] = useState('Connecting…');

  useEffect(() => {
    const socket = getSocket();
    socketRef.current = socket;
    socket.connect();

    const setup = async () => {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      socket.emit('join-room', { roomId });

      socket.on('peer-joined', async ({ socketId }) => {
        remoteSocketIdRef.current = socketId;
        setStatus('Peer joined — connecting…');
        await createOffer(socketId);
      });

      socket.on('signal', async ({ from, data }) => {
        remoteSocketIdRef.current = from;
        const pc = getOrCreatePeerConnection();

        if (data.type === 'offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(data));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('signal', { targetSocketId: from, data: pc.localDescription });
        } else if (data.type === 'answer') {
          await pc.setRemoteDescription(new RTCSessionDescription(data));
        } else if (data.candidate) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(data));
          } catch (e) {
            console.warn('Error adding ICE candidate', e);
          }
        }
      });

      socket.on('peer-left', () => {
        setStatus('Peer left the call');
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
      });
    };

    setup();

    return () => {
      socket.emit('leave-room', { roomId });
      socket.off('peer-joined');
      socket.off('signal');
      socket.off('peer-left');
      socket.disconnect();
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      peerConnectionRef.current?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  const getOrCreatePeerConnection = () => {
    if (peerConnectionRef.current) return peerConnectionRef.current;

    const pc = new RTCPeerConnection(ICE_SERVERS);
    localStreamRef.current?.getTracks().forEach((track) => pc.addTrack(track, localStreamRef.current));

    pc.onicecandidate = (event) => {
      if (event.candidate && remoteSocketIdRef.current) {
        socketRef.current.emit('signal', {
          targetSocketId: remoteSocketIdRef.current,
          data: event.candidate
        });
      }
    };

    pc.ontrack = (event) => {
      setStatus('Connected');
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = event.streams[0];
    };

    peerConnectionRef.current = pc;
    return pc;
  };

  const createOffer = async (targetSocketId) => {
    const pc = getOrCreatePeerConnection();
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socketRef.current.emit('signal', { targetSocketId, data: pc.localDescription });
  };

  const toggleMic = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMicOn(track.enabled);
    socketRef.current.emit('toggle-media', { roomId, kind: 'audio', enabled: track.enabled });
  };

  const toggleCam = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setCamOn(track.enabled);
    socketRef.current.emit('toggle-media', { roomId, kind: 'video', enabled: track.enabled });
  };

  const endCall = () => {
    navigate('/meetings');
  };

  return (
    <div className="page">
      <h1>Video Call</h1>
      <p className="subtitle">{status}</p>
      <div className="video-grid">
        <video ref={localVideoRef} autoPlay muted playsInline className="video-tile" />
        <video ref={remoteVideoRef} autoPlay playsInline className="video-tile" />
      </div>
      <div className="call-controls">
        <button onClick={toggleMic}>{micOn ? 'Mute mic' : 'Unmute mic'}</button>
        <button onClick={toggleCam}>{camOn ? 'Turn camera off' : 'Turn camera on'}</button>
        <button onClick={endCall} className="danger">Leave call</button>
      </div>
    </div>
  );
}
