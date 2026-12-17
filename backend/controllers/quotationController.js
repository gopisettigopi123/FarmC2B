const mongoose = require('mongoose');
const Product = require('../models/Product');
const Quotation = require('../models/Quotation');
const Requirement = require('../models/Requirement');
const Order = require('../models/Order');
const PurchaseRequest = require('../models/PurchaseRequest');

const OFFER_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

const populateQuotation = (query) => query
  .populate('buyer', 'name')
  .populate('farmer', 'name farmName')
  .populate('currentOfferBy', 'name role')
  .populate('acceptedBy', 'name role')
  .populate('confirmations.actor', 'name role')
  .populate('history.actor', 'name role')
  .populate('requirement', 'cropName variety quantity unit expectedPrice location deliveryDate status')
  .populate('purchaseRequest', 'status deliveryAddress preferredDeliveryDate qualityRequirements additionalRequirements')
  .populate('product', 'name price priceUnit quantity minimumOrderQuantity farmer')
  .populate('order');

const expireIfNeeded = async (quotation) => {
  if (quotation.status !== 'pending' || quotation.expiresAt > new Date()) return quotation;

  const updated = await Quotation.findOneAndUpdate(
    { _id: quotation._id, status: 'pending', expiresAt: { $lte: new Date() } },
    {
      $set: { status: 'expired' },
      $push: {
        history: {
          actor: quotation.currentOfferBy,
          action: 'expired',
          price: quotation.currentPrice,
          quantity: quotation.currentQuantity,
        },
      },
    },
    { new: true }
  );
  return updated || Quotation.findById(quotation._id);
};

const isValidOffer = (price, quantity) =>
  Number.isFinite(price) &&
  price > 0 &&
  Number.isFinite(quantity) &&
  quantity >= 1 &&
  Number.isFinite(price * quantity) &&
  price * quantity <= Number.MAX_SAFE_INTEGER;

exports.getMyQuotations = async (req, res, next) => {
  try {
    const query = req.user.role === 'buyer'
      ? { buyer: req.user._id }
      : { farmer: req.user._id };
    const quotations = await populateQuotation(
      Quotation.find(query).sort({ updatedAt: -1 }).limit(100)
    );
    res.json({ success: true, quotations });
  } catch (error) {
    next(error);
  }
};

exports.getQuotation = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    let quotation = await Quotation.findById(req.params.id);
    if (!quotation) return res.status(404).json({ success: false, message: 'Quotation not found' });
    if (![quotation.buyer, quotation.farmer].some((id) => id.toString() === req.user._id.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    quotation = await expireIfNeeded(quotation);
    quotation = await populateQuotation(Quotation.findById(quotation._id));
    res.json({ success: true, quotation });
  } catch (error) {
    next(error);
  }
};

exports.createQuotation = async (req, res, next) => {
  try {
    const { requirementId, productId, purchaseRequestId, price, quantity, message } = req.body;
    const sourceCount = purchaseRequestId ? 1 : [requirementId, productId].filter(Boolean).length;
    if (!isValidOffer(price, quantity) || sourceCount !== 1) {
      return res.status(400).json({ success: false, message: 'Provide one valid product, requirement, or purchase request offer with price and quantity' });
    }
    if (message !== undefined && (typeof message !== 'string' || message.length > 500)) {
      return res.status(400).json({ success: false, message: 'Offer message cannot exceed 500 characters' });
    }
    if (requirementId && !mongoose.isValidObjectId(requirementId)) {
      return res.status(400).json({ success: false, message: 'Invalid requirement ID' });
    }
    if (productId && !mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID' });
    }

    let requirement;
    let product;
    let buyerId;
    let farmerId;
    let offerExpiry = new Date(Date.now() + OFFER_LIFETIME_MS);

    if (purchaseRequestId) {
      if (req.user.role !== 'buyer' && req.user.role !== 'farmer') return res.status(403).json({ success: false, message: 'Only request participants can negotiate' });
      if (!mongoose.isValidObjectId(purchaseRequestId)) return res.status(400).json({ success: false, message: 'Invalid purchase request ID' });
      const purchaseRequest = await PurchaseRequest.findById(purchaseRequestId);
      if (!purchaseRequest) return res.status(404).json({ success: false, message: 'Purchase request not found' });
      if (![purchaseRequest.buyer, purchaseRequest.farmer].some((id) => id.toString() === req.user._id.toString())) return res.status(403).json({ success: false, message: 'You are not a participant in this request' });
      if (['Rejected', 'Withdrawn', 'Expired', 'Converted to Order'].includes(purchaseRequest.status)) return res.status(409).json({ success: false, message: 'This purchase request is no longer negotiable' });
      const requestedItem = purchaseRequest.items.find((item) => item.product.toString() === productId?.toString()) || purchaseRequest.items[0];
      if (!requestedItem || quantity > requestedItem.quantity) return res.status(400).json({ success: false, message: 'Offer quantity cannot exceed the requested quantity' });
      const sourceProduct = await Product.findById(requestedItem.product);
      if (!sourceProduct || !sourceProduct.isAvailable || quantity > sourceProduct.quantity) return res.status(409).json({ success: false, message: 'The requested product is no longer available' });
      buyerId = purchaseRequest.buyer;
      farmerId = purchaseRequest.farmer;
      product = sourceProduct;
      if (purchaseRequest.expiresAt < offerExpiry) offerExpiry = purchaseRequest.expiresAt;
    } else if (requirementId) {
      if (req.user.role !== 'farmer' || !mongoose.isValidObjectId(requirementId)) {
        return res.status(403).json({ success: false, message: 'Only farmers can quote on valid buyer requirements' });
      }
      requirement = await Requirement.findById(requirementId);
      if (!requirement) return res.status(404).json({ success: false, message: 'Requirement not found' });
      if (requirement.status !== 'open' || requirement.expiresAt <= new Date()) {
        return res.status(409).json({ success: false, message: 'This requirement is no longer accepting quotations' });
      }
      if (requirement.buyer.toString() === req.user._id.toString()) {
        return res.status(400).json({ success: false, message: 'You cannot quote on your own requirement' });
      }
      if (quantity > requirement.quantity - requirement.fulfilledQuantity) {
        return res.status(400).json({ success: false, message: 'Quotation quantity exceeds the remaining requirement' });
      }
      buyerId = requirement.buyer;
      farmerId = req.user._id;
      if (offerExpiry > requirement.expiresAt) offerExpiry = requirement.expiresAt;
    } else {
      if (req.user.role !== 'buyer') {
        return res.status(403).json({ success: false, message: 'Only buyers can make product offers' });
      }
      product = await Product.findById(productId);
      if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
      if (!product.isAvailable || quantity > product.quantity || quantity < product.minimumOrderQuantity) {
        return res.status(409).json({ success: false, message: 'Offer quantity is outside the product availability or minimum order' });
      }
      if (product.farmer.toString() === req.user._id.toString()) {
        return res.status(400).json({ success: false, message: 'You cannot make an offer on your own product' });
      }
      buyerId = req.user._id;
      farmerId = product.farmer;
    }

    let existingOffer = await Quotation.findOne(
      purchaseRequestId
        ? { purchaseRequest: purchaseRequestId }
        : requirement
        ? { requirement: requirement._id, farmer: farmerId }
        : { product: product._id, buyer: buyerId }
    );
    if (existingOffer) {
      existingOffer = await expireIfNeeded(existingOffer);
      if (!['rejected', 'expired'].includes(existingOffer.status)) {
        return res.status(409).json({ success: false, message: 'An offer already exists for this listing; continue that negotiation' });
      }

      const reopened = await Quotation.findOneAndUpdate(
        { _id: existingOffer._id, status: existingOffer.status },
        {
          $set: {
            currentPrice: price,
            currentQuantity: quantity,
            currentOfferBy: req.user._id,
            expiresAt: offerExpiry,
            status: 'pending',
          },
          $unset: { acceptedBy: 1, confirmedPrice: 1, confirmedQuantity: 1, order: 1 },
          $push: {
            history: {
              actor: req.user._id,
              action: 'submitted',
              price,
              quantity,
              message,
              expiresAt: offerExpiry,
            },
          },
        },
        { new: true, runValidators: true }
      );
      if (!reopened) return res.status(409).json({ success: false, message: 'Offer changed; refresh and try again' });
      if (purchaseRequestId) await PurchaseRequest.updateOne({ _id: purchaseRequestId, status: { $in: ['Submitted', 'Under Review'] } }, { $set: { status: 'Negotiating' }, $push: { history: { status: 'Negotiating', actor: req.user._id, note: 'Structured negotiation started' } } });
      return res.status(201).json({
        success: true,
        quotation: await populateQuotation(Quotation.findById(reopened._id)),
      });
    }

    const quotation = await Quotation.create({
      ...(purchaseRequestId ? { purchaseRequest: purchaseRequestId, product: product._id } : requirement ? { requirement: requirement._id } : { product: product._id }),
      buyer: buyerId,
      farmer: farmerId,
      currentPrice: price,
      currentQuantity: quantity,
      currentOfferBy: req.user._id,
      expiresAt: offerExpiry,
      history: [{
        actor: req.user._id,
        action: 'submitted',
        price,
        quantity,
        message,
        expiresAt: offerExpiry,
      }],
    });

    if (purchaseRequestId) await PurchaseRequest.updateOne({ _id: purchaseRequestId, status: { $in: ['Submitted', 'Under Review'] } }, { $set: { status: 'Negotiating' }, $push: { history: { status: 'Negotiating', actor: req.user._id, note: 'Structured negotiation started' } } });

    res.status(201).json({
      success: true,
      quotation: await populateQuotation(Quotation.findById(quotation._id)),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'You have already submitted an offer for this listing' });
    }
    next(error);
  }
};

exports.respondToQuotation = async (req, res, next) => {
  try {
    const { action, price, quantity, message } = req.body;
    if (!['accept', 'reject', 'counter'].includes(action)) {
      return res.status(400).json({ success: false, message: 'Choose accept, reject, or counter' });
    }
    if (action === 'counter' && !isValidOffer(price, quantity)) {
      return res.status(400).json({ success: false, message: 'Enter a valid counter price and quantity' });
    }
    if (message !== undefined && (typeof message !== 'string' || message.length > 500)) {
      return res.status(400).json({ success: false, message: 'Offer message cannot exceed 500 characters' });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    let quotation = await Quotation.findById(req.params.id);
    if (!quotation) return res.status(404).json({ success: false, message: 'Quotation not found' });

    const actorId = req.user._id.toString();
    const isBuyer = quotation.buyer.toString() === actorId;
    const isFarmer = quotation.farmer.toString() === actorId;
    if (!isBuyer && !isFarmer) return res.status(403).json({ success: false, message: 'Not authorized' });

    quotation = await expireIfNeeded(quotation);
    if (!quotation || quotation.status !== 'pending') {
      return res.status(409).json({ success: false, message: 'This offer is no longer active' });
    }
    if (quotation.currentOfferBy.toString() === actorId) {
      return res.status(409).json({ success: false, message: 'Wait for the other party to respond to the current offer' });
    }

    let requirement;
    let product;
    if (quotation.requirement) {
      requirement = await Requirement.findById(quotation.requirement);
      if (!requirement || requirement.status !== 'open' || requirement.expiresAt <= new Date()) {
        return res.status(409).json({ success: false, message: 'This requirement is no longer active' });
      }
      const proposedQuantity = action === 'counter' ? quantity : quotation.currentQuantity;
      if (proposedQuantity > requirement.quantity - requirement.fulfilledQuantity) {
        return res.status(409).json({ success: false, message: 'Offer quantity exceeds the remaining requirement' });
      }
    } else {
      product = await Product.findById(quotation.product);
      if (!product || !product.isAvailable) {
        return res.status(409).json({ success: false, message: 'This product is no longer available' });
      }
      const proposedQuantity = action === 'counter' ? quantity : quotation.currentQuantity;
      if (proposedQuantity > product.quantity || proposedQuantity < product.minimumOrderQuantity) {
        return res.status(409).json({ success: false, message: 'Offer quantity is outside the current product availability' });
      }
    }

    const now = new Date();
    const update = { $push: { history: {
      actor: req.user._id,
      action: action === 'counter' ? 'countered' : action === 'accept' ? 'accepted' : 'rejected',
      price: action === 'counter' ? price : quotation.currentPrice,
      quantity: action === 'counter' ? quantity : quotation.currentQuantity,
      message,
    } } };
    const conditions = {
      _id: quotation._id,
      status: 'pending',
      currentOfferBy: quotation.currentOfferBy,
      expiresAt: { $gt: now },
    };

    if (action === 'counter') {
      let nextExpiry = new Date(now.getTime() + OFFER_LIFETIME_MS);
      if (requirement && nextExpiry > requirement.expiresAt) nextExpiry = requirement.expiresAt;
      update.$set = {
        currentPrice: price,
        currentQuantity: quantity,
        currentOfferBy: req.user._id,
        expiresAt: nextExpiry,
        agreementVersion: (quotation.agreementVersion || 1) + 1,
        confirmations: [],
      };
      update.$push.history.expiresAt = nextExpiry;
    } else if (action === 'accept') {
      update.$set = {
        status: 'accepted',
        acceptedBy: req.user._id,
        confirmedPrice: quotation.currentPrice,
        confirmedQuantity: quotation.currentQuantity,
        confirmations: [],
      };
    } else {
      update.$set = { status: 'rejected' };
    }

    const updated = await Quotation.findOneAndUpdate(conditions, update, { new: true, runValidators: true });
    if (!updated) return res.status(409).json({ success: false, message: 'Offer changed; refresh and try again' });

    if (quotation.purchaseRequest) {
      const nextStatus = action === 'counter' ? 'Negotiating' : action === 'accept' ? 'Offer Accepted' : 'Rejected';
      await PurchaseRequest.updateOne({ _id: quotation.purchaseRequest, status: { $nin: ['Converted to Order', 'Rejected', 'Withdrawn', 'Expired'] } }, { $set: { status: nextStatus }, $push: { history: { status: nextStatus, actor: req.user._id, note: `Negotiation offer ${action}ed` } } });
    }

    res.json({
      success: true,
      quotation: await populateQuotation(Quotation.findById(updated._id)),
    });
  } catch (error) {
    next(error);
  }
};

exports.confirmQuotationAgreement = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Quotation not found' });
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) return res.status(404).json({ success: false, message: 'Quotation not found' });
    const actorId = req.user._id.toString();
    if (![quotation.buyer.toString(), quotation.farmer.toString()].includes(actorId)) return res.status(403).json({ success: false, message: 'Not authorized' });
    if (quotation.status !== 'accepted') return res.status(409).json({ success: false, message: 'Only an accepted offer can be confirmed' });
    const version = quotation.agreementVersion || 1;
    const alreadyConfirmed = quotation.confirmations.some((entry) => entry.actor.toString() === actorId && entry.version === version);
    if (alreadyConfirmed) return res.status(409).json({ success: false, message: 'You already confirmed this agreement version' });
    const updated = await Quotation.findOneAndUpdate(
      { _id: quotation._id, status: 'accepted', agreementVersion: version, confirmations: { $not: { $elemMatch: { actor: req.user._id, version } } } },
      { $push: { confirmations: { actor: req.user._id, version } } },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(409).json({ success: false, message: 'Agreement changed; refresh and try again' });
    const confirmedActors = new Set(updated.confirmations.filter((entry) => entry.version === version).map((entry) => entry.actor.toString()));
    await createNotification({ recipient: actorId === updated.buyer.toString() ? updated.farmer : updated.buyer, actor: req.user._id, type: 'offer', title: 'Agreement confirmation received', body: `One party confirmed agreement version ${version}.`, link: `/negotiations/${updated._id}` });
    res.json({ success: true, readyToConvert: confirmedActors.has(updated.buyer.toString()) && confirmedActors.has(updated.farmer.toString()), quotation: await populateQuotation(Quotation.findById(updated._id)) });
  } catch (error) { next(error); }
};

exports.convertQuotationToOrder = async (req, res, next) => {
  let productReservation;
  let requirementReservation;
  let createdOrder;

  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }
    let quotation = await Quotation.findById(req.params.id);
    if (!quotation) return res.status(404).json({ success: false, message: 'Quotation not found' });
    if (quotation.buyer.toString() !== req.user._id.toString() || req.user.role !== 'buyer') {
      return res.status(403).json({ success: false, message: 'Only the buyer can convert this accepted quotation' });
    }

    const existingOrder = await Order.findOne({ quotation: quotation._id });
    if (existingOrder) {
      if (quotation.status === 'accepted') {
        await Quotation.findOneAndUpdate(
          { _id: quotation._id, status: 'accepted' },
          {
            $set: { status: 'converted', order: existingOrder._id },
            $push: {
              history: {
                actor: req.user._id,
                action: 'converted',
                price: quotation.confirmedPrice,
                quantity: quotation.confirmedQuantity,
                message: 'Converted to an order',
              },
            },
          }
        );
      }
      return res.status(200).json({ success: true, order: existingOrder, replayed: true });
    }
    if (quotation.status !== 'accepted' || !quotation.confirmedPrice || !quotation.confirmedQuantity) {
      return res.status(409).json({ success: false, message: 'Only accepted quotations can be converted' });
    }

    const confirmations = quotation.confirmations || [];
    const confirmedActors = new Set(confirmations.filter((entry) => entry.version === (quotation.agreementVersion || 1)).map((entry) => entry.actor.toString()));
    if (!confirmedActors.has(quotation.buyer.toString()) || !confirmedActors.has(quotation.farmer.toString())) {
      return res.status(409).json({ success: false, message: 'Both buyer and farmer must confirm the agreement before order creation' });
    }

    let { deliveryAddress } = req.body;
    if (!deliveryAddress && quotation.purchaseRequest) {
      const sourceRequest = await PurchaseRequest.findById(quotation.purchaseRequest).select('deliveryAddress');
      deliveryAddress = sourceRequest?.deliveryAddress;
    }
    const addressFields = ['name', 'phone', 'street', 'city', 'state', 'pincode'];
    if (!deliveryAddress || addressFields.some((field) => typeof deliveryAddress[field] !== 'string' || !deliveryAddress[field].trim())) {
      return res.status(400).json({ success: false, message: 'A complete delivery address is required to create the order' });
    }
    const totalAmount = quotation.confirmedPrice * quotation.confirmedQuantity;
    if (!Number.isFinite(totalAmount) || totalAmount > Number.MAX_SAFE_INTEGER) {
      return res.status(400).json({ success: false, message: 'Agreed order total is outside the supported range' });
    }

    let item;
    let sourceRequirement;
    if (quotation.product) {
      const currentProduct = await Product.findById(quotation.product);
      if (!currentProduct || currentProduct.farmer.toString() !== quotation.farmer.toString()) {
        return res.status(409).json({ success: false, message: 'The quoted product is no longer available from this farmer' });
      }
      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: currentProduct._id,
          farmer: quotation.farmer,
          price: currentProduct.price,
          minimumOrderQuantity: currentProduct.minimumOrderQuantity,
          isAvailable: true,
          quantity: { $gte: quotation.confirmedQuantity },
        },
        { $inc: { quantity: -quotation.confirmedQuantity, soldCount: quotation.confirmedQuantity } },
        { new: true }
      );
      if (!updatedProduct) {
        return res.status(409).json({ success: false, message: 'Product stock changed; the offer cannot be converted' });
      }
      productReservation = { productId: currentProduct._id, quantity: quotation.confirmedQuantity };
      item = {
        product: currentProduct._id,
        name: currentProduct.name,
        image: currentProduct.images[0] || '',
        price: quotation.confirmedPrice,
        quantity: quotation.confirmedQuantity,
        priceUnit: currentProduct.priceUnit,
        farmer: quotation.farmer,
      };
    } else {
      sourceRequirement = await Requirement.findById(quotation.requirement);
      if (!sourceRequirement || sourceRequirement.status !== 'open' || sourceRequirement.expiresAt <= new Date()) {
        return res.status(409).json({ success: false, message: 'This requirement is no longer open' });
      }
      const updatedRequirement = await Requirement.findOneAndUpdate(
        {
          _id: sourceRequirement._id,
          status: 'open',
          expiresAt: { $gt: new Date() },
          fulfilledQuantity: { $lte: sourceRequirement.quantity - quotation.confirmedQuantity },
        },
        { $inc: { fulfilledQuantity: quotation.confirmedQuantity } },
        { new: true }
      );
      if (!updatedRequirement) {
        return res.status(409).json({ success: false, message: 'Remaining requirement quantity changed; refresh and try again' });
      }
      requirementReservation = { requirementId: sourceRequirement._id, quantity: quotation.confirmedQuantity };
      if (updatedRequirement.fulfilledQuantity >= updatedRequirement.quantity) {
        await Requirement.updateOne(
          { _id: updatedRequirement._id, status: 'open' },
          { $set: { status: 'fulfilled' } }
        );
      }
      item = {
        name: sourceRequirement.variety
          ? `${sourceRequirement.cropName} (${sourceRequirement.variety})`
          : sourceRequirement.cropName,
        image: '',
        price: quotation.confirmedPrice,
        quantity: quotation.confirmedQuantity,
        priceUnit: sourceRequirement.unit,
        farmer: quotation.farmer,
      };
    }

    const order = await Order.create({
      buyer: quotation.buyer,
      farmer: quotation.farmer,
      quotation: quotation._id,
      ...(sourceRequirement ? { requirement: sourceRequirement._id } : {}),
      ...(quotation.purchaseRequest ? { purchaseRequest: quotation.purchaseRequest } : {}),
      items: [item],
      totalAmount,
      finalAmount: totalAmount,
      deliveryAddress,
      paymentMethod: 'COD',
      inventoryStatus: 'Reserved',
      inventoryReservedAt: new Date(),
      transportationStatus: 'Pending',
      notes: sourceRequirement ? `Buyer requirement: ${sourceRequirement.cropName}` : 'Product price negotiated directly',
    });
    createdOrder = order;

    await Quotation.findOneAndUpdate(
      { _id: quotation._id, status: 'accepted' },
      {
        $set: { status: 'converted', order: order._id },
        $push: {
          history: {
            actor: req.user._id,
            action: 'converted',
            price: quotation.confirmedPrice,
            quantity: quotation.confirmedQuantity,
            message: 'Converted to an order',
          },
        },
      }
    );
    if (quotation.purchaseRequest) {
      await PurchaseRequest.updateOne(
        { _id: quotation.purchaseRequest, status: { $nin: ['Rejected', 'Withdrawn', 'Expired'] } },
        { $set: { status: 'Converted to Order' }, $push: { history: { status: 'Converted to Order', actor: req.user._id, note: 'Mutually confirmed agreement converted to order' } } }
      );
    }
    res.status(201).json({ success: true, order });
  } catch (error) {
    const cleanupErrors = [];
    if (!createdOrder && productReservation) {
      try {
        const result = await Product.updateOne(
          { _id: productReservation.productId },
          { $inc: { quantity: productReservation.quantity, soldCount: -productReservation.quantity } }
        );
        if (result.matchedCount !== 1) cleanupErrors.push(new Error('Could not restore product inventory after failed order creation'));
      } catch (cleanupError) {
        cleanupErrors.push(cleanupError);
      }
    }
    if (!createdOrder && requirementReservation) {
      try {
        const requirement = await Requirement.findByIdAndUpdate(
          requirementReservation.requirementId,
          { $inc: { fulfilledQuantity: -requirementReservation.quantity } },
          { new: true }
        );
        if (!requirement) {
          cleanupErrors.push(new Error('Could not restore requirement quantity after failed order creation'));
        } else if (requirement.status === 'fulfilled' && requirement.fulfilledQuantity < requirement.quantity) {
          await Requirement.updateOne(
            { _id: requirement._id, status: 'fulfilled', fulfilledQuantity: requirement.fulfilledQuantity },
            { $set: { status: 'open' } }
          );
        }
      } catch (cleanupError) {
        cleanupErrors.push(cleanupError);
      }
    }
    if (cleanupErrors.length) {
      return next(new Error(`Order creation failed and reservation cleanup was incomplete: ${cleanupErrors[0].message}`));
    }
    if (error.code === 11000) {
      const quotation = await Quotation.findById(req.params.id);
      const order = await Order.findOne({ quotation: req.params.id });
      if (order) {
        await Quotation.findOneAndUpdate(
          { _id: quotation._id, status: 'accepted' },
          {
            $set: { status: 'converted', order: order._id },
            $push: {
              history: {
                actor: quotation.buyer,
                action: 'converted',
                price: quotation.confirmedPrice,
                quantity: quotation.confirmedQuantity,
                message: 'Converted to an order',
              },
            },
          }
        );
        return res.status(200).json({ success: true, order, replayed: true });
      }
    }
    next(error);
  }
};
