import { createContext, useContext, useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState(() => {
    const stored = localStorage.getItem('farmc2b_cart');
    return stored ? JSON.parse(stored) : [];
  });
  
  const prevUserRef = useRef(user?._id);

  // Sync with localStorage
  useEffect(() => {
    localStorage.setItem('farmc2b_cart', JSON.stringify(cartItems));
  }, [cartItems]);

  // Clear cart on user change (login/logout/register)
  useEffect(() => {
    if (prevUserRef.current !== user?._id) {
       setCartItems([]);
       localStorage.removeItem('farmc2b_cart');
       prevUserRef.current = user?._id;
    }
  }, [user]);

  const addToCart = (product, quantity = 1) => {
    const requested = Number(quantity);
    const minimum = Number(product.minimumOrderQuantity) || 1;
    if (!product?._id || !product.isAvailable || !Number.isInteger(requested) || requested < minimum) {
      toast.error(`Minimum order is ${minimum} ${product?.priceUnit || 'units'}`);
      return;
    }
    setCartItems((prev) => {
      const existing = prev.find((item) => item._id === product._id);
      if (existing) {
        const nextQuantity = existing.cartQty + requested;
        if (Number.isFinite(product.quantity) && nextQuantity > product.quantity) {
          toast.error('Not enough stock available');
          return prev;
        }
        toast.success('Quantity updated in cart');
        return prev.map((item) =>
          item._id === product._id ? { ...item, cartQty: nextQuantity } : item
        );
      }
      if (Number.isFinite(product.quantity) && requested > product.quantity) {
        toast.error('Not enough stock available');
        return prev;
      }
      toast.success(`${product.name} added to cart`);
      return [...prev, { ...product, cartQty: requested }];
    });
  };

  const removeFromCart = (productId) => {
    setCartItems((prev) => prev.filter((item) => item._id !== productId));
    toast.success('Item removed from cart');
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCartItems((prev) =>
      prev.map((item) => (item._id === productId ? { ...item, cartQty: quantity } : item))
    );
  };

  const clearCart = () => {
    setCartItems([]);
    localStorage.removeItem('farmc2b_cart');
  };

  const cartTotal = cartItems.reduce((sum, item) => sum + item.price * item.cartQty, 0);
  const cartCount = cartItems.reduce((sum, item) => sum + item.cartQty, 0);

  return (
    <CartContext.Provider value={{ cartItems, addToCart, removeFromCart, updateQuantity, clearCart, cartTotal, cartCount }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
