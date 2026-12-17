import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import {
  Bars3Icon,
  BellIcon,
  SunIcon,
  MoonIcon,
  UserCircleIcon,
  ArrowRightOnRectangleIcon,
  Cog6ToothIcon,
  ChevronDownIcon,
  HeartIcon,
  BeakerIcon,
  ClipboardDocumentListIcon,
  FireIcon,
  Squares2X2Icon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import reportService from '../../services/reportService';
import { Notification } from '../../types';
import { formatDistanceToNow } from 'date-fns';

interface NavbarProps {
  pageTitle?: string;
}

const primaryNav = [
  { label: 'Overview', to: '/dashboard', icon: Squares2X2Icon },
  { label: 'Glucose', to: '/glucose', icon: BeakerIcon },
  { label: 'Medications', to: '/medications', icon: ClipboardDocumentListIcon },
  { label: 'Nutrition', to: '/meals', icon: FireIcon },
  { label: 'Activity', to: '/activities', icon: HeartIcon },
];

const Navbar: React.FC<NavbarProps> = ({ pageTitle }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await reportService.getNotifications({ limit: 5, unreadOnly: true });
        if (res.success) {
          setNotifications((res as any).data || []);
          setUnreadCount((res as any).unreadCount || 0);
        }
      } catch {
        // Silently fail
      }
    };
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleMarkAllRead = async () => {
    await reportService.markAllNotificationsRead();
    setUnreadCount(0);
    setNotifications([]);
  };

  const severityColor: Record<string, string> = {
    critical: 'bg-red-100 text-red-700 border-l-4 border-red-500',
    warning: 'bg-yellow-50 text-yellow-700 border-l-4 border-yellow-400',
    info: 'bg-blue-50 text-blue-700 border-l-4 border-blue-400',
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/70 bg-white/75 backdrop-blur-2xl shadow-[0_10px_30px_-28px_rgba(76,67,105,0.5)] dark:border-white/10 dark:bg-[#24323D]/90">
      <div className="grid h-16 items-center px-4 lg:grid-cols-[minmax(220px,1fr)_auto_minmax(220px,1fr)] lg:px-6 sm:grid-cols-[1fr_auto] sm:px-6">
        {/* Left side */}
        <div className="flex items-center gap-4">
          {/* Brand and mobile menu */}
          <div className="flex items-center gap-3 min-w-fit">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-[#64748B] hover:bg-[#F7C9DC]/35 transition-colors"
              aria-label="Open menu"
            >
              {mobileMenuOpen ? <XMarkIcon className="w-6 h-6" /> : <Bars3Icon className="w-6 h-6" />}
            </button>
            <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-gradient-to-br from-[#F7C9DC] via-[#DCCFF8] to-[#BFE3F8] text-[#8868A6] shadow-[0_12px_24px_-16px_rgba(136,104,166,0.7)] ring-2 ring-white/70">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
                  <path
                    d="M12 20S4 15.2 4 8.8C4 6.3 5.8 4.5 8.2 4.5c1.5 0 2.8.7 3.8 2.1 1-1.4 2.3-2.1 3.8-2.1C18.2 4.5 20 6.3 20 8.8 20 15.2 12 20 12 20Z"
                    fill="currentColor"
                    fillOpacity=".18"
                  />
                  <path
                    d="M12 20S4 15.2 4 8.8C4 6.3 5.8 4.5 8.2 4.5c1.5 0 2.8.7 3.8 2.1 1-1.4 2.3-2.1 3.8-2.1C18.2 4.5 20 6.3 20 8.8 20 15.2 12 20 12 20Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M3.5 12h4l1.5-3 2.2 6 1.8-3h7.5"
                    stroke="white"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="hidden sm:block text-left">
                <span className="block text-sm font-extrabold text-[#26384A]">DiabetesManager</span>
                <span className="block text-[10px] font-bold text-[#64748B]">Health companion</span>
              </span>
            </button>
          </div>
        </div>

        {/* Center navigation links */}
        <nav className="hidden lg:flex items-center justify-evenly gap-1 justify-self-center rounded-2xl bg-white/60 px-1.5 py-1 ring-1 ring-white/80">
          {primaryNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all
                ${isActive ? 'bg-gradient-to-r from-[#FBE4EF] to-[#DDEDF6] text-[#8868A6] shadow-sm' : 'text-[#64748B] hover:bg-white/80 hover:text-[#26384A]'}`
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right side actions */}
        <div className="flex items-center justify-end gap-2 justify-self-end">
          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <SunIcon className="w-5 h-5" /> : <MoonIcon className="w-5 h-5" />}
          </button>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              aria-label="Notifications"
            >
              <BellIcon className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden animate-fade-in">
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                  <h3 className="font-semibold text-gray-800 dark:text-white text-sm">Notifications</h3>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <BellIcon className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                      <p className="text-sm text-gray-500 dark:text-gray-400">No new notifications</p>
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n._id}
                        className={`px-4 py-3 mx-2 my-1 rounded-lg text-xs ${severityColor[n.severity] || ''}`}
                      >
                        <p className="font-semibold">{n.title}</p>
                        <p className="mt-0.5 opacity-80">{n.message}</p>
                        <p className="mt-1 opacity-60">
                          {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                        </p>
                      </div>
                    ))
                  )}
                </div>
                <div className="px-4 py-2 border-t border-gray-100 dark:border-gray-700">
                  <button
                    onClick={() => { navigate('/notifications'); setShowNotifications(false); }}
                    className="w-full text-xs text-primary-600 hover:text-primary-700 font-medium py-1"
                  >
                    View all notifications
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* User Menu */}
          <div className="relative" ref={userRef}>
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300 hidden sm:block max-w-[120px] truncate">
                {user?.name}
              </span>
              <ChevronDownIcon className="w-4 h-4 text-gray-400 hidden sm:block" />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden animate-fade-in">
                <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                  <p className="text-sm font-semibold text-gray-800 dark:text-white truncate">{user?.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.email}</p>
                </div>
                <div className="py-1">
                  <button
                    onClick={() => { navigate('/profile'); setShowUserMenu(false); }}
                    className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <UserCircleIcon className="w-4 h-4" />
                    Profile
                  </button>
                  <button
                    onClick={() => { navigate('/settings'); setShowUserMenu(false); }}
                    className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <Cog6ToothIcon className="w-4 h-4" />
                    Settings
                  </button>
                  <button
                    onClick={logout}
                    className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <ArrowRightOnRectangleIcon className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-white dark:bg-gray-900 bg-opacity-95 dark:bg-opacity-95 backdrop-blur-md">
          <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {user?.name}
              </span>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              aria-label="Close menu"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
          <div className="flex flex-col gap-1 py-4">
            {primaryNav.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-2 text-sm font-medium transition-colors py-2 px-4
                  ${isActive ? 'text-primary-600 dark:text-primary-400' : 'text-gray-700 dark:text-gray-300'}
                  hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg`
                }
                onClick={() => setMobileMenuOpen(false)}
              >
                <item.icon className="w-5 h-5" />
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={logout}
              className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
            >
              <ArrowRightOnRectangleIcon className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
