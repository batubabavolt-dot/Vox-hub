import React from 'react';
import type { ThemeMode } from '../types';

interface SpiderManThemeSwitchProps {
  theme: ThemeMode;
  onToggle: () => void;
  size?: 'compact' | 'regular';
}

export const SpiderManThemeSwitch: React.FC<SpiderManThemeSwitchProps> = ({
  theme,
  onToggle,
  size = 'regular',
}) => {
  const isDark = theme === 'dark';
  const widthClass = size === 'compact' ? 'w-[92px] h-[38px]' : 'w-[108px] h-[42px]';
  const lensSize = size === 'compact' ? 'w-[30px] h-[30px]' : 'w-[34px] h-[34px]';
  const lensTranslate = isDark
    ? 'translate-x-[4px]'
    : size === 'compact'
      ? 'translate-x-[58px]'
      : 'translate-x-[70px]';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Gece modu aktif, Gündüz moduna geç' : 'Gündüz modu aktif, Gece moduna geç'}
      title={isDark ? 'Gündüz Moduna Geç' : 'Gece Moduna Geç'}
      onClick={onToggle}
      className={`group relative inline-flex items-center rounded-full overflow-hidden cursor-pointer select-none shrink-0 border transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${widthClass} ${
        isDark
          ? 'border-indigo-400/35 shadow-[0_4px_18px_rgba(30,27,75,0.65),inset_0_1px_1px_rgba(255,255,255,0.2)]'
          : 'border-amber-500/45 shadow-[0_4px_18px_rgba(249,115,22,0.3),inset_0_1px_1px_rgba(255,255,255,0.65)]'
      }`}
    >
      {/* Split Sky Background: Left Starry Purple/Navy Night, Right Warm Sunrise/Day */}
      <svg
        viewBox="0 0 108 42"
        className="absolute inset-0 w-full h-full pointer-events-none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="spideySkySplit" x1="0" y1="0" x2="108" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#130e36" />
            <stop offset="38%" stopColor="#281d5c" />
            <stop offset="56%" stopColor="#a84b6a" />
            <stop offset="78%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#fdba74" />
          </linearGradient>
        </defs>

        <rect width="108" height="42" fill="url(#spideySkySplit)" />

        {/* Left Night Side: Pixel Stars & Crescent Moon */}
        <g shapeRendering="crispEdges">
          <rect x="10" y="7" width="2" height="2" fill="#E0E7FF" className="animate-twinkle" />
          <rect x="22" y="12" width="2" height="2" fill="#C7D2FE" />
          <rect x="33" y="6" width="2" height="2" fill="#FDE68A" className="animate-twinkle" />
          <rect x="16" y="19" width="1.5" height="1.5" fill="#A5B4FC" />
          <rect x="42" y="11" width="1.5" height="1.5" fill="#E0E7FF" />
          {/* Pixel Crescent Moon */}
          <rect x="26" y="7" width="4" height="4" fill="#FEF3C7" />
          <rect x="28" y="6" width="3" height="3" fill="#21174d" />
        </g>

        {/* Right Day Side: Warm Pixel Sun & Soft Clouds */}
        <g shapeRendering="crispEdges">
          <rect x="84" y="7" width="8" height="8" fill="#FEF08A" />
          <rect x="82" y="9" width="12" height="4" fill="#FEF08A" opacity="0.7" />
          <rect x="68" y="12" width="10" height="3" fill="#FFF7ED" opacity="0.85" />
          <rect x="70" y="10" width="6" height="2" fill="#FFF7ED" opacity="0.85" />
        </g>

        {/* Bottom Pixel-Art City Skyline Silhouette */}
        <g shapeRendering="crispEdges">
          {/* Dark silhouettes */}
          <rect x="0" y="29" width="10" height="13" fill="#09081a" />
          <rect x="10" y="24" width="9" height="18" fill="#0d0b24" />
          <rect x="19" y="31" width="8" height="11" fill="#09081a" />
          <rect x="27" y="21" width="11" height="21" fill="#110e2e" />
          <rect x="38" y="27" width="9" height="15" fill="#09081a" />
          <rect x="47" y="23" width="10" height="19" fill="#1a1230" />
          <rect x="57" y="29" width="9" height="13" fill="#29172d" />
          <rect x="66" y="22" width="11" height="20" fill="#3a1c2d" />
          <rect x="77" y="28" width="9" height="14" fill="#472330" />
          <rect x="86" y="24" width="10" height="18" fill="#3b1d2c" />
          <rect x="96" y="30" width="12" height="12" fill="#2a1524" />

          {/* Lit Pixel Windows */}
          <rect x="12" y="27" width="2" height="2" fill="#FDE047" />
          <rect x="15" y="31" width="2" height="2" fill="#38BDF8" />
          <rect x="30" y="24" width="2" height="2" fill="#FDE047" />
          <rect x="34" y="28" width="2" height="2" fill="#FDE047" />
          <rect x="30" y="33" width="2" height="2" fill="#34D399" />
          <rect x="50" y="27" width="2" height="2" fill="#FDBA74" />
          <rect x="69" y="25" width="2" height="2" fill="#FED7AA" />
          <rect x="73" y="30" width="2" height="2" fill="#FED7AA" />
          <rect x="89" y="27" width="2" height="2" fill="#FDE68A" />
        </g>

        {/* Pixel Web Line & Tiny Pixel Spider-Man Shooting Web */}
        <g shapeRendering="crispEdges">
          {/* Diagonal pixel web strand */}
          <rect x="37" y="21" width="2" height="1" fill="#F8FAFC" opacity="0.9" />
          <rect x="39" y="20" width="3" height="1" fill="#F8FAFC" opacity="0.9" />
          <rect x="42" y="19" width="3" height="1" fill="#F8FAFC" opacity="0.9" />
          <rect x="45" y="18" width="3" height="1" fill="#F8FAFC" opacity="0.9" />
          <rect x="48" y="17" width="3" height="1" fill="#F8FAFC" opacity="0.95" />
          <rect x="51" y="16" width="3" height="1" fill="#FFFFFF" />

          {/* Tiny Pixel Spider-Man swinging at center-right */}
          {/* Head (Red + white pixel eyes) */}
          <rect x="54" y="14" width="4" height="4" fill="#EF4444" />
          <rect x="55" y="15" width="1" height="1" fill="#FFFFFF" />
          <rect x="57" y="15" width="1" height="1" fill="#FFFFFF" />
          {/* Torso (Red + Blue) */}
          <rect x="54" y="18" width="4" height="3" fill="#DC2626" />
          <rect x="54" y="21" width="4" height="2" fill="#2563EB" />
          {/* Extended Web-Shooting Arm */}
          <rect x="52" y="17" width="2" height="2" fill="#EF4444" />
          {/* Bent Legs */}
          <rect x="53" y="23" width="2" height="2" fill="#1D4ED8" />
          <rect x="57" y="22" width="2" height="3" fill="#DC2626" />
        </g>
      </svg>

      {/* 3D Glossy Sliding Glass Bubble (Lens) */}
      <span
        aria-hidden="true"
        className={`relative z-10 rounded-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${lensSize} ${lensTranslate}`}
        style={{
          background: isDark
            ? 'radial-gradient(circle at 30% 28%, rgba(255,255,255,0.68) 0%, rgba(165,180,252,0.28) 38%, rgba(15,23,42,0.38) 100%)'
            : 'radial-gradient(circle at 30% 28%, rgba(255,255,255,0.92) 0%, rgba(254,215,170,0.45) 45%, rgba(234,88,12,0.25) 100%)',
          boxShadow: isDark
            ? '0 2px 8px rgba(0,0,0,0.55), inset 0 1.5px 2px rgba(255,255,255,0.8), inset 0 -2px 3px rgba(30,27,75,0.55)'
            : '0 2px 8px rgba(154,52,18,0.35), inset 0 1.5px 2px rgba(255,255,255,0.95), inset 0 -2px 3px rgba(234,88,12,0.3)',
          border: '1px solid rgba(255,255,255,0.55)',
          backdropFilter: 'blur(2px)',
        }}
      >
        <span
          className="absolute top-[4px] left-[6px] w-[9px] h-[5px] rounded-full bg-white/80 rotate-[-24deg]"
        />
      </span>
    </button>
  );
};
