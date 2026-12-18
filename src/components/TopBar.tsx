import React from 'react';
import { Bell } from 'lucide-react';
import type { QuotaStats, ThemeMode } from '../types';
import { OnyxLogo } from './OnyxLogo';
import { SpiderManThemeSwitch } from './SpiderManThemeSwitch';
import { MagSafeQuotaBar } from './MagSafeQuotaBar';

interface TopBarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  quotaStats: QuotaStats;
  unreadNotificationsCount: number;
  notificationsOpen: boolean;
  onToggleNotifications: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  theme,
  onToggleTheme,
  quotaStats,
  unreadNotificationsCount,
  notificationsOpen,
  onToggleNotifications,
}) => {
  return (
    <header className="sticky top-0 z-30 h-12 sm:h-14 px-3 sm:px-6 onyx-glass border-x-0 border-t-0">
      <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 shrink-0">
          <OnyxLogo size={30} />
          <span className="font-display text-base sm:text-lg font-bold tracking-tight text-amber-950 dark:text-slate-100 whitespace-nowrap">
            Vox Hub
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <MagSafeQuotaBar stats={quotaStats} variant="compact" />

          <SpiderManThemeSwitch theme={theme} onToggle={onToggleTheme} size="compact" />

          <button
            type="button"
            onClick={onToggleNotifications}
            aria-expanded={notificationsOpen}
            aria-label={
              unreadNotificationsCount > 0
                ? `Bildirimler (${unreadNotificationsCount} okunmamış)`
                : 'Bildirimler'
            }
            className="relative min-w-[40px] min-h-[40px] rounded-full onyx-glass flex items-center justify-center text-amber-950 dark:text-slate-200 hover:scale-[1.03] active:scale-[0.97] transition-transform cursor-pointer"
          >
            <Bell size={18} />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-mono font-bold flex items-center justify-center shadow-sm">
                {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
