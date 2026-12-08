import React, { createContext, useState, useMemo, useContext, useEffect } from "react";
import { isPreview } from "../utils/previewMode";

const CartContext = createContext({});
const CART_KEY = isPreview ? "sorprendente-review-cart-v1" : "sorprendente-cart-v2";
export function newCartItemId() {
  return typeof window !== "undefined" && window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
}
export default function CartContextProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(CART_KEY) || "[]");
      if (Array.isArray(saved)) setCart(saved.filter(item => item && typeof item.name === "string" && Number.isFinite(item.price) && item.price > 0).map(item => ({ ...item, cartItemId: item.cartItemId || newCartItemId() })));
    } catch { /* Invalid saved data starts with an empty cart. */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { window.sessionStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* Storage is optional. */ }
  }, [cart, ready]);
  const value = useMemo(() => ({ cart, setCart, ready }), [cart, ready]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
export const useCartContext = () => useContext(CartContext);
