import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import { useCartContext } from "../../context/CartContext";
import "./Navbar.scss";

const links = [
  ["/", "Inicio"],
  ["/tours/xilitla", "Tours Xilitla"],
  ["/tours/ciudad-valles", "Tours Cd. Valles"],
  ["/paquetes", "Paquetes con hotel"],
  ["/tours4x4", "Xilitla 4x4"],
  ["/guias", "Guías"],
  ["/contacto", "Contacto"],
];
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { cart } = useCartContext();
  const { pathname } = useLocation();
  const menuButton = useRef(null), navigation = useRef(null);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    const dismiss = event => { if (event.key === "Escape") { setOpen(false); menuButton.current?.focus(); } };
    const outside = event => { if (!navigation.current?.contains(event.target)) setOpen(false); };
    document.addEventListener("keydown", dismiss);
    document.addEventListener("pointerdown", outside);
    return () => { document.removeEventListener("keydown", dismiss); document.removeEventListener("pointerdown", outside); };
  }, []);
  return (
    <header className="site-header" ref={navigation}>
      <nav className="navbar content-width" aria-label="Navegación principal">
        <Link to="/" className="brand" aria-label="Sorprendente Tour, inicio"><img src="/assets/logo.png" alt="Sorprendente Tour" width="180" height="72" /></Link>
        <div className="nav-actions">
          <Link to="/checkout" className="nav-icon" aria-label={"Carrito, " + cart.length + (cart.length === 1 ? " recorrido" : " recorridos")}><ShoppingCartIcon />{cart.length > 0 && <span className="cart-count" key={cart.length}>{cart.length}</span>}</Link>
          <button ref={menuButton} type="button" className="menu-toggle" aria-label={open ? "Cerrar menú" : "Abrir menú"} aria-expanded={open} aria-controls="main-menu" onClick={() => setOpen(!open)}><span aria-hidden="true">{open ? "✕" : "☰"}</span></button>
        </div>
        <div id="main-menu" className={"main-menu" + (open ? " is-open" : "")}>{links.map(([to, label]) => <NavLink key={to} to={to} end={to === "/"} onClick={() => setOpen(false)}>{label}</NavLink>)}</div>
      </nav>
    </header>
  );
}
