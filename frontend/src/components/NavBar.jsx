import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import ThemeSwitcher from "./ThemeSwitcher";
import "./NavBar.css";

const links = [
  { label: "Home", to: "/" },
  { label: "My Trips", to: "/trips" },
  { label: "Journal", to: "/journal" },
  { label: "MemoryGram", to: "/memorygram" },
  { label: "Wishlist", to: "/wishlist" },
  { label: "Timeline", to: "/timeline" },
];

function Navbar() {
  const location = useLocation();
  const isHome = location.pathname === "/";
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className={`navbar ${isHome && !menuOpen ? "" : "navbar--solid"}`}>
      <NavLink to="/" className="navbar__logo" aria-label="TripTales home">
        <span className="navbar__mark">🎀</span>
        <span>TripTales</span>
      </NavLink>

      <div className={`navbar__links ${menuOpen ? "navbar__links--open" : ""}`} onClick={() => setMenuOpen(false)} role="presentation">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === "/"}
            className={({ isActive }) => `navbar__link ${isActive ? "navbar__link--active" : ""}`}
          >
            {link.label}
          </NavLink>
        ))}
      </div>

      <div className="navbar__actions">
        <ThemeSwitcher />
        <Link className="navbar__search" to="/trips?focus=search" aria-label="Search trips">⌕</Link>
        <Link className="navbar__new" to="/create-trip">+ New Trip</Link>
        <button
          className="navbar__menu button-reset"
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? "✕" : "☰"}
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
