const Product = require('../models/Product');

// @desc    Get all products (with search, filter, sort, pagination)
// @route   GET /api/products
// @access  Public
exports.getProducts = async (req, res, next) => {
  try {
    const {
      keyword,
      category,
      minPrice,
      maxPrice,
      location,
      isOrganic,
      isPreOrder,
      farmer,
      sortBy,
      page = 1,
      limit = 12,
    } = req.query;

    const query = { isAvailable: true, $or: [{ status: { $in: ['active', 'upcoming_harvest'] } }, { status: { $exists: false } }], quantity: { $gt: 0 } };

    if (keyword) {
      query.$text = { $search: keyword };
    }
    if (category) query.category = category;
    if (location) query.location = { $regex: location, $options: 'i' };
    if (isOrganic === 'true') query.isOrganic = true;
    if (isPreOrder === 'true') query.isPreOrder = true;
    if (farmer) query.farmer = farmer;
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    // Sort options
    let sort = {};
    switch (sortBy) {
      case 'price_asc': sort = { price: 1 }; break;
      case 'price_desc': sort = { price: -1 }; break;
      case 'rating': sort = { averageRating: -1 }; break;
      case 'newest': sort = { createdAt: -1 }; break;
      default: sort = { createdAt: -1 };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .populate('farmer', 'name farmName farmLocation avatar averageRating isVerified')
      .sort(sort)
      .skip(skip)
      .limit(Number(limit));

    res.json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      products,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Public
exports.getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate(
      'farmer',
      'name farmName farmLocation farmDescription avatar averageRating totalReviews phone isVerified'
    );
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// @desc    Create product
// @route   POST /api/products
// @access  Private (Farmer)
exports.createProduct = async (req, res, next) => {
  try {
    const {
      name, description, category, cropVariety, qualityGrade, price, priceUnit,
      quantity, location, isOrganic, harvestDate, expiryDate,
      minimumOrderQuantity, tags, status, negotiable,
      isPreOrder, expectedHarvestDate, depositPercentage
    } = req.body;

    const images = req.files ? req.files.map((f) => `/uploads/${f.filename}`) : [];

    const product = await Product.create({
      name, description, category, cropVariety, qualityGrade, price, priceUnit,
      quantity, location, isOrganic, harvestDate, expiryDate,
      minimumOrderQuantity, tags: tags ? JSON.parse(tags) : [], status: status || 'active',
      negotiable: negotiable !== 'false' && negotiable !== false,
      isPreOrder: isPreOrder === 'true' || isPreOrder === true,
      expectedHarvestDate: expectedHarvestDate || null,
      depositPercentage: Number(depositPercentage) || 20,
      images,
      farmer: req.user._id,
    });

    await product.populate('farmer', 'name farmName farmLocation avatar');
    res.status(201).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private (Farmer - owner only)
exports.updateProduct = async (req, res, next) => {
  try {
    let product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    if (product.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this product' });
    }

    const updates = { ...req.body };
    if (updates.tags && typeof updates.tags === 'string') {
      updates.tags = JSON.parse(updates.tags);
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'existingImages')) {
      let existingImages;
      try {
        existingImages = JSON.parse(req.body.existingImages);
      } catch {
        return res.status(400).json({ success: false, message: 'Invalid product image list' });
      }

      const currentImages = product.images || [];
      const currentImageSet = new Set(currentImages);
      if (
        !Array.isArray(existingImages) ||
        existingImages.length > 5 ||
        existingImages.some((image) => typeof image !== 'string' || !currentImageSet.has(image)) ||
        new Set(existingImages).size !== existingImages.length
      ) {
        return res.status(400).json({ success: false, message: 'Invalid product image list' });
      }

      const newImages = (req.files || []).map((file) => `/uploads/${file.filename}`);
      if (existingImages.length + newImages.length > 5) {
        return res.status(400).json({ success: false, message: 'A product can have at most 5 images' });
      }
      updates.images = [...existingImages, ...newImages];
      delete updates.existingImages;
    } else if (req.files && req.files.length > 0) {
      const newImages = req.files.map((f) => `/uploads/${f.filename}`);
      updates.images = [...(product.images || []), ...newImages];
    }

    product = await Product.findByIdAndUpdate(req.params.id, updates, {
      new: true, runValidators: true,
    }).populate('farmer', 'name farmName farmLocation avatar');

    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private (Farmer - owner only)
exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    if (product.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this product' });
    }
    await product.deleteOne();
    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get farmer's own products
// @route   GET /api/products/my-products
// @access  Private (Farmer)
exports.getMyProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ farmer: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, products });
  } catch (error) {
    next(error);
  }
};

// @desc    Get featured products (top-rated, newest)
// @route   GET /api/products/featured
// @access  Public
exports.getFeaturedProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ isAvailable: true, $or: [{ status: { $in: ['active', 'upcoming_harvest'] } }, { status: { $exists: false } }], quantity: { $gt: 0 } })
      .populate('farmer', 'name farmName avatar averageRating isVerified')
      .sort({ averageRating: -1, soldCount: -1, createdAt: -1 })
      .limit(8);
    res.json({ success: true, products });
  } catch (error) {
    next(error);
  }
};
