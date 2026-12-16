import { createContext, useContext, useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState(() => {
    const stored = localStorage.getItem('agridirect_cart');
    return stored ? JSON.parse(stored) : [];
  });
  
  const prevUserRef = useRef(user?._id);

  // Sync with localStorage
  useEffect(() => {
    localStorage.setItem('agridirect_cart', JSON.stringify(cartItems));
  }, [cartItems]);

  // Clear cart on user change (login/logout/register)
  useEffect(() => {
    if (prevUserRef.current !== user?._id) {
       setCartItems([]);
       localStorage.removeItem('agridirect_cart');
       prevUserRef.current = user?._id;
    }
  }, [user]);

  const addToCart = (product, quantity = 1) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item._id === product._id);
      if (existing) {
        toast.success('Quantity updated in cart');
        return prev.map((item) =>
          item._id === product._id ? { ...item, cartQty: item.cartQty + quantity } : item
        );
      }
      toast.success(`${product.name} added to7 cart`);
      return [...prev, { ...product, cartQty: quantity }];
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
    localStorage.removeItem('agridirect_cart');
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
