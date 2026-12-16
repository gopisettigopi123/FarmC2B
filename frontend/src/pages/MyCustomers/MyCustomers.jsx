import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../../services';
import { FiMessageSquare, FiMapPin, FiUserMinus, FiPhone, FiMail } from 'react-icons/fi';
import toast from 'react-hot-toast';
import MessageModal from '../../components/MessageModal/MessageModal';
import '../MySellers/MySellers.css';

const MyCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeChat, setActiveChat] = useState(null); // stores buyer object

  const fetchCustomers = async () => {
    try {
      const res = await authService.getSavedCustomers();
      setCustomers(res.data.savedCustomers);
    } catch (err) {
      toast.error('Failed to load saved customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleRemove = async (customerId) => {
    try {
      await authService.removeSavedCustomer(customerId);
      setCustomers((prev) => prev.filter(c => c._id !== customerId));
      toast.success('Customer removed from contacts');
    } catch {
      toast.error('Failed to remove customer');
    }
  };

  const getInitials = (name = '') => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="page-wrapper">
      <div className="container">
        <header className="page-header">
          <h1>My Customers</h1>
          <p>Quickly access and message your saved buyers</p>
        </header>

        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : customers.length > 0 ? (
          <div className="grid-3 animate-fade">
            {customers.map((customer) => (
              <div key={customer._id} className="seller-card card">
                <div className="seller-card-inner">
                  <div className="seller-card-header">
                    <div className="avatar-placeholder seller-avatar">
                      {getInitials(customer.name)}
                    </div>
                    <div>
                      <h3 className="seller-name">
                        {customer.name}
                      </h3>
                      <p className="seller-sub">Customer</p>
                    </div>
                  </div>

                  <div className="seller-details">
                    {customer.address?.city && (
                      <div className="detail-item">
                        <FiMapPin size={14} /> {customer.address.city}, {customer.address.state || 'India'}
                      </div>
                    )}
                    {customer.email && (
                      <div className="detail-item">
                         <FiMail size={14} /> {customer.email}
                      </div>
                    )}
                     {customer.phone && (
                      <div className="detail-item">
                        <FiPhone size={14} /> {customer.phone}
                      </div>
                    )}
                  </div>

                  <div className="seller-actions">
                    <button className="btn btn-primary btn-sm flex-1" onClick={() => setActiveChat(customer)}>
                      <FiMessageSquare /> Message
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleRemove(customer._id)} title="Remove">
                      <FiUserMinus />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <h3>No saved customers yet</h3>
            <p>Save buyers directly from your active conversations.</p>
            <Link to="/messages" className="btn btn-primary" style={{marginTop: '1rem'}}>
              Open Inbox
            </Link>
          </div>
        )}
      </div>

      {activeChat && (
        <MessageModal
          farmerId={activeChat._id}
          farmerName={activeChat.name}
          onClose={() => setActiveChat(null)}
        />
      )}
    </div>
  );
};

export default MyCustomers;
