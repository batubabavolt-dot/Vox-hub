import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  Clapperboard,
  Film,
  Loader2,
  Play,
  Radio,
  Search,
  Sparkles,
  Tv,
  X,
  Youtube,
} from 'lucide-react';
import type { VideoSource } from '../types';
import { searchVideosBySource } from '../services/videoSearchService';
import {
  PLATFORMS_CONFIG,
  type PlatformConfigItem,
  type VideoSearchResult,
} from '../utils/videoSearchLogic';

interface PlatformsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeSource: VideoSource;
  activeVideoId: string;
  onSelectVideo: (video: VideoSearchResult) => Promise<void>;
}

function renderPlatformIcon(iconKey: PlatformConfigItem['iconKey']) {
  switch (iconKey) {
    case 'youtube':
      return Youtube;
    case 'dailymotion':
      return Tv;
    case 'archive':
      return Archive;
    case 'cinexma':
      return Clapperboard;
    case 'cinelite':
      return Film;
    case 'vivarium':
      return Sparkles;
    case 'arrowtv':
    default:
      return Radio;
  }
}

export const PlatformsDrawer: React.FC<PlatformsDrawerProps> = ({
  isOpen,
  onClose,
  activeSource,
  activeVideoId,
  onSelectVideo,
}) => {
  const [selectedSource, setSelectedSource] = useState<VideoSource>(activeSource || 'youtube');
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<VideoSearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [upcomingNotice, setUpcomingNotice] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSelectedSource(activeSource || 'youtube');
  }, [activeSource]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 180);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [isOpen, onClose]);

  const executeSearch = async (source: VideoSource, queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) {
      setResults([]);
      setHasSearched(false);
      setSearchError(null);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setSearchError(null);
    setUpcomingNotice(null);
    setHasSearched(true);

    try {
      const items = await searchVideosBySource(source, trimmed, controller.signal);
      if (!controller.signal.aborted) {
        setResults(items);
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setResults([]);
      setSearchError(
        err instanceof Error ? err.message : 'Arama yapılırken bir hata oluştu.'
      );
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };

  const handlePlatformClick = (item: PlatformConfigItem) => {
    if (!item.available || !item.source) {
      setUpcomingNotice(`${item.label} kataloğu yakında eklenecek.`);
      return;
    }
    setUpcomingNotice(null);
    setSearchError(null);
    setSelectedSource(item.source);
    if (searchQuery.trim()) {
      executeSearch(item.source, searchQuery);
    } else {
      setResults([]);
      setHasSearched(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(selectedSource, searchQuery);
  };

  const handlePickVideo = async (video: VideoSearchResult) => {
    await onSelectVideo(video);
    onClose();
  };

  const activePlatformMeta =
    PLATFORMS_CONFIG.find((p) => p.source === selectedSource) || PLATFORMS_CONFIG[0];

  return (
    <>
      {/* Subtle Backdrop */}
      <div
        aria-hidden={!isOpen}
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Right-Side Glassmorphism Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Platformlar ve içerik arama"
        className={`fixed inset-y-0 right-0 z-50 w-[86vw] max-w-[370px] onyx-glass-elevated border-y-0 border-r-0 border-l border-amber-950/15 dark:border-purple-400/20 shadow-[-16px_0_48px_rgba(0,0,0,0.45)] flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        }`}
      >
        {/* Drawer Header */}
        <div className="px-4 py-3 border-b border-amber-950/10 dark:border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white flex items-center justify-center shadow-[0_0_14px_rgba(168,85,247,0.45)] shrink-0">
              <Sparkles size={14} />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-sm font-bold text-amber-950 dark:text-white truncate">
                Platformlar
              </h2>
              <p className="text-[11px] text-amber-900/65 dark:text-slate-400 truncate">
                Kaynak seç ve doğrudan ara
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Platformlar panelini kapat"
            className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-amber-950/80 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search Input + Compact 2-Column Platform Selector */}
        <div className="p-3.5 space-y-3 border-b border-amber-950/10 dark:border-white/10 shrink-0">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-900/50 dark:text-purple-300/75 pointer-events-none"
              />
              <input
                ref={inputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={activePlatformMeta.placeholder}
                aria-label="Platformda video veya film ara"
                className="onyx-input w-full h-10 pl-9 pr-3 rounded-xl text-xs sm:text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="h-10 px-3.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-orange-600 to-amber-600 dark:from-violet-600 dark:to-purple-600 hover:brightness-110 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
              <span>Ara</span>
            </button>
          </form>

          <div
            role="tablist"
            aria-label="Yayın platformları"
            className="grid grid-cols-2 gap-1.5"
          >
            {PLATFORMS_CONFIG.map((item) => {
              const Icon = renderPlatformIcon(item.iconKey);
              const isSelected = item.available && item.source === selectedSource;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handlePlatformClick(item)}
                  className={`px-2.5 py-2 rounded-xl text-left flex items-center justify-between gap-1.5 border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-purple-500/15 dark:bg-purple-500/20 border-purple-500 dark:border-purple-400 text-amber-950 dark:text-white shadow-[0_0_14px_rgba(168,85,247,0.38)]'
                      : item.available
                        ? 'bg-amber-950/5 dark:bg-white/5 border-amber-950/10 dark:border-white/10 text-amber-950/80 dark:text-slate-300 hover:border-purple-400/50'
                        : 'bg-amber-950/3 dark:bg-white/[0.03] border-amber-950/8 dark:border-white/5 text-amber-900/50 dark:text-slate-500'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <Icon
                      size={14}
                      className={
                        isSelected
                          ? 'text-purple-600 dark:text-purple-300 shrink-0'
                          : 'shrink-0 opacity-80'
                      }
                    />
                    <span className="text-xs font-semibold truncate">{item.label}</span>
                  </span>
                  {!item.available && (
                    <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 shrink-0">
                      Yakında
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {upcomingNotice && (
            <p className="text-[11px] px-2.5 py-1.5 rounded-lg bg-purple-500/12 border border-purple-400/25 text-purple-900 dark:text-purple-200">
              {upcomingNotice}
            </p>
          )}
        </div>

        {/* Scrollable Results List */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
          {searchError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-800 dark:text-rose-200"
            >
              {searchError}
            </div>
          )}

          {loading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="onyx-glass rounded-xl p-2 flex gap-2.5 animate-pulse"
                >
                  <div className="w-24 aspect-video rounded-lg bg-amber-950/10 dark:bg-white/8 shrink-0" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-3 w-5/6 rounded bg-amber-950/10 dark:bg-white/8" />
                    <div className="h-2.5 w-1/2 rounded bg-amber-950/10 dark:bg-white/8" />
                  </div>
                </div>
              ))}
            </div>
          ) : hasSearched ? (
            results.length === 0 && !searchError ? (
              <div className="rounded-2xl border border-dashed border-amber-950/15 dark:border-purple-400/20 py-10 px-4 text-center space-y-1">
                <p className="text-sm font-semibold text-amber-950 dark:text-slate-200">
                  Sonuç bulunamadı
                </p>
                <p className="text-xs text-amber-900/65 dark:text-slate-400">
                  Farklı kelimelerle arayabilir veya başka bir platform seçebilirsiniz.
                </p>
              </div>
            ) : (
              results.map((item) => {
                const isPlaying = activeSource === item.source && activeVideoId === item.id;
                return (
                  <button
                    key={`${item.source}_${item.id}`}
                    type="button"
                    onClick={() => handlePickVideo(item)}
                    className={`group w-full text-left rounded-xl p-2 onyx-glass flex items-center gap-2.5 transition-all cursor-pointer ${
                      isPlaying
                        ? 'ring-2 ring-purple-500 dark:ring-purple-400'
                        : 'hover:border-purple-400/50'
                    }`}
                  >
                    <DrawerThumb
                      src={item.thumbnailUrl}
                      alt={item.title}
                      durationLabel={item.durationLabel}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="text-xs font-semibold text-amber-950 dark:text-slate-100 line-clamp-2 leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-[11px] text-amber-900/65 dark:text-slate-400 truncate">
                        {item.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })
            )
          ) : (
            <div className="rounded-2xl border border-dashed border-amber-950/15 dark:border-purple-400/20 py-10 px-4 text-center space-y-2">
              <Film size={22} className="mx-auto text-orange-600 dark:text-purple-300" />
              <p className="text-xs font-semibold text-amber-950 dark:text-slate-200">
                {activePlatformMeta.label} içinde aramaya başlayın
              </p>
              <p className="text-[11px] text-amber-900/65 dark:text-slate-400">
                Seçtiğiniz video odadaki herkes için anında açılır ve panel otomatik kapanır.
              </p>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

const DrawerThumb: React.FC<{
  src: string;
  alt: string;
  durationLabel: string;
}> = ({ src, alt, durationLabel }) => {
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative w-24 aspect-video rounded-lg overflow-hidden bg-gradient-to-br from-slate-900 via-purple-950/60 to-slate-950 shrink-0">
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-purple-300/60">
          <Film size={16} />
        </div>
      )}

      <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 text-white font-mono text-[9px] font-semibold leading-none">
        {durationLabel}
      </span>

      <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/25">
        <span className="w-6 h-6 rounded-full bg-purple-600/95 text-white flex items-center justify-center">
          <Play size={11} className="ml-0.5" />
        </span>
      </span>
    </div>
  );
};
