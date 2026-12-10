import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  FileText,
  Lock,
  Moon,
  Power,
  RotateCcw,
  Search,
} from 'lucide-react';
import { PROFILE_AVATAR_URL } from '../data/shellData';
import { AppId, ShellAppDefinition, ShellPreferences } from '../types/shell';
import { AppIcon } from './AppIcon';

interface StartMenuProps {
  open: boolean;
  focusSearch: boolean;
  prefs: ShellPreferences;
  accentHex: string;
  apps: ShellAppDefinition[];
  onLaunchApp: (id: AppId) => void;
  onClose: () => void;
  onLock: () => void;
  onSleepToggle: () => void;
  onResetDesktop: () => void;
}

const RECENT_ITEMS = [
  {
    id: 'installer' as AppId,
    title: 'NocturneShell-Setup.exe',
    detail: 'Windows 11 x64 Installer · 418 KB',
  },
  {
    id: 'explorer' as AppId,
    title: 'main.cpp',
    detail: 'Win32 C++20 Direct2D Source',
  },
  {
    id: 'studio' as AppId,
    title: 'Zero-Load Safety Spec',
    detail: 'User-Space Overlay Architecture',
  },
  {
    id: 'terminal' as AppId,
    title: 'Diagnostics Session',
    detail: 'Windows Terminal · 0.0% idle CPU',
  },
];

export function StartMenu({
  open,
  focusSearch,
  prefs,
  accentHex,
  apps,
  onLaunchApp,
  onClose,
  onLock,
  onSleepToggle,
  onResetDesktop,
}: StartMenuProps) {
  const [query, setQuery] = useState('');
  const [showAllApps, setShowAllApps] = useState(false);
  const [powerOpen, setPowerOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setPowerOpen(false);
      if (focusSearch) {
        setTimeout(() => inputRef.current?.focus(), 40);
      }
    } else {
      setQuery('');
      setShowAllApps(false);
    }
  }, [open, focusSearch]);

  if (!open) return null;

  const trimmed = query.trim().toLowerCase();
  const filteredApps = trimmed
    ? apps.filter(
        (a) =>
          a.name.toLowerCase().includes(trimmed) ||
          a.category.toLowerCase().includes(trimmed) ||
          a.description.toLowerCase().includes(trimmed),
      )
    : showAllApps
      ? [...apps].sort((a, b) => a.name.localeCompare(b.name))
      : apps.filter((a) => a.pinned);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && filteredApps.length > 0) {
      onLaunchApp(filteredApps[0].id);
      onClose();
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <div
      className={`fixed z-40 transition-all duration-150 ${
        prefs.floatingDock ? 'bottom-[74px]' : 'bottom-[62px]'
      } ${
        prefs.centerTaskbar
          ? 'left-1/2 -translate-x-1/2'
          : 'left-3'
      } w-[min(94vw,620px)] mica-surface rounded-2xl shadow-[0_28px_72px_rgba(0,0,0,0.72)] overflow-hidden`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Search Bar */}
      <div className="p-5 pb-4">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search apps, settings, or installer tools..."
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-white/[0.045] border border-white/[0.09] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-white/25 transition-colors"
          />
        </div>
      </div>

      {/* Pinned / Filtered Grid */}
      <div className="px-6 pb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-[13px] font-semibold text-slate-200">
            {trimmed
              ? `Results (${filteredApps.length})`
              : showAllApps
                ? 'All Applications'
                : 'Pinned'}
          </h2>
          {!trimmed && (
            <button
              type="button"
              onClick={() => setShowAllApps((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.07] text-xs text-slate-300 transition-colors whitespace-nowrap shrink-0"
            >
              <span>{showAllApps ? 'Back to Pinned' : 'All apps'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {filteredApps.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-slate-300">No matching apps found for "{query}"</p>
            <p className="text-xs text-slate-500 mt-1">
              Try searching for Studio, Explorer, Terminal, or Installer.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[252px] overflow-y-auto pr-1">
            {filteredApps.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => {
                  onLaunchApp(app.id);
                  onClose();
                }}
                className="group flex flex-col items-center justify-center gap-2 p-3 rounded-xl hover:bg-white/[0.07] border border-transparent hover:border-white/[0.07] transition-all duration-150 text-center"
              >
                <AppIcon id={app.id} accentHex={accentHex} size="lg" />
                <span className="text-xs text-slate-200 font-medium truncate w-full">
                  {app.name}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Recommended / Recent */}
      {!trimmed && !showAllApps && (
        <div className="px-6 py-4 border-t border-white/[0.06]">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="font-display text-[13px] font-semibold text-slate-200">
              Recommended
            </h3>
            <span className="text-xs text-slate-500">Local Workspace</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {RECENT_ITEMS.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => {
                  onLaunchApp(item.id);
                  onClose();
                }}
                className="flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-white/[0.06] transition-colors text-left"
              >
                <span className="w-8 h-8 rounded-lg bg-white/[0.045] border border-white/[0.07] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4 text-slate-300" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-slate-200 truncate">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {item.detail}
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Footer: Profile & Power Controls */}
      <div className="relative px-6 py-3.5 bg-black/25 border-t border-white/[0.07] flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            onLaunchApp('studio');
            onClose();
          }}
          className="flex items-center gap-3 px-2 py-1 rounded-xl hover:bg-white/[0.06] transition-colors min-w-0"
        >
          <div className="w-8 h-8 rounded-full overflow-hidden border border-white/15 bg-slate-800 shrink-0">
            <img
              src={PROFILE_AVATAR_URL}
              alt="User profile avatar"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="text-left min-w-0">
            <div className="text-xs font-medium text-slate-100 truncate">
              Samiullah
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              Windows 11 User Space
            </div>
          </div>
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setPowerOpen((v) => !v)}
            title="Power & session controls"
            className="w-9 h-9 rounded-xl hover:bg-white/[0.08] border border-transparent hover:border-white/[0.08] flex items-center justify-center text-slate-300 transition-colors"
          >
            <Power className="w-4 h-4" />
          </button>

          {powerOpen && (
            <div className="absolute right-0 bottom-11 w-48 mica-window rounded-xl p-1.5 z-50">
              <button
                type="button"
                onClick={() => {
                  setPowerOpen(false);
                  onClose();
                  onLock();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/[0.08] text-xs text-slate-200 text-left transition-colors"
              >
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>Lock Screen</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPowerOpen(false);
                  onClose();
                  onSleepToggle();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/[0.08] text-xs text-slate-200 text-left transition-colors"
              >
                <Moon className="w-3.5 h-3.5 text-slate-400" />
                <span>Toggle Night Light</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPowerOpen(false);
                  onClose();
                  onResetDesktop();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/[0.08] text-xs text-slate-200 text-left transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                <span>Reset Workspace</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
