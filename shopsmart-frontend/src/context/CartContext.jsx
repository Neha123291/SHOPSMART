import React, { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext();

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
};

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);

  // Load cart from localStorage on mount
  useEffect(() => {
    const storedCart = localStorage.getItem('cart');
    if (storedCart) {
      setCart(JSON.parse(storedCart));
    }
  }, []);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  const addToCart = (product, quantity = 1) => {
    // Normalize product ID - use productId if available, fallback to id
    const productId = product.productId || product.id;
    const existingItem = cart.find(item => {
      const itemId = item.productId || item.id;
      return itemId === productId;
    });
    
    if (existingItem) {
      setCart(cart.map(item => {
        const itemId = item.productId || item.id;
        return itemId === productId
          ? { ...item, quantity: item.quantity + quantity }
          : item;
      }));
    } else {
      // Ensure product has both id and productId for cart operations
      const normalizedProduct = {
        ...product,
        id: productId,
        productId: productId
      };
      setCart([...cart, { ...normalizedProduct, quantity }]);
    }
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => {
      const itemId = item.productId || item.id;
      return itemId !== productId;
    }));
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity < 1) return;
    
    setCart(cart.map(item => {
      const itemId = item.productId || item.id;
      return itemId === productId ? { ...item, quantity } : item;
    }));
  };

  const clearCart = () => {
    setCart([]);
  };

  const getTotal = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const getItemCount = () => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  };

  const value = {
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getTotal,
    getItemCount
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};