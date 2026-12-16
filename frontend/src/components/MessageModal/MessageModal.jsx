// src/components/MessageModal/MessageModal.jsx
import { useState, useEffect, useRef } from 'react';
import { FiX, FiSend, FiMic, FiMicOff } from 'react-icons/fi';
import { messageService } from '../../services';
import { useAuth } from '../../context/AuthContext';
import { io } from 'socket.io-client';
import './MessageModal.css';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const MessageModal = ({ farmerId, farmerName, productId, onClose }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);

  // Fetch conversation on mount
  useEffect(() => {
    if (!farmerId) return;
    setLoading(true);
    messageService
      .getConversation(farmerId, productId)
      .then((res) => setMessages(res.data.messages || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [farmerId]);

  // Socket handling for real‑time updates
  useEffect(() => {
    socketRef.current = io(SOCKET_URL);
    socketRef.current.emit('join', user._id);
    socketRef.current.on('receiveMessage', (data) => {
      // Only add messages relevant to this conversation
      if (data.sender._id === farmerId || data.receiver._id === farmerId) {
        setMessages((prev) => [...prev, data]);
      }
    });
    return () => socketRef.current.disconnect();
  }, [farmerId, user._id]);

  // Auto‑scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    try {
      const res = await messageService.send({
        receiverId: farmerId,
        content: newMessage.trim(),
        productId: productId,
      });
      setMessages((prev) => [...prev, res.data.message]);
      setNewMessage('');
      socketRef.current.emit('sendMessage', { ...res.data.message, receiverId: farmerId, productId });
    } catch (err) {
      console.error(err);
    }
  };

  // Voice recording (simple implementation)
  const toggleRecording = async () => {
    if (!recording) {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const chunks = [];
      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setAudioBlob(blob);
      };
      mediaRecorder.start();
      socketRef.current.mediaRecorder = mediaRecorder;
      setRecording(true);
    } else {
      socketRef.current.mediaRecorder.stop();
      setRecording(false);
    }
  };

  const sendVoice = async () => {
    if (!audioBlob) return;
    const form = new FormData();
    form.append('receiverId', farmerId);
    if (productId) form.append('productId', productId);
    form.append('voice', audioBlob, 'voice.webm');
    try {
      const res = await messageService.sendVoice(form);
      setMessages((prev) => [...prev, res.data.message]);
      setAudioBlob(null);
      socketRef.current.emit('sendMessage', { ...res.data.message, receiverId: farmerId, productId });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="message-modal-overlay" onClick={onClose}>
      <div className="message-modal" onClick={(e) => e.stopPropagation()}>
        <header className="modal-header">
          <h4>{farmerName || 'Chat'}</h4>
          <button className="close-btn" onClick={onClose}>
            <FiX size={20} />
          </button>
        </header>
        <div className="modal-body">
          {loading ? (
            <div className="loading">Loading...</div>
          ) : (
            messages.map((msg) => {
              const isMine = msg?.sender?._id === user?._id;
              return (
                <div key={msg._id} className={`msg ${isMine ? 'mine' : 'theirs'}`}>
                  <div className="bubble">
                    {msg.messageType === 'voice' ? (
                      <audio controls src={`${SOCKET_URL}${msg.content}`} style={{ maxWidth: '200px' }} />
                    ) : (
                      msg.content
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>
        <footer className="modal-footer">
          <form className="msg-form" onSubmit={handleSend}>
            <input
              type="text"
              placeholder="Type a message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
            />
            <button type="submit" disabled={!newMessage.trim()} className="send-btn">
              <FiSend size={16} />
            </button>
            <button type="button" onClick={toggleRecording} className="voice-toggle">
              {recording ? <FiMicOff size={16} /> : <FiMic size={16} />}
            </button>
            {audioBlob && (
              <button type="button" onClick={sendVoice} className="send-voice-btn">
                Send Voice
              </button>
            )}
          </form>
        </footer>
      </div>
    </div>
  );
};

export default MessageModal;
