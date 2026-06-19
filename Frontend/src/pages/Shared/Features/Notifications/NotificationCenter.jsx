import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

function getUser() {
  try {
    return JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    return {};
  }
}

function authHeaders() {
  const user = getUser();
  return {
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-name": user.name || "",
    "x-user-role": sessionStorage.getItem("gb_role") || user.role || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

export default function NotificationCenter() {
  const navigate = useNavigate();
  const activeRole = sessionStorage.getItem("gb_role") || getUser().role || "";
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(true);
  const pollIntervalRef = useRef(null);
  const unreadCount = notifications.filter((notification) => !notification.read).length;

  async function fetchNotifications() {
    try {
      const response = await fetch(`${API}/notifications`, { headers: authHeaders() });
      const data = await response.json();
      if (data.success) setNotifications(data.notifications || []);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    } finally {
      setLoading(false);
    }
  }

  async function markAsRead(notificationId) {
    try {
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
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  }

  async function markAllAsRead() {
    try {
      const response = await fetch(`${API}/notifications/read-all`, {
        method: "PATCH",
        headers: authHeaders(),
      });
      const data = await response.json();
      if (data.success) setNotifications((current) => current.map((item) => ({ ...item, read: true })));
    } catch (error) {
      console.error("Failed to mark notifications as read:", error);
    }
  }

  async function deleteNotification(notificationId) {
    try {
      const response = await fetch(`${API}/notifications/${notificationId}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await response.json();
      if (data.success) setNotifications((current) => current.filter((item) => item._id !== notificationId));
    } catch (error) {
      console.error("Failed to delete notification:", error);
    }
  }

  useEffect(() => {
    fetchNotifications();
    pollIntervalRef.current = setInterval(fetchNotifications, 30000);
    return () => clearInterval(pollIntervalRef.current);
  }, []);

  function openNotification(notification) {
    if (!notification.read) markAsRead(notification._id);
    if (notification.link) {
      setShowDropdown(false);
      navigate(notification.link);
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setShowDropdown((current) => !current)}
        className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-[#ececec] bg-[#f8f8f8] text-[#555] transition hover:border-red-200 hover:bg-red-50 hover:text-[#e32028] sm:h-11 sm:w-11 sm:rounded-xl"
        aria-label="Notifications"
        aria-expanded={showDropdown}
      >
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 00-4-5.7V5a2 2 0 10-4 0v.3A6 6 0 006 11v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-[#e32028] px-1 text-[0.6rem] font-black text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {showDropdown ? (
        <>
          <button type="button" aria-label="Close notifications" onClick={() => setShowDropdown(false)} className="fixed inset-0 z-[9998] bg-black/20 sm:bg-transparent" />
          <section className="fixed inset-x-2 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[9999] max-h-[72dvh] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl sm:inset-x-auto sm:bottom-auto sm:right-4 sm:top-20 sm:w-96">
            <header className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
              <div>
                <h3 className="font-black text-gray-900">Notifications</h3>
                <p className="text-[0.68rem] font-semibold text-gray-500">{unreadCount} unread</p>
              </div>
              {unreadCount > 0 ? (
                <button type="button" onClick={markAllAsRead} className="text-xs font-bold text-[#e32028]">Mark all read</button>
              ) : null}
            </header>

            <div className="max-h-[55dvh] overflow-y-auto sm:max-h-96">
              {loading ? (
                <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm font-bold text-gray-500">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-red-100 border-t-[#e32028]" />
                  Loading notifications...
                </div>
              ) : notifications.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-gray-500">No notifications yet</div>
              ) : notifications.map((notification) => (
                <article
                  key={notification._id}
                  onClick={() => openNotification(notification)}
                  className={`cursor-pointer border-b border-gray-100 px-4 py-3 transition hover:bg-gray-50 ${notification.read ? "bg-white" : "bg-red-50/60"}`}
                >
                  <div className="flex items-start gap-3">
                    <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${notification.read ? "bg-gray-300" : "bg-[#e32028]"}`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-black text-gray-900">{notification.title}</p>
                      {notification.clientName ? <p className="mt-1 truncate text-xs font-bold text-gray-700">{notification.clientName}</p> : null}
                      {notification.message ? <p className="mt-1 text-xs leading-5 text-gray-600">{notification.message}</p> : null}
                      {notification.areaLocality ? <p className="mt-1 text-xs text-gray-500">Location: {notification.areaLocality}</p> : null}
                      <p className="mt-2 text-[0.65rem] text-gray-400">{new Date(notification.createdAt).toLocaleString("en-IN")}</p>
                    </div>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        deleteNotification(notification._id);
                      }}
                      className="rounded p-1 text-xs font-black text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                      aria-label="Delete notification"
                    >
                      X
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {["super_admin", "admin", "employee"].includes(activeRole) ? (
              <button
                type="button"
                onClick={() => {
                  setShowDropdown(false);
                  const basePath = activeRole === "super_admin"
                    ? "/super-admin/workspace"
                    : activeRole === "admin"
                    ? "/manager/workspace"
                    : "/employee/workspace";
                  navigate(`${basePath}/notifications`);
                }}
                className="min-h-11 w-full border-t border-gray-200 px-4 text-sm font-black text-[#e32028] transition hover:bg-red-50"
              >
                View all notifications
              </button>
            ) : null}
          </section>
        </>
      ) : null}
    </div>
  );
}
