import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings as SettingsIcon,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";

function Layout({ children, searchValue, onSearchChange, searchPlaceholder = "Search invoices or clients…" }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState("");
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "User";
  const displayEmail = profile?.email || user?.email || "";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("") || "U";

  const navItems = [
    { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { path: "/invoices", label: "Invoices", icon: FileText },
    { path: "/clients", label: "Clients", icon: Users },
    { path: "/settings", label: "Settings", icon: SettingsIcon },
  ];

  const handleLogout = async () => {
    try {
      await signOut();
      toast.info("Signed out.");
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(err?.message || "Failed to sign out.");
    }
  };

  const handleTopSearchSubmit = (e) => {
    e.preventDefault();
    if (onSearchChange) return;
    const query = localSearch.trim();
    navigate(query ? `/invoices?q=${encodeURIComponent(query)}` : "/invoices");
  };

  const activeSearchValue =
    searchValue !== undefined ? searchValue : localSearch;

  const handleSearchInput = (e) => {
    if (onSearchChange) {
      onSearchChange(e.target.value);
    } else {
      setLocalSearch(e.target.value);
    }
  };

  return (
    <div className="app-layout">
      {menuOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`app-sidebar ${menuOpen ? "is-open" : ""}`}>
        <div className="sidebar-top">
          <div className="sidebar-brand">
            <div className="brand-mark">
              <FileText size={17} strokeWidth={2.2} />
            </div>
            <span>InvoiceEasy</span>
          </div>
          <button
            type="button"
            className="icon-btn mobile-only-btn"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-cta">
          <button
            type="button"
            className="btn btn-primary btn-full"
            onClick={() => {
              setMenuOpen(false);
              navigate("/invoices?mode=new");
            }}
          >
            <Plus size={16} />
            <span>New Invoice</span>
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "is-active" : ""}`
                }
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user-card">
            <div className="user-avatar">{initials}</div>
            <div className="user-meta">
              <span className="user-name">{displayName}</span>
              <span className="user-email">{displayEmail}</span>
            </div>
          </div>

          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-only-btn"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>

            <form className="topbar-search-form" onSubmit={handleTopSearchSubmit}>
              <Search size={15} className="topbar-search-icon" />
              <input
                type="search"
                className="topbar-search-input"
                placeholder={searchPlaceholder}
                value={activeSearchValue}
                onChange={handleSearchInput}
                aria-label={searchPlaceholder}
              />
            </form>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm hide-on-mobile"
              onClick={() => navigate("/invoices?mode=new")}
            >
              <Plus size={15} />
              <span>Create Invoice</span>
            </button>

            <NavLink to="/settings" className="topbar-profile-pill">
              <span className="user-avatar user-avatar-sm">{initials}</span>
              <span className="hide-on-mobile">{displayName}</span>
            </NavLink>
          </div>
        </header>

        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}

export default Layout;
