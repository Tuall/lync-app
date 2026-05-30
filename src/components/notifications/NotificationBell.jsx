import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../../contexts/AuthContext";
import {
  getUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getUserProfile,
} from "../../firebase/services";
import { formatDistanceToNow } from "date-fns";

const TYPE_ICON = {
  like: "♥",
  comment: "◻",
  connection_request: "◎",
  connection_accepted: "✓",
  message: "✉",
  job_application: "◈",
};

const IconBell = () => (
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
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

export default function NotificationBell() {
  const { currentUser } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);
  const [authors, setAuthors] = useState({});
  const ref = useRef(null);

  const unread = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!currentUser) return;
    const unsub = getUserNotifications(currentUser.uid, async (snap) => {
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setNotifications(data);
      const ids = [...new Set(data.map((n) => n.fromUserId).filter(Boolean))];
      const profiles = await Promise.all(ids.map((id) => getUserProfile(id)));
      const map = {};
      ids.forEach((id, i) => {
        map[id] = profiles[i];
      });
      setAuthors(map);
    });
    return unsub;
  }, [currentUser]);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="notif-wrap" ref={ref}>
      <button
        className="notif-btn"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifications"
      >
        <IconBell />
        {unread > 0 && (
          <span className="notif-badge">{unread > 9 ? "9+" : unread}</span>
        )}
      </button>

      {open && (
        <div className="notif-dropdown">
          <div className="notif-dropdown__head">
            <span className="notif-dropdown__title">Notifications</span>
            {unread > 0 && (
              <button
                className="notif-dropdown__mark-all"
                onClick={() => markAllNotificationsRead(currentUser.uid)}
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="notif-dropdown__list">
            {notifications.length === 0 ? (
              <div className="notif-dropdown__empty">No notifications yet</div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`notif-item${n.read ? "" : " unread"}`}
                  onClick={() => markNotificationRead(n.id)}
                >
                  <div className="notif-item__icon">
                    {TYPE_ICON[n.type] || "○"}
                  </div>
                  <div className="notif-item__body">
                    <p className="notif-item__text">
                      <strong>
                        {authors[n.fromUserId]?.displayName || "Someone"}
                      </strong>{" "}
                      {n.message}
                    </p>
                    <p className="notif-item__time">
                      {n.createdAt?.toDate
                        ? formatDistanceToNow(n.createdAt.toDate(), {
                            addSuffix: true,
                          })
                        : "Just now"}
                    </p>
                  </div>
                  {!n.read && <div className="notif-item__dot" />}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
