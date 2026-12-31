import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, formatDate } from "../api";

function BellIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const wrapRef = useRef(null);

  async function load() {
    try {
      setItems(await api.notifications());
    } catch {
      // diamkan bila gagal memuat notifikasi
    }
  }

  useEffect(() => {
    load();

    const handler = () => load();
    window.addEventListener("smart-school:notifications", handler);

    return () =>
      window.removeEventListener("smart-school:notifications", handler);
  }, []);

  useEffect(() => {
    if (!open) return undefined;

    const onOutside = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", onOutside);

    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  const unread = items.filter((item) => !item.readAt).length;

  async function handleItem(item) {
    if (!item.readAt) {
      try {
        await api.markNotificationRead(item.id);
        setItems((current) =>
          current.map((entry) =>
            entry.id === item.id
              ? { ...entry, readAt: new Date().toISOString() }
              : entry,
          ),
        );
      } catch {
        // lanjutkan navigasi walau gagal menandai
      }
    }

    setOpen(false);

    if (item.link) navigate(item.link);
  }

  async function handleMarkAll() {
    try {
      await api.markAllNotificationsRead();
      setItems((current) =>
        current.map((entry) => ({
          ...entry,
          readAt: entry.readAt || new Date().toISOString(),
        })),
      );
    } catch {
      // abaikan
    }
  }

  return (
    <div className="notif-wrap" ref={wrapRef}>
      <button
        type="button"
        className="btn ghost icon-btn notif-btn"
        onClick={() => {
          setOpen((previous) => !previous);
          if (!open) load();
        }}
        aria-label={`Notifikasi${unread ? `, ${unread} belum dibaca` : ""}`}
        title="Notifikasi"
        aria-expanded={open}
      >
        <BellIcon />
        {unread > 0 && (
          <span className="notif-badge">{unread > 9 ? "9+" : unread}</span>
        )}
      </button>

      {open && (
        <div className="notif-dropdown">
          <div className="notif-head">
            <strong>Notifikasi</strong>
            {unread > 0 && (
              <button
                type="button"
                className="link-btn"
                onClick={handleMarkAll}
              >
                Tandai semua dibaca
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <p className="muted notif-empty">Belum ada notifikasi.</p>
          ) : (
            <div className="notif-list">
              {items.slice(0, 30).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`notif-item${item.readAt ? "" : " unread"}`}
                  onClick={() => handleItem(item)}
                >
                  <strong>{item.title}</strong>
                  <span>{item.message}</span>
                  <small>{formatDate(item.createdAt)}</small>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
