import React from 'react';
import type { QuotaStats } from '../types';
import { formatBytes } from '../utils/onyxLogic';

interface MagSafeQuotaBarProps {
  stats: QuotaStats;
  variant?: 'compact' | 'detailed';
}

export const MagSafeQuotaBar: React.FC<MagSafeQuotaBarProps> = ({
  stats,
  variant = 'compact',
}) => {
  const localPct = Math.min(
    100,
    Math.max(2, (stats.localStorageBytes / stats.localStorageLimitBytes) * 100)
  );
  const firestorePct = Math.min(
    100,
    Math.max(1, (stats.firestoreEstimatedBytes / stats.firestoreSparkLimitBytes) * 100)
  );

  if (variant === 'compact') {
    return (
      <div
        className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-full onyx-glass text-xs"
        title={`Tarayıcı: ${formatBytes(stats.localStorageBytes)} / 5 MB · Firestore: ${formatBytes(stats.firestoreEstimatedBytes)}`}
      >
        <span className="text-[11px] font-medium text-amber-950/75 dark:text-slate-300 whitespace-nowrap">
          Kota
        </span>
        <div className="w-16 h-1.5 rounded-full bg-amber-950/10 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 dark:from-emerald-400 dark:via-cyan-400 dark:to-teal-300 shadow-[0_0_8px_rgba(16,185,129,0.7)] transition-all duration-300"
            style={{ width: `${localPct}%` }}
          />
        </div>
        <span className="font-mono text-[11px] text-amber-950/80 dark:text-emerald-300 whitespace-nowrap">
          {formatBytes(stats.localStorageBytes)}
        </span>
      </div>
    );
  }

  return (
    <div className="onyx-glass rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-amber-950 dark:text-slate-100">
            Canlı Veri Kotası ve Depolama
          </h3>
          <p className="text-xs text-amber-900/70 dark:text-slate-400 mt-0.5">
            Medya akışları P2P (0 byte sunucu); sohbetlerde yalnızca son 75 mesaj saklanır.
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-orange-700 dark:text-emerald-300 whitespace-nowrap">
          {stats.firestoreDocCount} belge
        </span>
      </div>

      <div className="space-y-3">
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-amber-950/80 dark:text-slate-300">Tarayıcı Önbelleği</span>
            <span className="font-mono text-amber-950 dark:text-slate-200">
              {formatBytes(stats.localStorageBytes)} / {formatBytes(stats.localStorageLimitBytes)}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-amber-950/10 dark:bg-white/10 overflow-hidden p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 dark:from-emerald-400 dark:to-cyan-400 shadow-[0_0_12px_rgba(16,185,129,0.55)] transition-all duration-500"
              style={{ width: `${localPct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-amber-950/80 dark:text-slate-300">
              Firestore Spark Kullanımı (Tahmini)
            </span>
            <span className="font-mono text-amber-950 dark:text-slate-200">
              {formatBytes(stats.firestoreEstimatedBytes)} / 1 GB
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-amber-950/10 dark:bg-white/10 overflow-hidden p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-orange-400 to-rose-400 dark:from-cyan-400 dark:to-emerald-400 shadow-[0_0_12px_rgba(6,182,212,0.55)] transition-all duration-500"
              style={{ width: `${firestorePct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
