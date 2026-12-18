import React from 'react';
import { Tv, MessageCircle, Users, UserCog } from 'lucide-react';
import type { AppTab } from '../types';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  unreadChatCount?: number;
  pendingRequestsCount?: number;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: React.FC<{ size?: number }> }> = [
  { id: 'odalar', label: 'Odalar', icon: Tv },
  { id: 'sohbet', label: 'Sohbet', icon: MessageCircle },
  { id: 'arkadaslar', label: 'Arkadaşlar', icon: Users },
  { id: 'profil', label: 'Profil', icon: UserCog },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  unreadChatCount = 0,
  pendingRequestsCount = 0,
}) => {
  return (
    <nav
      aria-label="Ana menü"
      className="fixed bottom-2.5 sm:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-20px)] max-w-md"
    >
      <div className="onyx-glass-elevated rounded-full px-1.5 py-1 grid grid-cols-4 gap-1 shadow-2xl">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const badgeCount =
            item.id === 'sohbet'
              ? unreadChatCount
              : item.id === 'arkadaslar'
                ? pendingRequestsCount
                : 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative min-h-[44px] px-2 py-1.5 rounded-full flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 text-[11px] sm:text-xs font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 dark:from-emerald-500 dark:to-cyan-500 text-white shadow-md'
                  : 'text-amber-950/70 dark:text-slate-400 hover:text-amber-950 dark:hover:text-slate-100 hover:bg-amber-950/5 dark:hover:bg-white/5'
              }`}
            >
              <Icon size={17} />
              <span>{item.label}</span>
              {badgeCount > 0 && (
                <span className="absolute top-1 right-2.5 sm:static sm:ml-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-mono font-bold flex items-center justify-center">
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
