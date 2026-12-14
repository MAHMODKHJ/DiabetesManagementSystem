import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  HomeIcon,
  BeakerIcon,
  ClipboardDocumentListIcon,
  FireIcon,
  ChartBarIcon,
  BellIcon,
  Cog6ToothIcon,
  UserCircleIcon,
  XMarkIcon,
  HeartIcon,
} from '@heroicons/react/24/outline';

interface NavItem {
  label: string;
  to: string;
  icon: React.FC<React.SVGProps<SVGSVGElement>>;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: HomeIcon },
  { label: 'Glucose', to: '/glucose', icon: BeakerIcon },
  { label: 'Medications', to: '/medications', icon: ClipboardDocumentListIcon },
  { label: 'Meals', to: '/meals', icon: FireIcon },
  { label: 'Activities', to: '/activities', icon: HeartIcon },
  { label: 'Reports', to: '/reports', icon: ChartBarIcon },
  { label: 'Notifications', to: '/notifications', icon: BellIcon },
  { label: 'Settings', to: '/settings', icon: Cog6ToothIcon },
  { label: 'Profile', to: '/profile', icon: UserCircleIcon },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const linkClasses = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all duration-200 ${
      isActive
        ? 'bg-[#B5DDF5] text-[#355368] shadow-[0_8px_20px_-12px_rgba(93,156,191,0.8)]'
        : 'text-[#687680] dark:text-gray-300 hover:bg-[#F8C8DC]/30 hover:text-[#4d5d68] dark:hover:bg-gray-700'
    }`;

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-[#F1E7EA] dark:border-gray-700">
        <div className="w-11 h-11 bg-[#F8C8DC] rounded-2xl flex items-center justify-center shadow-[0_8px_18px_-10px_rgba(181,112,141,0.8)]">
          <HeartIcon className="w-6 h-6 text-[#714a5a]" />
        </div>
        <div>
          <h1 className="text-base font-extrabold text-[#35404a] dark:text-white leading-tight">
            Diabetes
          </h1>
          <p className="text-xs text-[#91a1a9]">Health companion</p>
        </div>
      </div>

      {/* User Info */}
      <div className="px-4 py-4 mx-3 mt-4 bg-[#FFF2B2]/70 dark:bg-gray-700 rounded-2xl border border-white/70">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#B5DDF5] rounded-full flex items-center justify-center text-[#355368] font-extrabold text-sm flex-shrink-0">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-[#46545d] dark:text-white truncate">
              {user?.name}
            </p>
            <p className="text-xs text-[#7d898f] dark:text-gray-400 capitalize">
              {user?.role}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav
        className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto"
        aria-label="Main navigation"
      >
        <p className="px-4 py-2 text-[0.68rem] font-extrabold text-[#a0abb0] uppercase tracking-[0.18em]">
          Main Menu
        </p>
        {navItems.map((item) => (
          <NavLink key={item.to} to={item.to} className={linkClasses} onClick={onClose}>
            <item.icon className="w-5 h-5 flex-shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-[#F1E7EA] dark:border-gray-700">
        <p className="text-xs text-center text-[#a0abb0]">
          v1.0.0 · DiabetesManager
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-[#FFFCFA]/95 border-r border-[#F1E7EA] h-screen sticky top-0 overflow-hidden shadow-[8px_0_30px_-26px_rgba(91,76,99,0.4)]">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {isOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-[#35404a]/30 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />
          {/* Drawer */}
          <aside className="relative flex flex-col w-72 max-w-[85vw] bg-[#FFFCFA] h-full shadow-2xl animate-slide-in">
            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-10 p-2 rounded-xl text-[#7d898f] hover:bg-[#F8C8DC]/30 transition-colors"
              aria-label="Close sidebar"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}
    </>
  );
};

export default Sidebar;
