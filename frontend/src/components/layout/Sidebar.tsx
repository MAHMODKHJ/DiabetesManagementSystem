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
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';

interface NavItem {
  label: string;
  to: string;
  icon: React.FC<React.SVGProps<SVGSVGElement>>;
}

const navItems: NavItem[] = [
  { label: 'Overview', to: '/dashboard', icon: HomeIcon },
  { label: 'Glucose', to: '/glucose', icon: BeakerIcon },
  { label: 'Medications', to: '/medications', icon: ClipboardDocumentListIcon },
  { label: 'Nutrition', to: '/meals', icon: FireIcon },
  { label: 'Activity', to: '/activities', icon: HeartIcon },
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
  const [collapsed, setCollapsed] = useState(false);

  const linkClasses = ({ isActive }: { isActive: boolean }) =>
    `group relative flex items-center ${collapsed ? 'justify-center px-2' : 'gap-3 px-3'} h-12 rounded-2xl text-sm font-bold transition-all duration-200 ${
      isActive
        ? 'bg-gradient-to-r from-[#DDEDF6] to-[#EEF7FC] text-[#294D63] shadow-[0_10px_22px_-18px_rgba(41,77,99,0.75)] ring-1 ring-white/80'
        : 'text-[#667085] hover:bg-[#F5F7F9] hover:text-[#294D63] dark:hover:bg-[#E8EEF2]'
    }`;

  const SidebarContent = ({ mobile = false }: { mobile?: boolean }) => (
    <div className="flex h-full flex-col">
      <div className={`flex h-[72px] items-center border-b border-[#EDF1F3] ${collapsed && !mobile ? 'justify-center px-2' : 'gap-3 px-5'}`}>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br from-[#294D63] to-[#7FAAC2] text-white shadow-[0_12px_24px_-12px_rgba(41,77,99,0.7)] ring-4 ring-[#DDEDF6]/70">
          <HeartIcon className="h-5 w-5" />
        </div>
        {(!collapsed || mobile) && (
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-[#243C4E]">Diabetes Manager</p>
            <p className="mt-0.5 text-[11px] font-semibold text-[#667085]">Health companion</p>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Main navigation">
        {(!collapsed || mobile) && <p className="mb-3 px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#A5B1B8]">Workspace</p>}
        {navItems.map((item) => (
          <NavLink key={item.to} to={item.to} className={linkClasses} onClick={onClose} title={collapsed && !mobile ? item.label : undefined}>
            <item.icon className="h-5 w-5 shrink-0" />
            {(!collapsed || mobile) && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-[#EDF1F3] p-3">
        <NavLink to="/profile" onClick={onClose} className={`flex h-12 items-center rounded-2xl transition-colors hover:bg-[#F5F7F9] ${collapsed && !mobile ? 'justify-center px-2' : 'gap-3 px-3'}`}>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFF1F6] text-sm font-extrabold text-[#72505E]">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          {(!collapsed || mobile) && <div className="min-w-0"><p className="truncate text-xs font-extrabold text-[#243C4E]">{user?.name}</p><p className="mt-0.5 truncate text-[10px] capitalize text-[#667085]">{user?.role}</p></div>}
        </NavLink>
      </div>
    </div>
  );

  return (
    <> 
      <aside className={`relative z-20 hidden h-screen shrink-0 flex-col border-r border-white/70 bg-gradient-to-b from-white/95 via-[#FBFBFE]/95 to-[#F7F5FF]/95 shadow-[12px_0_34px_-32px_rgba(76,67,105,0.45)] backdrop-blur-xl transition-[width] duration-300 lg:flex ${collapsed ? 'w-[76px]' : 'w-[220px]'}`}>
        <SidebarContent />
        <button
          onClick={() => setCollapsed((value) => !value)}
          className="absolute -right-[16px] top-[27px] z-50 flex h-8 w-8 items-center justify-center rounded-full border border-[#E1E7EA] bg-white text-[#667085] shadow-sm transition-all hover:text-[#294D63]"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRightIcon className="h-4 w-4" /> : <ChevronLeftIcon className="h-4 w-4" />}
        </button>
      </aside>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#243C4E]/30 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
          <aside className="relative flex h-full w-[280px] max-w-[85vw] flex-col bg-white shadow-2xl animate-slide-in">
            <button onClick={onClose} className="absolute right-3 top-4 z-10 rounded-xl p-2 text-[#667085] hover:bg-[#F5F7F9]" aria-label="Close sidebar"><XMarkIcon className="h-5 w-5" /></button>
            <SidebarContent mobile />
          </aside>
        </div>
      )}
    </>
  );
};

export default Sidebar;
