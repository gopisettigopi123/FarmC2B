import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiMapPin, FiPlus, FiSearch } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { requirementService } from '../../services';
import './Requirements.css';

const CATEGORIES = ['Vegetables', 'Fruits', 'Grains', 'Spices', 'Dairy', 'Pulses', 'Others'];
const UNITS = ['kg', 'quintal', 'ton', 'piece', 'dozen', 'box', 'liter'];

const dateAfterDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

const emptyForm = () => ({
  cropName: '',
  category: 'Vegetables',
  variety: '',
  quantity: '',
  unit: 'kg',
  expectedPrice: '',
  qualityRequirements: '',
  state: '',
  district: '',
  mandal: '',
  village: '',
  deliveryDate: dateAfterDays(7),
  expiresAt: dateAfterDays(30),
});

const Requirements = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [requirements, setRequirements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    requirementService.getAll({ limit: 50 })
      .then((response) => setRequirements(response.data.requirements))
      .catch(() => toast.error('Could not load buyer requirements'))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!isAuthenticated) return navigate('/login');
    setSubmitting(true);
    try {
      const { state, district, mandal, village, ...details } = form;
      const response = await requirementService.create({
        ...details,
        quantity: Number(form.quantity),
        expectedPrice: Number(form.expectedPrice),
        location: { state, district, mandal, village },
      });
      toast.success('Your crop requirement is now open to farmers');
      navigate(`/requirements/${response.data.requirement._id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not publish requirement');
    } finally {
      setSubmitting(false);
    }
  };

  const visibleRequirements = requirements.filter((requirement) =>
    `${requirement.cropName} ${requirement.variety || ''} ${requirement.location?.district || ''} ${requirement.location?.state || ''}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  return (
    <main className="page-wrapper requirements-page">
      <header className="requirements-heading">
        <div className="container">
          <div className="requirements-heading-copy">
            <span className="eyebrow">Direct sourcing</span>
            <h1 className="section-title">Buyer requirements</h1>
            <p className="section-subtitle">
              Tell farmers what you need. Compare their quantities, prices and harvest availability.
            </p>
          </div>
          {user?.role === 'buyer' && (
            <button className="btn btn-primary" onClick={() => setShowForm((open) => !open)}>
              <FiPlus /> {showForm ? 'Hide form' : 'Post a requirement'}
            </button>
          )}
        </div>
      </header>

      <div className="container requirements-content">
        {showForm && user?.role === 'buyer' && (
          <form className="card requirement-form" onSubmit={handleCreate}>
            <div className="requirement-form-heading">
              <div>
                <h2>What do you need?</h2>
                <p>Farmers will send offers you can review before placing an order.</p>
              </div>
            </div>
            <div className="requirement-form-grid">
              <label className="form-group">
                <span className="form-label">Crop *</span>
                <input className="form-control" maxLength="100" required value={form.cropName}
                  onChange={(event) => setForm({ ...form, cropName: event.target.value })} />
              </label>
              <label className="form-group">
                <span className="form-label">Category</span>
                <select className="form-control" value={form.category}
                  onChange={(event) => setForm({ ...form, category: event.target.value })}>
                  {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
                </select>
              </label>
              <label className="form-group">
                <span className="form-label">Variety</span>
                <input className="form-control" maxLength="100" value={form.variety}
                  onChange={(event) => setForm({ ...form, variety: event.target.value })} />
              </label>
              <label className="form-group">
                <span className="form-label">Quantity *</span>
                <input className="form-control" type="number" min="1" step="any" required value={form.quantity}
                  onChange={(event) => setForm({ ...form, quantity: event.target.value })} />
              </label>
              <label className="form-group">
                <span className="form-label">Unit *</span>
                <select className="form-control" value={form.unit}
                  onChange={(event) => setForm({ ...form, unit: event.target.value })}>
                  {UNITS.map((unit) => <option key={unit}>{unit}</option>)}
                </select>
              </label>
              <label className="form-group">
                <span className="form-label">Expected price per unit (₹) *</span>
                <input className="form-control" type="number" min="0.01" step="0.01" required value={form.expectedPrice}
                  onChange={(event) => setForm({ ...form, expectedPrice: event.target.value })} />
              </label>
              <label className="form-group">
                <span className="form-label">State *</span>
                <input className="form-control" maxLength="100" required value={form.state}
                  onChange={(event) => setForm({ ...form, state: event.target.value })} />
              </label>
              <label className="form-group">
                <span className="form-label">District *</span>
                <input className="form-control" maxLength="100" required value={form.district}
                  onChange={(event) => setForm({ ...form, district: event.target.value })} />
              </label>
              <label className="form-group">
                <span className="form-label">Mandal / Taluk</span>
                <input className="form-control" maxLength="100" value={form.mandal}
                  onChange={(event) => setForm({ ...form, mandal: event.target.value })} />
              </label>
              <label className="form-group">
                <span className="form-label">Village</span>
                <input className="form-control" maxLength="100" value={form.village}
                  onChange={(event) => setForm({ ...form, village: event.target.value })} />
              </label>
              <label className="form-group">
                <span className="form-label">Delivery needed by *</span>
                <input className="form-control" type="date" min={dateAfterDays(1)} required value={form.deliveryDate}
                  onChange={(event) => setForm({ ...form, deliveryDate: event.target.value })} />
              </label>
              <label className="form-group">
                <span className="form-label">Close offers after *</span>
                <input className="form-control" type="date" min={dateAfterDays(1)} required value={form.expiresAt}
                  onChange={(event) => setForm({ ...form, expiresAt: event.target.value })} />
              </label>
              <label className="form-group requirement-form-wide">
                <span className="form-label">Quality, grade or delivery notes</span>
                <textarea className="form-control" maxLength="1000" rows="3" value={form.qualityRequirements}
                  onChange={(event) => setForm({ ...form, qualityRequirements: event.target.value })} />
              </label>
            </div>
            <div className="requirement-form-actions">
              <span>Offers do not charge or collect payment. Orders use the existing COD workflow.</span>
              <button className="btn btn-primary" type="submit" disabled={submitting}>
                {submitting ? 'Publishing…' : 'Publish requirement'}
              </button>
            </div>
          </form>
        )}

        <div className="requirements-list-heading">
          <div>
            <h2>Open requests</h2>
            <p>Farmers can quote the quantity they can supply.</p>
          </div>
          <label className="requirements-search">
            <FiSearch aria-hidden="true" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search crop or district" />
          </label>
        </div>

        {loading ? (
          <div className="grid-3">{[1, 2, 3].map((item) => <div key={item} className="card skeleton requirement-skeleton" />)}</div>
        ) : visibleRequirements.length ? (
          <div className="requirements-grid">
            {visibleRequirements.map((requirement) => (
              <article className="card requirement-card" key={requirement._id}>
                <div className="requirement-card-top">
                  <span className="requirement-category">{requirement.category}</span>
                  <span className="requirement-status">Open for offers</span>
                </div>
                <h3>{requirement.cropName}{requirement.variety ? ` · ${requirement.variety}` : ''}</h3>
                <p className="requirement-quantity">
                  {requirement.quantity - requirement.fulfilledQuantity} {requirement.unit} requested
                </p>
                <p className="requirement-price">
                  Target ₹{requirement.expectedPrice.toLocaleString('en-IN')} <span>/ {requirement.unit}</span>
                </p>
                <p className="requirement-location">
                  <FiMapPin aria-hidden="true" />
                  {[requirement.location?.village, requirement.location?.mandal, requirement.location?.district, requirement.location?.state]
                    .filter(Boolean).join(', ')}
                </p>
                <div className="requirement-card-footer">
                  <span>Needed by {new Date(requirement.deliveryDate).toLocaleDateString('en-IN')}</span>
                  <Link className="btn btn-secondary btn-sm" to={`/requirements/${requirement._id}`}>
                    View request
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="card empty-state requirement-empty">
            <div className="empty-state-icon">🌱</div>
            <h3>{search ? 'No matching requests' : 'No open requirements yet'}</h3>
            <p>{search ? 'Try another crop or district.' : 'Buyer requests will appear here when posted.'}</p>
          </div>
        )}
      </div>
    </main>
  );
};

export default Requirements;
