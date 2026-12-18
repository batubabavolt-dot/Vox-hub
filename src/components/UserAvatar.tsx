import React, { useState } from 'react';
import type { UserStatus } from '../types';
import { getInitials } from '../utils/onyxLogic';

interface UserAvatarProps {
  username: string;
  avatarUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  status?: UserStatus;
  glowRing?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-24 h-24 text-2xl',
};

const STATUS_DOT_CLASSES: Record<UserStatus, string> = {
  cevrimici: 'bg-emerald-500',
  oyunda: 'bg-cyan-400',
  rahatsiz_etme: 'bg-rose-500',
  gorunmez: 'bg-slate-400',
};

const STATUS_LABELS: Record<UserStatus, string> = {
  cevrimici: 'Çevrimiçi',
  oyunda: 'Oyunda',
  rahatsiz_etme: 'Rahatsız Etme',
  gorunmez: 'Görünmez',
};

export const UserAvatar: React.FC<UserAvatarProps> = ({
  username,
  avatarUrl,
  size = 'md',
  status,
  glowRing = false,
}) => {
  const [imgError, setImgError] = useState(false);
  const initials = getInitials(username);
  const showImage = Boolean(avatarUrl && !imgError);

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`${SIZE_CLASSES[size]} rounded-full overflow-hidden flex items-center justify-center font-display font-bold select-none ${
          glowRing
            ? 'ring-2 ring-emerald-400/70 dark:ring-emerald-400/70 ring-offset-2 ring-offset-[#fff3e8] dark:ring-offset-[#060913] shadow-[0_0_24px_rgba(16,185,129,0.28)]'
            : 'border border-amber-900/15 dark:border-white/15'
        } bg-gradient-to-br from-orange-500/25 via-amber-500/20 to-rose-500/25 dark:from-emerald-500/25 dark:via-cyan-500/20 dark:to-slate-900 text-amber-950 dark:text-emerald-100`}
      >
        {showImage ? (
          <img
            src={avatarUrl}
            alt={`${username} avatarı`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{initials}</span>
        )}
      </div>

      {status && (
        <span
          title={STATUS_LABELS[status]}
          aria-label={`Durum: ${STATUS_LABELS[status]}`}
          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[#fff5ec] dark:border-[#0b1120] ${STATUS_DOT_CLASSES[status]}`}
        />
      )}
    </div>
  );
};
