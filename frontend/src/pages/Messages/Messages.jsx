import { useState, useEffect, useRef } from 'react';
import { Link, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { messageService, authService, quotationService } from '../../services';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import { FiSend, FiMessageSquare, FiArrowLeft, FiMic, FiMicOff, FiUserPlus, FiUserCheck, FiPaperclip } from 'react-icons/fi';
import './Messages.css';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const Messages = () => {
  const { userId: chatUserId } = useParams();
  const [searchParams] = useSearchParams();
  const queryProductId = searchParams.get('productId');
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [conversations, setConversations] = useState([]);
  const [myQuotations, setMyQuotations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [activeChat, setActiveChat] = useState(chatUserId ? { userId: chatUserId, productId: queryProductId || null } : null);
  const [activeChatUser, setActiveChatUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);
  const activeChatRef = useRef(activeChat);

  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [savedCustomers, setSavedCustomers] = useState([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (user?.role === 'farmer') {
      authService.getSavedCustomers()
        .then(res => {
           // map the array of objects to array of ids
           const ids = res.data.savedCustomers.map(c => c._id || c);
           setSavedCustomers(ids);
        })
        .catch(() => {});
    }
  }, [user]);

  const toggleSaveCustomer = async () => {
    if (!activeChatUser) return;
    const cid = activeChatUser._id;
    const isSaved = savedCustomers.includes(cid);
    try {
      if (isSaved) {
        await authService.removeSavedCustomer(cid);
        setSavedCustomers(prev => prev.filter(id => id !== cid));
        toast.success("Customer removed");
      } else {
        await authService.saveCustomer(cid);
        setSavedCustomers(prev => [...prev, cid]);
        toast.success("Customer saved");
      }
    } catch {
      toast.error("Action failed");
    }
  };

  useEffect(() => {
    activeChatRef.current = activeChat;
  }, [activeChat]);

  // Socket.io
  useEffect(() => {
    socketRef.current = io(SOCKET_URL, { auth: { token } });

    socketRef.current.on('receiveMessage', async (data) => {
      const chatRef = activeChatRef.current;
      const isForActiveChat = chatRef && (
        (data.sender._id === chatRef.userId || data.receiver._id === chatRef.userId || data.sender === chatRef.userId || data.receiver === chatRef.userId) &&
        (chatRef.productId ? data.product === chatRef.productId : !data.product)
      );
      if (isForActiveChat) {
        setMessages((prev) => prev.some((message) => message._id === data._id) ? prev : [...prev, data]);
      }
      
      // Update conversations list with local optimistic update or silent refresh
      try {
        const res = await messageService.getConversations();
        let updatedConvos = res.data.conversations;
        if (isForActiveChat) {
          updatedConvos = updatedConvos.map(c => {
             const lastMsg = c.lastMessage;
             const otherId = lastMsg?.sender?._id === activeChatRef.current?.userId ? lastMsg?.receiver?._id : lastMsg?.sender?._id;
             if (otherId === activeChatRef.current?.userId) return { ...c, unreadCount: 0 };
             return c;
          });
        }
        setConversations(updatedConvos);
      } catch (err) {}
    });

    return () => {
      socketRef.current.disconnect();
    };
  }, [token, user._id]);

  // Fetch conversations safely
  const { execute: fetchConvos } = useApi(messageService.getConversations);
  
  useEffect(() => {
    fetchConvos().then(data => data && setConversations(data.conversations)).catch(() => {});
  }, [fetchConvos]);

  useEffect(() => {
    let active = true;
    quotationService.getMine()
      .then((response) => { if (active) setMyQuotations(response.data.quotations); })
      .catch(() => toast.error('Could not load your offers'));
    return () => { active = false; };
  }, []);

  // Fetch messages safely
  const fetchingMessagesFor = useRef(null);
  
  useEffect(() => {
    if (!activeChat) return;
    
    // Prevent redundant fetches for same chat
    if (fetchingMessagesFor.current === activeChat.userId + (activeChat.productId || '')) return;
    fetchingMessagesFor.current = activeChat.userId + (activeChat.productId || '');
    
    setLoading(true);
    messageService.getConversation(activeChat.userId, activeChat.productId)
      .then((res) => {
        // Ensure we only update state if this is still the active chat
        if (fetchingMessagesFor.current !== activeChat.userId + (activeChat.productId || '')) return;
        
        setMessages(res.data.messages || []);
        setConversations(prev => prev.map(c => {
          const lastMsg = c.lastMessage;
          const otherId = lastMsg?.sender?._id === user?._id ? lastMsg?.receiver?._id : lastMsg?.sender?._id;
          if (otherId === activeChat.userId) {
            return { ...c, unreadCount: 0 };
          }
          return c;
        }));
        const msgs = res.data.messages || [];
        if (msgs.length > 0) {
          const firstMsg = msgs[0];
          const other = firstMsg?.sender?._id === user?._id ? firstMsg?.receiver : firstMsg?.sender;
          setActiveChatUser(other);
        }
      })
      .catch(() => toast.error('Failed to load messages'))
      .finally(() => {
        setLoading(false);
        fetchingMessagesFor.current = null;
      });
  }, [activeChat, user?._id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChat) return;

    setSending(true);
    try {
      const res = await messageService.send({
        receiverId: activeChat.userId,
        content: newMessage.trim(),
        productId: activeChat.productId,
      });
      const sent = res.data.message;
      setMessages((prev) => [...prev, sent]);
      setNewMessage('');

      // Refresh conversations list to show new message preview
      messageService.getConversations().then((res) => setConversations(res.data.conversations)).catch(() => {});
    } catch {
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const getOtherUser = (convo) => {
    const lastMsg = convo?.lastMessage;
    if (!lastMsg) return null;
    return lastMsg?.sender?._id === user?._id ? lastMsg?.receiver : lastMsg?.sender;
  };

  const getInitials = (name = '') => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const toggleRecording = async () => {
    if (!recording) {
      try {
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
      } catch (err) {
        toast.error('Microphone access denied');
      }
    } else {
      socketRef.current.mediaRecorder.stop();
      setRecording(false);
    }
  };

  const sendVoice = async () => {
    if (!audioBlob || !activeChat) return;
    setSending(true);
    const form = new FormData();
    form.append('receiverId', activeChat.userId);
    if (activeChat.productId) {
      form.append('productId', activeChat.productId);
    }
    form.append('voice', audioBlob, 'voice.webm');
    try {
      const res = await messageService.sendVoice(form);
      const sent = res.data.message;
      setMessages((prev) => [...prev, sent]);
      setAudioBlob(null);
      
      messageService.getConversations().then((cRes) => setConversations(cRes.data.conversations)).catch(() => {});
    } catch {
      toast.error('Failed to send voice message');
    } finally {
      setSending(false);
    }
  };

  const sendAttachment = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !activeChat) return;
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) return toast.error('Choose an image up to 5 MB');
    setUploading(true);
    const form = new FormData(); form.append('receiverId', activeChat.userId); form.append('attachment', file);
    if (activeChat.productId) form.append('productId', activeChat.productId);
    try { const response = await messageService.sendAttachment(form); setMessages((prev) => [...prev, response.data.message]); }
    catch { toast.error('Could not send image'); }
    finally { setUploading(false); }
  };

  return (
    <div className="page-wrapper">
      <div className="messages-page">
        {/* Conversations Sidebar */}
        <div className={`conv-sidebar ${activeChat ? 'hidden-mobile' : ''}`}>
          <div className="conv-header">
            <h2>Messages</h2>
            <FiMessageSquare size={18} style={{ color: 'var(--primary-light)' }} />
          </div>

          {conversations.length === 0 ? (
            <div className="conv-empty">
              <div className="empty-state-icon" style={{ fontSize: '2rem' }}>💬</div>
              <p>No conversations yet.<br />Contact a farmer to start chatting.</p>
            </div>
          ) : (
            <div className="conv-list">
              {conversations.map((convo) => {
                const otherUser = getOtherUser(convo);
                const prod = convo.lastMessage?.product;
                if (!otherUser) return null;
                const isActive = activeChat?.userId === otherUser._id;
                
                return (
                  <div
                    key={convo._id}
                    className={`conv-item ${isActive ? 'active' : ''}`}
                    onClick={() => { 
                      setActiveChat({ userId: otherUser._id, productId: null }); 
                      navigate(`/messages/${otherUser._id}`); 
                    }}
                  >
                    <div className="avatar-placeholder" style={{ width: 40, height: 40, fontSize: '0.9rem', flexShrink: 0 }}>
                      {getInitials(otherUser.name)}
                    </div>
                    <div className="conv-info">
                      <div className="conv-name">{otherUser.name}</div>
                      <div className="conv-last">{convo.lastMessage?.content?.slice(0, 36)}...</div>
                    </div>
                    {convo.unreadCount > 0 && (
                      <span className="conv-unread">{convo.unreadCount}</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {myQuotations.length > 0 && (
            <section className="conversation-offers">
              <h3>Your offers</h3>
              {myQuotations.slice(0, 5).map((quotation) => (
                <Link to={`/negotiations/${quotation._id}`} className="conversation-offer-card" key={quotation._id}>
                  <span>{quotation.requirement?.cropName || quotation.product?.name || 'Crop offer'}</span>
                  <small>
                    ₹{quotation.currentPrice.toLocaleString('en-IN')} · {quotation.status}
                  </small>
                </Link>
              ))}
            </section>
          )}
        </div>

        {/* Chat Window */}
        <div className={`chat-window ${!activeChat ? 'hidden-mobile' : ''}`}>
          {activeChat ? (
            <>
              {/* Chat Header */}
              <div className="chat-header">
                <button className="btn btn-icon btn-secondary mobile-back" onClick={() => setActiveChat(null)}>
                  <FiArrowLeft />
                </button>
                {activeChatUser && (
                  <div className="chat-header-user">
                    <div className="avatar-placeholder" style={{ width: 38, height: 38, fontSize: '0.85rem' }}>
                      {getInitials(activeChatUser.name)}
                    </div>
                    <div>
                      <div className="chat-header-name">{activeChatUser.name}</div>
                      <div className="chat-header-role">{activeChatUser.role}</div>
                    </div>
                  </div>
                )}
                {user?.role === 'farmer' && activeChatUser?.role === 'buyer' && (
                  <button 
                    className={`btn btn-sm ${savedCustomers.includes(activeChatUser._id) ? 'btn-secondary' : 'btn-primary'}`} 
                    onClick={toggleSaveCustomer}
                    style={{marginLeft: 'auto'}}
                  >
                    {savedCustomers.includes(activeChatUser._id) ? (
                      <><FiUserCheck size={14} style={{marginRight: 4}} /> Saved</>
                    ) : (
                      <><FiUserPlus size={14} style={{marginRight: 4}} /> Save Customer</>
                    )}
                  </button>
                )}
              </div>

              {/* Messages */}
              <div className="messages-area">
                {loading ? (
                  <div className="loading-page"><div className="spinner" /></div>
                ) : messages.length === 0 ? (
                  <div className="empty-state" style={{ flex: 1 }}>
                    <div className="empty-state-icon">👋</div>
                    <p>Start the conversation</p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg?.sender?._id === user?._id || msg?.sender === user?._id;
                    return (
                      <div key={msg._id} className={`message ${isMine ? 'mine' : 'theirs'}`}>
                        {msg.messageType === 'offer' && (
                          <div className="offer-badge">💰 Price Offer</div>
                        )}
                        <div className="message-bubble">
                          {msg.messageType === 'voice' ? (
                            <audio controls src={`${SOCKET_URL}${msg.content}`} style={{ maxWidth: '220px' }} />
                          ) : msg.messageType === 'image' ? (
                            <img src={`${SOCKET_URL}${msg.attachment?.url}`} alt={msg.attachment?.name || 'Chat attachment'} style={{ maxWidth: '240px', borderRadius: '10px' }} />
                          ) : (
                            msg.content
                          )}
                        </div>
                        <div className="message-time">
                          {new Date(msg.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <form className="chat-input" onSubmit={handleSend}>
                <label className="btn btn-icon btn-secondary" title="Attach image" style={{ cursor: uploading ? 'wait' : 'pointer' }}>
                  <FiPaperclip size={18} /><input type="file" accept="image/*" hidden onChange={sendAttachment} disabled={uploading || sending} />
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-icon" disabled={sending || (!newMessage.trim() && !audioBlob)}>
                  <FiSend size={18} />
                </button>
                <button
                  type="button"
                  className={`btn btn-icon ${recording ? 'btn-danger' : 'btn-secondary'}`}
                  onClick={toggleRecording}
                  style={{ color: recording ? 'white' : 'inherit', background: recording ? 'var(--danger-color, #ef4444)' : 'var(--bg-elevated)', border: 'none' }}
                >
                  {recording ? <FiMicOff size={18} /> : <FiMic size={18} />}
                </button>
                {audioBlob && (
                  <button type="button" className="btn btn-secondary" onClick={sendVoice} disabled={sending}>
                    Send Voice
                  </button>
                )}
              </form>
            </>
          ) : (
            <div className="chat-empty">
              <div style={{ fontSize: '4rem' }}>💬</div>
              <h3>Select a conversation</h3>
              <p>Choose from your existing conversations or contact a farmer</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Messages;
