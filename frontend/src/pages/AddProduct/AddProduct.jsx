import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { productService } from '../../services';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { getAssetUrl } from '../../utils/assetUrl';
import { FiUpload, FiX } from 'react-icons/fi';
import './AddProduct.css';

const CATEGORIES = ['Vegetables', 'Fruits', 'Grains', 'Spices', 'Dairy', 'Pulses', 'Others'];
const PRICE_UNITS = ['kg', 'quintal', 'ton', 'piece', 'dozen', 'box', 'liter'];
const PRODUCT_STATUSES = ['draft', 'active', 'paused', 'upcoming_harvest', 'sold_out', 'archived'];
const AddProduct = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEdit = !!id;

  const [form, setForm] = useState({
    name: '', description: '', category: 'Vegetables', cropVariety: '', qualityGrade: '', price: '',
    priceUnit: 'kg', quantity: '', location: '', isOrganic: false,
    minimumOrderQuantity: 1, isPreOrder: false, expectedHarvestDate: '', status: 'active', negotiable: true,
    depositPercentage: 20
  });
  const [images, setImages] = useState([]);
  const [retainedImages, setRetainedImages] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEdit);

  useEffect(() => {
    if (isEdit) {
      productService.getOne(id)
        .then((res) => {
          const p = res.data.product;
          setForm({
            name: p.name, description: p.description, category: p.category,
            cropVariety: p.cropVariety || '', qualityGrade: p.qualityGrade || '',
            price: p.price, priceUnit: p.priceUnit, quantity: p.quantity,
            location: p.location || '', isOrganic: p.isOrganic,
            minimumOrderQuantity: p.minimumOrderQuantity,
            status: p.status || 'active', negotiable: p.negotiable !== false,
            isPreOrder: p.isPreOrder || false,
            expectedHarvestDate: p.expectedHarvestDate ? new Date(p.expectedHarvestDate).toISOString().split('T')[0] : '',
            depositPercentage: p.depositPercentage || 20 
          });
          setRetainedImages(p.images || []);
          setPreviews((p.images || []).map(getAssetUrl));
        })
        .catch(() => toast.error('Failed to load product'))
        .finally(() => setFetching(false));
    }
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const handleImages = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + previews.length > 5) {
      toast.error('Maximum 5 images allowed');
      e.target.value = '';
      return;
    }
    setImages((prev) => [...prev, ...files]);
    const newPreviews = files.map((f) => URL.createObjectURL(f));
    setPreviews((prev) => [...prev, ...newPreviews]);
  };

  const removeImage = (idx) => {
    const isExistingImage = idx < retainedImages.length;
    if (isExistingImage) {
      setRetainedImages((prev) => prev.filter((_, i) => i !== idx));
    } else {
      const fileIndex = idx - retainedImages.length;
      const removedPreview = previews[idx];
      if (removedPreview?.startsWith('blob:')) URL.revokeObjectURL(removedPreview);
      setImages((prev) => prev.filter((_, i) => i !== fileIndex));
    }
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.price || !form.quantity || !form.category) {
      return toast.error('Please fill all required fields');
    }
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, v));
      if (isEdit) {
        formData.append('existingImages', JSON.stringify(retainedImages));
      }
      images.forEach((file) => formData.append('images', file));

      if (isEdit) {
        await productService.update(id, formData);
        toast.success('Product updated!');
      } else {
        await productService.create(formData);
        toast.success('Product created! 🌾');
      }
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save product');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <div className="page-wrapper loading-page"><div className="spinner" /></div>;

  return (
    <div className="page-wrapper">
      <div className="container add-product-page">
        <div className="add-product-header">
          <h1 className="section-title">{isEdit ? 'Edit Product' : 'Add New Product'}</h1>
          <p className="section-subtitle">
            {isEdit ? 'Update your product details' : 'List your produce and reach buyers across India'}
          </p>
        </div>

        <div className="add-product-grid">
          <form onSubmit={handleSubmit} className="product-form">
            <div className="form-section">
              <h3 className="form-section-title">Product Information</h3>

              <div className="form-group">
                <label className="form-label">Product Name *</label>
                <input name="name" className="form-control" value={form.name}
                  onChange={handleChange} placeholder="e.g. Fresh Tomatoes" />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select name="category" className="form-control" value={form.category} onChange={handleChange}>
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Organic?</label>
                  <label className="filter-checkbox" style={{ marginTop: 10 }}>
                    <input type="checkbox" name="isOrganic" checked={form.isOrganic} onChange={handleChange} />
                    <span>🌿 Certified Organic</span>
                  </label>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea name="description" className="form-control" value={form.description}
                  onChange={handleChange} placeholder="Describe your product — quality, origin, variety..." />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Crop variety</label>
                  <input name="cropVariety" className="form-control" value={form.cropVariety} onChange={handleChange} placeholder="e.g. Hybrid tomato" />
                </div>
                <div className="form-group">
                  <label className="form-label">Quality grade</label>
                  <input name="qualityGrade" className="form-control" value={form.qualityGrade} onChange={handleChange} placeholder="e.g. Grade A" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Farm pickup location</label>
                <input name="location" className="form-control" value={form.location} onChange={handleChange} placeholder="Village, district, state" />
              </div>
            </div>

            <div className="form-section">
              <h3 className="form-section-title">Pricing & Stock</h3>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Price (₹) *</label>
                  <input type="number" name="price" className="form-control" value={form.price}
                    onChange={handleChange} placeholder="Enter price" min="0" />
                </div>
                <div className="form-group">
                  <label className="form-label">Price Unit</label>
                  <select name="priceUnit" className="form-control" value={form.priceUnit} onChange={handleChange}>
                    {PRICE_UNITS.map((u) => <option key={u}>{u}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Listing status</label>
                  <select name="status" className="form-control" value={form.status} onChange={handleChange}>{PRODUCT_STATUSES.map((status) => <option key={status} value={status}>{status.replace('_', ' ')}</option>)}</select>
                </div>
                <div className="form-group">
                  <label className="filter-checkbox" style={{ marginTop: 28 }}><input type="checkbox" name="negotiable" checked={form.negotiable} onChange={handleChange} /><span>Price is negotiable</span></label>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Available Quantity *</label>
                  <input type="number" name="quantity" className="form-control" value={form.quantity}
                    onChange={handleChange} placeholder="e.g. 100" min="0" />
                </div>
                <div className="form-group">
                  <label className="form-label">Min. Order Qty</label>
                  <input type="number" name="minimumOrderQuantity" className="form-control"
                    value={form.minimumOrderQuantity} onChange={handleChange} min="1" />
                </div>
              </div>

            </div>

            <div className="form-section">
              <h3 className="form-section-title">Contract Farming (Pre-Order)</h3>
              <p className="form-section-desc">Enable this if the crop is still growing and you want to take advance bookings.</p>
              
              <div className="form-group">
                <label className="filter-checkbox">
                  <input type="checkbox" name="isPreOrder" checked={form.isPreOrder} onChange={handleChange} />
                  <span>🌟 Enable Pre-Harvest Booking</span>
                </label>
              </div>

              {form.isPreOrder && (
                <div className="form-row animate-slide">
                  <div className="form-group">
                    <label className="form-label">Expected Harvest Date *</label>
                    <input type="date" name="expectedHarvestDate" className="form-control" 
                      value={form.expectedHarvestDate} onChange={handleChange} required={form.isPreOrder} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Min. Deposit (%) *</label>
                    <input type="number" name="depositPercentage" className="form-control" 
                      value={form.depositPercentage} onChange={handleChange} min="5" max="100" />
                  </div>
                </div>
              )}
            </div>

            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/dashboard')}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Saving...' : isEdit ? 'Update Product' : 'List Product'}
              </button>
            </div>
          </form>

          {/* Image Upload */}
          <div className="image-upload-section">
            <h3 className="form-section-title">Product Images</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-faint)', marginBottom: 16 }}>
              Upload up to 5 product images. First image is the main photo.
            </p>

            <div className="image-previews">
              {previews.map((src, i) => (
                <div key={i} className="image-preview">
                  <img src={src} alt={`preview ${i}`} />
                  <button type="button" className="image-remove" onClick={() => removeImage(i)}>
                    <FiX size={12} />
                  </button>
                  {i === 0 && <div className="main-photo-tag">Main</div>}
                </div>
              ))}

              {previews.length < 5 && (
                <label className="image-upload-btn">
                  <FiUpload size={24} />
                  <span>Upload Image</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                    multiple
                    onChange={handleImages}
                    style={{ display: 'none' }}
                  />
                </label>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddProduct;
