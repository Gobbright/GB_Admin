import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

function authHeaders() {
  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    user = {};
  }
  return {
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-name": user.name || "",
    "x-user-role": sessionStorage.getItem("gb_role") || user.role || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const unreadCount = notifications.reduce((count, item) => count + (item.read ? 0 : 1), 0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/notifications`, { headers: authHeaders(), signal: controller.signal })
      .then((response) => response.json())
      .then((data) => setNotifications(data.success ? data.notifications || [] : []))
      .catch((error) => {
        if (error.name !== "AbortError") setNotifications([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  async function markRead(notificationId) {
    const response = await fetch(`${API}/notifications/${notificationId}/read`, {
      method: "PATCH",
      headers: authHeaders(),
    });
    const data = await response.json();
    if (data.success) {
      setNotifications((current) => current.map((item) => (
        item._id === notificationId ? { ...item, read: true } : item
      )));
    }
  }

  async function markAllRead() {
    const response = await fetch(`${API}/notifications/read-all`, {
      method: "PATCH",
      headers: authHeaders(),
    });
    const data = await response.json();
    if (data.success) setNotifications((current) => current.map((item) => ({ ...item, read: true })));
  }

  async function removeNotification(notificationId) {
    const response = await fetch(`${API}/notifications/${notificationId}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    const data = await response.json();
    if (data.success) setNotifications((current) => current.filter((item) => item._id !== notificationId));
  }

  async function openNotification(notification) {
    if (!notification.read) await markRead(notification._id);
    if (notification.link) navigate(notification.link);
  }

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Updates</p>
          <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">Notifications</h1>
          <p className="mt-1 text-sm font-medium text-[#777]">{unreadCount} unread</p>
        </div>
        {unreadCount > 0 ? (
          <button type="button" onClick={markAllRead} className="min-h-11 rounded-xl bg-[#171717] px-4 text-sm font-black text-white">
            Mark all as read
          </button>
        ) : null}
      </header>

      {loading ? (
        <div className="flex min-h-56 items-center justify-center gap-2 rounded-2xl border border-[#e8e8e8] bg-white text-sm font-bold text-[#777]">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-red-100 border-t-[#e32028]" />
          Loading...
        </div>
      ) : notifications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#dddddd] bg-white px-5 py-16 text-center text-sm font-bold text-[#777]">
          No notifications yet.
        </div>
      ) : (
        <section className="space-y-3">
          {notifications.map((notification) => (
            <article key={notification._id} className={`rounded-2xl border p-4 shadow-sm sm:p-5 ${notification.read ? "border-[#e8e8e8] bg-white" : "border-red-100 bg-red-50/60"}`}>
              <div className="flex items-start gap-3">
                <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${notification.read ? "bg-[#cccccc]" : "bg-[#e32028]"}`} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-black text-[#171717] sm:text-base">{notification.title}</h2>
                  {notification.clientName ? <p className="mt-1 text-xs font-bold text-[#444]">{notification.clientName}</p> : null}
                  {notification.message ? <p className="mt-2 text-sm leading-6 text-[#666]">{notification.message}</p> : null}
                  <p className="mt-3 text-[0.68rem] font-semibold text-[#999]">{new Date(notification.createdAt).toLocaleString("en-IN")}</p>
                </div>
                <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                  {notification.link ? (
                    <button type="button" onClick={() => openNotification(notification)} className="rounded-lg bg-[#171717] px-2.5 py-2 text-xs font-black text-white shadow-sm">
                      Open
                    </button>
                  ) : null}
                  {!notification.read ? (
                    <button type="button" onClick={() => markRead(notification._id)} className="rounded-lg bg-white px-2.5 py-2 text-xs font-black text-[#e32028] shadow-sm">
                      Read
                    </button>
                  ) : null}
                  <button type="button" onClick={() => removeNotification(notification._id)} className="rounded-lg bg-white px-2.5 py-2 text-xs font-black text-[#666] shadow-sm" aria-label={`Delete ${notification.title}`}>
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
