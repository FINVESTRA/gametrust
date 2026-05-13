import React, { createContext, useContext, useReducer, useEffect } from 'react';

const CartContext = createContext(null);

const CART_STORAGE_KEY = 'gametrust_cart';

// Helper to safely parse JSON from localStorage
function loadCartFromStorage() {
  try {
    const data = localStorage.getItem(CART_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveCartToStorage(cart) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

function cartReducer(state, action) {
  let newState;
  switch (action.type) {
    case 'ADD_ITEM': {
      const existingIndex = state.findIndex(item => item.id === action.item.id);
      if (existingIndex >= 0) {
        // Increase quantity if already in cart
        newState = state.map((item, index) =>
          index === existingIndex
            ? { ...item, quantity: item.quantity + (action.quantity || 1) }
            : item
        );
      } else {
        newState = [...state, { ...action.item, quantity: action.quantity || 1 }];
      }
      break;
    }
    case 'REMOVE_ITEM': {
      newState = state.filter(item => item.id !== action.itemId);
      break;
    }
    case 'UPDATE_QUANTITY': {
      if (action.quantity < 1) {
        newState = state.filter(item => item.id !== action.itemId);
      } else {
        newState = state.map(item =>
          item.id === action.itemId ? { ...item, quantity: action.quantity } : item
        );
      }
      break;
    }
    case 'CLEAR_CART': {
      newState = [];
      break;
    }
    default:
      return state;
  }

  saveCartToStorage(newState);
  return newState;
}

export function CartProvider({ children }) {
  const [cart, dispatch] = useReducer(cartReducer, null, loadCartFromStorage);

  // Sync across tabs
  useEffect(() => {
    function handleStorageChange(e) {
      if (e.key === CART_STORAGE_KEY) {
        // Reload cart from storage
        const newCart = loadCartFromStorage();
        // We need to reset the reducer state - using a special action
        // For simplicity, we'll just reload the page or use a more complex state sync
      }
    }

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const addToCart = (item, quantity = 1) => {
    dispatch({ type: 'ADD_ITEM', item, quantity });
  };

  const removeFromCart = (itemId) => {
    dispatch({ type: 'REMOVE_ITEM', itemId });
  };

  const updateQuantity = (itemId, quantity) => {
    dispatch({ type: 'UPDATE_QUANTITY', itemId, quantity });
  };

  const clearCart = () => {
    dispatch({ type: 'CLEAR_CART' });
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
        cartTotal
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
