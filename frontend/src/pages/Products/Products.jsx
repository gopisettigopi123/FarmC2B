import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { productService } from '../../services';
import useDebounce from '../../hooks/useDebounce';
import ProductCard from '../../components/ProductCard/ProductCard';
import { FiSearch, FiFilter, FiX, FiChevronDown } from 'react-icons/fi';
import './Products.css';

const CATEGORIES = ['All', 'Vegetables', 'Fruits', 'Grains', 'Spices', 'Dairy', 'Pulses', 'Others'];
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
];

const Products = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [showFilter, setShowFilter] = useState(false);

  const [filters, setFilters] = useState({
    keyword: searchParams.get('keyword') || '',
    category: searchParams.get('category') || '',
    minPrice: '',
    maxPrice: '',
    isOrganic: false,
    sortBy: 'newest',
  });

  const debouncedKeyword = useDebounce(filters.keyword, 600);

  const fetchProducts = async (pg = 1) => {
    setLoading(true);
    try {
      const params = {
        page: pg,
        limit: 12,
        ...(filters.keyword && { keyword: filters.keyword }),
        ...(filters.category && filters.category !== 'All' && { category: filters.category }),
        ...(filters.minPrice && { minPrice: filters.minPrice }),
        ...(filters.maxPrice && { maxPrice: filters.maxPrice }),
        ...(filters.isOrganic && { isOrganic: true }),
        sortBy: filters.sortBy,
      };
      const res = await productService.getAll(params);
      setProducts(res.data.products);
      setTotal(res.data.total);
      setPages(res.data.pages);
      setPage(pg);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.category, filters.sortBy, filters.isOrganic, debouncedKeyword]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchProducts(1);
  };

  const handleCategoryClick = (cat) => {
    setFilters({ ...filters, category: cat === 'All' ? '' : cat });
  };

  const clearFilters = () => {
    setFilters({ keyword: '', category: '', minPrice: '', maxPrice: '', isOrganic: false, sortBy: 'newest' });
  };

  return (
    <div className="page-wrapper">
      <div className="products-page">
        {/* Header */}
        <div className="products-header">
          <div className="container">
            <h1 className="section-title">Marketplace</h1>
            <p className="section-subtitle">{total} products available directly from farmers</p>

            {/* Search bar */}
            <form onSubmit={handleSearch} className="products-search">
              <div className="input-icon-wrapper" style={{ flex: 1 }}>
                <FiSearch className="input-icon" />
                <input
                  type="text"
                  className="form-control input-with-icon"
                  placeholder="Search products..."
                  value={filters.keyword}
                  onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-primary">Search</button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowFilter(!showFilter)}>
                <FiFilter /> Filters
              </button>
            </form>

            {/* Category pills */}
            <div className="category-pills">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  className={`pill ${(!filters.category && cat === 'All') || filters.category === cat ? 'active' : ''}`}
                  onClick={() => handleCategoryClick(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="container products-body">
          {/* Sidebar Filters */}
          <aside className={`filter-sidebar ${showFilter ? 'open' : ''}`}>
            <div className="filter-header">
              <h3>Filters</h3>
              <button className="btn btn-sm btn-secondary" onClick={clearFilters}>
                <FiX size={12} /> Clear
              </button>
            </div>

            <div className="filter-group">
              <label className="filter-label">Sort By</label>
              <select
                className="form-control"
                value={filters.sortBy}
                onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
              >
                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Price Range (₹)</label>
              <div className="price-range">
                <input
                  type="number" className="form-control" placeholder="Min"
                  value={filters.minPrice}
                  onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                />
                <span>—</span>
                <input
                  type="number" className="form-control" placeholder="Max"
                  value={filters.maxPrice}
                  onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                />
              </div>
            </div>

            <div className="filter-group">
              <label className="filter-checkbox">
                <input
                  type="checkbox"
                  checked={filters.isOrganic}
                  onChange={(e) => setFilters({ ...filters, isOrganic: e.target.checked })}
                />
                <span>🌿 Organic Only</span>
              </label>
            </div>

            <button className="btn btn-primary btn-full" onClick={() => fetchProducts(1)}>
              Apply Filters
            </button>
          </aside>

          {/* Grid */}
          <div className="products-grid-wrapper">
            {loading ? (
              <div className="grid-3">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="card skeleton" style={{ height: 340 }} />
                ))}
              </div>
            ) : products.length > 0 ? (
              <>
                <div className="grid-3">
                  {products.map((p) => <ProductCard key={p._id} product={p} />)}
                </div>
                {/* Pagination */}
                {pages > 1 && (
                  <div className="pagination">
                    {Array.from({ length: pages }, (_, i) => i + 1).map((pg) => (
                      <button
                        key={pg}
                        className={`page-btn ${pg === page ? 'active' : ''}`}
                        onClick={() => fetchProducts(pg)}
                      >
                        {pg}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">🌱</div>
                <h3>No products found</h3>
                <p>Try adjusting your filters or search term</p>
                <button className="btn btn-outline" onClick={clearFilters}>Clear Filters</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Products;
