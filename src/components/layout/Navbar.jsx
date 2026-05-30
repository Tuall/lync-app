import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../../firebase/config";
import NotificationBell from "../notifications/NotificationBell";
import Avatar from "../common/Avatar";

/* ── SVG Icons ─────────────────────────────────────── */
const IconHome = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);
const IconBriefcase = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
  </svg>
);
const IconUsers = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);
const IconMessage = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);
const IconMenu = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="3" y1="6" x2="21" y2="6" />
    <line x1="3" y1="12" x2="21" y2="12" />
    <line x1="3" y1="18" x2="21" y2="18" />
  </svg>
);
const IconX = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);
const IconBarChart = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
  </svg>
);
const IconSettings = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);
const IconUser = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);
const IconLogOut = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </svg>
);

/* ── hook: unread message count ─────────────────────── */
function useUnreadMessages(userId) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!userId) return;
    const q = query(
      collection(db, "conversations"),
      where("participants", "array-contains", userId),
    );
    const unsub = onSnapshot(q, (snap) => {
      let total = 0;
      snap.docs.forEach((d) => {
        total += d.data()[`unread_${userId}`] || 0;
      });
      setCount(total);
    });
    return unsub;
  }, [userId]);
  return count;
}

/* ── hook: pending connection requests ──────────────── */
function usePendingRequests(userId) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!userId) return;
    const q = query(
      collection(db, "connectionRequests"),
      where("receiverId", "==", userId),
      where("status", "==", "pending"),
    );
    const unsub = onSnapshot(q, (snap) => setCount(snap.size));
    return unsub;
  }, [userId]);
  return count;
}

export default function Navbar() {
  const { currentUser, userProfile, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const menuRef = useRef(null);

  const unreadMessages = useUnreadMessages(currentUser?.uid);
  const pendingRequests = usePendingRequests(currentUser?.uid);

  const NAV_LINKS = [
    { path: "/feed", label: "Feed", Icon: IconHome, badge: 0 },
    { path: "/jobs", label: "Jobs", Icon: IconBriefcase, badge: 0 },
    {
      path: "/people",
      label: "People",
      Icon: IconUsers,
      badge: pendingRequests,
    },
    {
      path: "/messages",
      label: "Messages",
      Icon: IconMessage,
      badge: unreadMessages,
    },
  ];

  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target))
        setMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  const closeDrawer = () => setDrawerOpen(false);

  const handleSearch = (e) => {
    if (e.key === "Enter" && search.trim()) {
      navigate(`/search?q=${encodeURIComponent(search)}`);
      closeDrawer();
    }
  };

  return (
    <>
      <nav className="navbar">
        <div className="navbar__inner">
          <Link to="/feed" className="navbar__logo">
            LYNC
          </Link>

          <div className="navbar__search">
            <input
              className="input"
              placeholder="Search people, jobs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleSearch}
            />
          </div>

          <nav className="navbar__links">
            {NAV_LINKS.map(({ path, label, Icon, badge }) => (
              <Link key={path} to={path} className="navbar__link">
                <button
                  className={`navbar__link-btn${location.pathname === path ? " active" : ""}`}
                  title={label}
                >
                  <span className="navbar__link-icon">
                    <Icon />
                    {badge > 0 && (
                      <span className="navbar__icon-badge">
                        {badge > 9 ? "9+" : badge}
                      </span>
                    )}
                  </span>
                  <span className="navbar__link-label">{label}</span>
                </button>
              </Link>
            ))}
          </nav>

          <div className="navbar__right">
            <NotificationBell />
            <div style={{ position: "relative" }} ref={menuRef}>
              <button
                className="navbar__avatar-btn"
                onClick={() => setMenuOpen((v) => !v)}
              >
                {userProfile?.profilePicture ? (
                  <img
                    src={userProfile.profilePicture}
                    alt=""
                    className="navbar__avatar-img"
                  />
                ) : (
                  <div className="avatar avatar-sm avatar-no-border">
                    {userProfile?.displayName?.[0]?.toUpperCase() || "U"}
                  </div>
                )}
              </button>
              {menuOpen && (
                <div className="navbar__dropdown">
                  <div className="navbar__dropdown-head">
                    <div className="navbar__dropdown-name">
                      {userProfile?.displayName}
                    </div>
                    <div className="navbar__dropdown-headline">
                      {userProfile?.headline || "No headline"}
                    </div>
                  </div>
                  <Link
                    to={`/profile/${currentUser?.uid}`}
                    className="navbar__dropdown-item"
                    onClick={() => setMenuOpen(false)}
                  >
                    <IconUser /> My Profile
                  </Link>
                  <Link
                    to="/analytics"
                    className="navbar__dropdown-item"
                    onClick={() => setMenuOpen(false)}
                  >
                    <IconBarChart /> Analytics
                  </Link>
                  <Link
                    to="/settings"
                    className="navbar__dropdown-item"
                    onClick={() => setMenuOpen(false)}
                  >
                    <IconSettings /> Settings
                  </Link>
                  <div className="navbar__dropdown-divider">
                    <div className="navbar__dropdown-signout" onClick={logout}>
                      <IconLogOut /> Sign out
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              className="navbar__hamburger"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
            >
              <IconMenu />
            </button>
          </div>
        </div>
      </nav>

      {/* Overlay */}
      <div
        className={`nav-drawer-overlay${drawerOpen ? " open" : ""}`}
        onClick={closeDrawer}
      />

      {/* Drawer */}
      <div className={`nav-drawer${drawerOpen ? " open" : ""}`}>
        <div className="nav-drawer__head">
          <Link to="/feed" className="nav-drawer__logo" onClick={closeDrawer}>
            LYNC
          </Link>
          <button className="nav-drawer__close" onClick={closeDrawer}>
            <IconX />
          </button>
        </div>

        {userProfile && (
          <div className="nav-drawer__user">
            <Avatar user={userProfile} size="sm" />
            <div>
              <div className="nav-drawer__user-name">
                {userProfile.displayName}
              </div>
              {userProfile.headline && (
                <div className="nav-drawer__user-headline">
                  {userProfile.headline}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="nav-drawer__search">
          <input
            className="input"
            placeholder="Search people, jobs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={handleSearch}
          />
        </div>

        <nav className="nav-drawer__links">
          {NAV_LINKS.map(({ path, label, Icon, badge }) => (
            <Link
              key={path}
              to={path}
              className={`nav-drawer__link${location.pathname === path ? " active" : ""}`}
              onClick={closeDrawer}
            >
              <span className="nav-drawer__link-icon">
                <Icon />
              </span>
              {label}
              {badge > 0 && (
                <span className="nav-drawer__badge">
                  {badge > 9 ? "9+" : badge}
                </span>
              )}
            </Link>
          ))}

          <div className="drawer-divider" />

          <Link
            to={`/profile/${currentUser?.uid}`}
            className="nav-drawer__link"
            onClick={closeDrawer}
          >
            <span className="nav-drawer__link-icon">
              <IconUser />
            </span>
            My Profile
          </Link>
          <Link
            to="/analytics"
            className="nav-drawer__link"
            onClick={closeDrawer}
          >
            <span className="nav-drawer__link-icon">
              <IconBarChart />
            </span>
            Analytics
          </Link>
          <Link
            to="/settings"
            className="nav-drawer__link"
            onClick={closeDrawer}
          >
            <span className="nav-drawer__link-icon">
              <IconSettings />
            </span>
            Settings
          </Link>
        </nav>

        <div className="nav-drawer__footer">
          <button
            className="nav-drawer__signout"
            onClick={() => {
              logout();
              closeDrawer();
            }}
          >
            <IconLogOut /> Sign out
          </button>
        </div>
      </div>
    </>
  );
}
