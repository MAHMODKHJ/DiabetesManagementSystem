import React, { useState, useEffect, useCallback } from 'react';
import Layout from '../components/layout/Layout';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import LoadingSpinner from '../components/common/LoadingSpinner';
import reportService from '../services/reportService';
import { Notification } from '../types';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import {
  BellIcon,
  CheckIcon,
  TrashIcon,
  ExclamationCircleIcon,
  InformationCircleIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';

const severityConfig: Record<string, { icon: React.FC<any>; color: string; bg: string }> = {
  critical: { icon: ExclamationCircleIcon, color: 'text-red-600', bg: 'bg-red-100 dark:bg-red-900/20' },
  warning: { icon: ExclamationTriangleIcon, color: 'text-yellow-600', bg: 'bg-yellow-100 dark:bg-yellow-900/20' },
  info: { icon: InformationCircleIcon, color: 'text-blue-600', bg: 'bg-blue-100 dark:bg-blue-900/20' },
};

const Notifications: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filterUnread, setFilterUnread] = useState(false);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reportService.getNotifications({ page, unreadOnly: filterUnread });
      if (res.success) {
        setNotifications(res.data || []);
        setUnreadCount(res.unreadCount || 0);
        setTotalPages(res.pagination?.pages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page, filterUnread]);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  const handleMarkRead = async (id: string) => {
    try {
      await reportService.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => n._id === id ? { ...n, isRead: true } : n));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      toast.error('Failed to mark as read');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await reportService.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to mark all as read');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      // Optimistic update
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      await reportService.deleteNotification(id);
    } catch {
      toast.error('Failed to delete notification');
      fetchNotifications();
    }
  };

  return (
    <Layout pageTitle="Notifications">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Notifications
            {unreadCount > 0 && (
              <span className="ml-2 px-2 py-0.5 text-xs font-bold bg-primary-600 text-white rounded-full">
                {unreadCount}
              </span>
            )}
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Your health alerts and system messages
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => { setFilterUnread((v) => !v); setPage(1); }}
            className={`px-3 py-1.5 text-sm rounded-xl font-medium transition-colors ${
              filterUnread
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
            }`}
          >
            {filterUnread ? 'Show all' : 'Unread only'}
          </button>
          {unreadCount > 0 && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<CheckIcon className="w-4 h-4" />}
              onClick={handleMarkAllRead}
            >
              Mark all read
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading notifications..." />
      ) : notifications.length === 0 ? (
        <Card className="relative overflow-hidden text-center py-16 bg-gradient-to-br from-[#FFF9FB] via-white to-[#FFF1F6]">
          <div className="absolute -right-10 -bottom-10 h-28 w-28 rounded-full bg-[#FFF1F6]" />
          <BellIcon className="relative w-16 h-16 text-[#A86F86] mx-auto mb-4" />
          <h3 className="relative text-lg font-bold text-gray-900 dark:text-white mb-2">
            {filterUnread ? 'No unread notifications' : 'No notifications'}
          </h3>
          <p className="text-gray-500 dark:text-gray-400">You're all caught up!</p>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {notifications.map((notif) => {
              const severity = severityConfig[notif.severity] || severityConfig.info;
              const Icon = severity.icon;
              return (
                <div
                  key={notif._id}
                  className={`flex items-start gap-4 p-4 rounded-2xl border transition-all ${
                    !notif.isRead
                      ? 'bg-white dark:bg-gray-800 border-primary-200 dark:border-primary-800 shadow-sm'
                      : 'bg-gray-50 dark:bg-gray-800/60 border-transparent'
                  }`}
                >
                  <div className={`p-2 rounded-xl flex-shrink-0 ${severity.bg}`}>
                    <Icon className={`w-5 h-5 ${severity.color}`} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={`text-sm font-semibold ${
                          !notif.isRead ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'
                        }`}>
                          {notif.title}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">{notif.message}</p>
                      </div>
                      {!notif.isRead && (
                        <span className="w-2.5 h-2.5 rounded-full bg-primary-600 flex-shrink-0 mt-1" />
                      )}
                    </div>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1.5">
                      {format(new Date(notif.createdAt), 'MMM d, yyyy · HH:mm')}
                    </p>
                  </div>

                  <div className="flex gap-1 flex-shrink-0">
                    {!notif.isRead && (
                      <button
                        onClick={() => handleMarkRead(notif._id)}
                        title="Mark as read"
                        className="p-1.5 text-gray-400 hover:text-primary-600 rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors"
                      >
                        <CheckIcon className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(notif._id)}
                      title="Delete"
                      className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <Button variant="secondary" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <span className="text-sm text-gray-600 dark:text-gray-400">Page {page} of {totalPages}</span>
              <Button variant="secondary" size="sm" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          )}
        </>
      )}
    </Layout>
  );
};

export default Notifications;
