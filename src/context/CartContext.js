// context/CartContext.jsx
import { createContext, useContext, useState, useEffect, useRef } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { API_URL } from "../config/api";

const CartContext = createContext();

function getOrCreateCartSessionId() {
  try {
    let sid = localStorage.getItem("dineviq_cart_session_id");
    if (!sid) {
      sid = `cs_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      localStorage.setItem("dineviq_cart_session_id", sid);
    }
    return sid;
  } catch {
    return `cs_${Date.now()}`;
  }
}

export function CartProvider({ children }) {
  const [cartSessionId] = useState(getOrCreateCartSessionId);
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem("cartItems");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const lastValidItemsRef = useRef(items);

  useEffect(() => {
    try {
      localStorage.setItem("cartItems", JSON.stringify(items));
    } catch (e) {
      console.error("Cart localStorage error:", e);
    }

    // Sync QR Cart Soft-Lock reservation with backend (10-min TTL)
    let tenantId = null;
    let tableNumber = "";
    try {
      tenantId = localStorage.getItem("tenantId");
      tableNumber = localStorage.getItem("tableNumber") || "";
    } catch {}

    if (!tenantId || tenantId === "demo-tenant") {
      lastValidItemsRef.current = items;
      return;
    }

    const timer = setTimeout(async () => {
      try {
        if (!items || items.length === 0) {
          await axios.delete(`${API_URL}/inventory/cart-hold`, {
            params: { tenantId, sessionId: cartSessionId }
          });
          lastValidItemsRef.current = [];
        } else {
          await axios.post(`${API_URL}/inventory/cart-hold`, {
            tenantId,
            sessionId: cartSessionId,
            tableNumber,
            items: items.map(i => ({
              menuItemId: i.itemId || (typeof i.id === "string" ? i.id.split("_")[0] : i.id),
              variantName: i.variant?.name || "Default",
              quantity: i.quantity || 1,
              addons: i.addons || []
            }))
          });
          lastValidItemsRef.current = items;
        }
      } catch (err) {
        if (err?.response?.status === 409) {
          toast.error(err.response.data?.message || "Maximum available stock reached in cart.");
          setItems(lastValidItemsRef.current || []);
        }
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [items, cartSessionId]);

  const addItem = (item) => {
    const addQty = item.quantity && item.quantity > 0 ? item.quantity : 1;
    setItems((prevItems) => {
      const existingItem = prevItems.find((i) => i.id === item.id);
      if (existingItem) {
        return prevItems.map((i) =>
          i.id === item.id ? { ...i, quantity: i.quantity + addQty, notes: item.notes || i.notes } : i
        );
      }
      return [...prevItems, { ...item, quantity: addQty }];
    });
  };

  const removeItem = (id) => {
    setItems((prevItems) => prevItems.filter((item) => item.id !== id));
  };

  const updateItemQuantity = (id, quantity) => {
    if (quantity <= 0) {
      removeItem(id);
      return;
    }
    setItems((prevItems) =>
      prevItems.map((item) =>
        item.id === id ? { ...item, quantity } : item
      )
    );
  };

  const updateItemNote = (id, noteText) => {
    setItems((prevItems) =>
      prevItems.map((item) =>
        item.id === id ? { ...item, specialNotes: noteText, notes: noteText } : item
      )
    );
  };

  const getCartTotal = () => {
    return items.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  return (
    <CartContext.Provider
      value={{
        items,
        setItems,
        addItem,
        removeItem,
        updateItemQuantity,
        updateItemNote,
        getCartTotal,
        cartSessionId
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCartContext = () => useContext(CartContext);
