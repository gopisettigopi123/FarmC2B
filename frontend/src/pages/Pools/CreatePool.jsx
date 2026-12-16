import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { poolService } from '../../services';
import toast from 'react-hot-toast';
import { FiX, FiUploadCloud } from 'react-icons/fi';
import './CreatePool.css';

const CreatePool = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    unit: 'kg',
    targetQuantity: '',
    minContribution: '',
    pricePerUnit: '',
    deadline: '',
  });

  const [images, setImages] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(false);

  const CATEGORIES = ['Vegetables', 'Fruits', 'Grains', 'Spices', 'Dairy', 'Pulses', 'Others'];
  const UNITS = ['kg', 'quintal', 'ton', 'box'];

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + images.length > 3) {
      return toast.error('Maximum 3 images allowed');
    }
    setImages((prev) => [...prev, ...files]);
    const newPreviews = files.map((file) => URL.createObjectURL(file));
    setPreviews((prev) => [...prev, ...newPreviews]);
  };

  const removeImage = (idx) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.targetQuantity || !form.pricePerUnit || !form.category || !form.deadline) {
      return toast.error('Please fill all required fields');
    }
    
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, v));
      images.forEach((file) => formData.append('images', file));

      await poolService.create(formData);
      toast.success('Pool created successfully! 🤝');
      navigate('/pools');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create pool');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-wrapper fade-in">
      <div className="container" style={{ maxWidth: 800, padding: '40px 20px' }}>
        <h1 className="section-title">Create a Bulk Pool 📦</h1>
        <p className="text-secondary" style={{ marginBottom: 24 }}>
          Group your harvest with other farmers to meet large export or wholesale demands.
        </p>

        <form className="card card-body create-pool-form" onSubmit={handleSubmit}>
          
          <div className="form-group">
            <label className="form-label">Pool Title *</label>
            <input 
              type="text" 
              className="form-control" 
              placeholder="e.g. 10 Tons Export Quality Sona Masoori Rice" 
              value={form.title}
              onChange={(e) => setForm({...form, title: e.target.value})}
              required 
            />
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select className="form-control" value={form.category} onChange={(e) => setForm({...form, category: e.target.value})} required>
                <option value="">Select Category</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">Measurement Unit *</label>
              <select className="form-control" value={form.unit} onChange={(e) => setForm({...form, unit: e.target.value})} required>
                {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>

          <div className="form-row-3">
            <div className="form-group">
              <label className="form-label">Target Quantity *</label>
              <input type="number" className="form-control" value={form.targetQuantity} onChange={(e) => setForm({...form, targetQuantity: e.target.value})} required min="1" />
            </div>

            <div className="form-group">
              <label className="form-label">Min Contribution</label>
              <input type="number" className="form-control" placeholder="e.g. 100" value={form.minContribution} onChange={(e) => setForm({...form, minContribution: e.target.value})} min="1" />
            </div>

            <div className="form-group">
              <label className="form-label">Price per Unit (₹) *</label>
              <input type="number" className="form-control" value={form.pricePerUnit} onChange={(e) => setForm({...form, pricePerUnit: e.target.value})} required min="0" />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Pool Closing Date *</label>
            <input type="date" className="form-control" value={form.deadline} onChange={(e) => setForm({...form, deadline: e.target.value})} required />
          </div>

          <div className="form-group">
            <label className="form-label">Description & Requirements *</label>
            <textarea 
              className="form-control" 
              rows="4" 
              placeholder="Describe the quality requirements for this pool (e.g. Moisture content < 12%, fully organic only)..."
              value={form.description}
              onChange={(e) => setForm({...form, description: e.target.value})}
              required
            ></textarea>
          </div>

          <div className="form-group">
            <label className="form-label">Images (Max 3)</label>
            <div className="image-upload-wrapper">
              <div className="image-previews">
                {previews.map((src, i) => (
                  <div key={i} className="preview-box">
                    <img src={src} alt="Preview" />
                    <button type="button" className="remove-img-btn" onClick={() => removeImage(i)}>
                      <FiX />
                    </button>
                  </div>
                ))}
                {previews.length < 3 && (
                  <label className="upload-box">
                    <FiUploadCloud size={24} />
                    <span>Upload</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                      onChange={handleImageChange}
                      hidden
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          <div className="form-actions" style={{ marginTop: 20 }}>
            <button type="button" className="btn btn-ghost" onClick={() => navigate('/pools')}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              {loading ? 'Creating...' : 'Launch Pool'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default CreatePool;
