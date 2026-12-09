import { useEffect, useState } from "react";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../services/notificationService";

function NotificationsView({ onUnreadChange }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getNotifications();
      setNotifications(data.notifications || []);
      onUnreadChange?.(data.unreadCount || 0);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) => {
        const next = prev.map((n) => (n._id === id ? { ...n, isRead: true } : n));
        onUnreadChange?.(next.filter((n) => !n.isRead).length);
        return next;
      });
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      onUnreadChange?.(0);
    } catch {
      // ignore
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#222222]">Notifications</h2>
          <p className="text-sm text-gray-500 mt-1">
            Stay updated on task assignments, updates, and workspace alerts.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="px-4 py-2 rounded-xl bg-[#FAF3E1] text-sm font-semibold text-[#222222] hover:bg-[#F5E7C6]"
          >
            Mark All as Read
          </button>
          <button
            type="button"
            onClick={loadNotifications}
            className="px-4 py-2 rounded-xl border border-[#F5E7C6] text-sm font-semibold hover:bg-[#FAF3E1]"
          >
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-500 py-8 text-center">Loading notifications...</p>
      ) : notifications.length === 0 ? (
        <p className="text-sm text-gray-500 py-8 text-center">
          You have no notifications yet.
        </p>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`p-4 rounded-xl border flex items-start justify-between gap-4 ${
                n.isRead
                  ? "bg-white border-gray-200"
                  : "bg-[#FAF3E1]/60 border-[#FA8112]/40"
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  {!n.isRead && (
                    <span className="w-2 h-2 rounded-full bg-[#FA8112]" />
                  )}
                  <h3 className="font-bold text-sm text-[#222222]">{n.title}</h3>
                </div>
                <p className="text-sm text-gray-600 mt-1">{n.message}</p>
                <p className="text-xs text-gray-400 mt-2">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => handleMarkRead(n._id)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#F5E7C6] text-xs font-semibold hover:bg-[#F5E7C6] shrink-0"
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default NotificationsView;
