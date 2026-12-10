import {
  BatteryCharging,
  ChevronUp,
  Search,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AppId, ShellAppDefinition, ShellPreferences, WindowInstance } from '../types/shell';
import { AppIcon } from './AppIcon';

interface TaskbarProps {
  prefs: ShellPreferences;
  accentHex: string;
  apps: ShellAppDefinition[];
  windows: WindowInstance[];
  activeWindowId: AppId | null;
  startOpen: boolean;
  quickSettingsOpen: boolean;
  calendarOpen: boolean;
  now: Date;
  notificationCount: number;
  onToggleStart: (focusSearch?: boolean) => void;
  onToggleQuickSettings: () => void;
  onToggleCalendar: () => void;
  onAppClick: (id: AppId) => void;
  onShowDesktop: () => void;
}

export function Taskbar({
  prefs,
  accentHex,
  apps,
  windows,
  activeWindowId,
  startOpen,
  quickSettingsOpen,
  calendarOpen,
  now,
  notificationCount,
  onToggleStart,
  onToggleQuickSettings,
  onToggleCalendar,
  onAppClick,
  onShowDesktop,
}: TaskbarProps) {
  const taskbarApps = apps.filter(
    (app) => app.onTaskbar || windows.some((w) => w.id === app.id && w.isOpen),
  );

  const timeString = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const dateString = now.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const surfaceOpacity = Math.min(0.96, Math.max(0.6, prefs.glassOpacity / 100));

  return (
    <div
      className={`fixed z-40 transition-all duration-200 ${
        prefs.floatingDock
          ? 'bottom-3 left-1/2 -translate-x-1/2 w-[min(96vw,1080px)] rounded-2xl'
          : 'bottom-0 left-0 right-0 w-full rounded-none border-x-0 border-b-0'
      }`}
      style={{
        backgroundColor: `rgba(12, 14, 20, ${surfaceOpacity})`,
        backdropFilter: 'blur(28px) saturate(145%)',
        WebkitBackdropFilter: 'blur(28px) saturate(145%)',
        border: '1px solid rgba(255, 255, 255, 0.085)',
        boxShadow: prefs.floatingDock
          ? '0 20px 50px rgba(0, 0, 0, 0.65)'
          : '0 -8px 32px rgba(0, 0, 0, 0.45)',
      }}
    >
      <div className="h-[52px] px-2.5 flex items-center justify-between gap-3">
        {/* Left spacer when centered so dock stays balanced */}
        {prefs.centerTaskbar && (
          <div className="hidden md:flex items-center gap-2 min-w-[140px] pl-2 text-xs text-slate-400">
            <span className="font-display font-medium text-slate-300 tracking-tight whitespace-nowrap">
              Nocturne 11
            </span>
          </div>
        )}

        {/* Primary Launchers */}
        <div
          className={`flex items-center gap-1.5 overflow-x-auto no-scrollbar ${
            prefs.centerTaskbar ? 'mx-auto md:mx-0' : ''
          }`}
        >
          {/* Start Button */}
          <button
            type="button"
            onClick={() => onToggleStart(false)}
            aria-label="Open Start Menu"
            title="Start (Alt + Space)"
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 ${
              startOpen ? 'bg-white/12' : 'hover:bg-white/[0.07]'
            }`}
          >
            <div className="grid grid-cols-2 gap-[2.5px]">
              {[0, 1, 2, 3].map((pane) => (
                <span
                  key={pane}
                  className="w-[6.5px] h-[6.5px] rounded-[1.5px] transition-colors duration-150"
                  style={{
                    backgroundColor: startOpen ? accentHex : '#E2E8F0',
                  }}
                />
              ))}
            </div>
          </button>

          {/* Search Trigger */}
          <button
            type="button"
            onClick={() => onToggleStart(true)}
            title="Search apps and files"
            className="hidden sm:flex items-center gap-2 h-9 px-3 rounded-xl bg-white/[0.045] hover:bg-white/[0.08] border border-white/[0.07] text-xs text-slate-400 hover:text-slate-200 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
          >
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span>Search</span>
          </button>

          <div className="h-5 w-px bg-white/[0.08] mx-0.5 shrink-0" aria-hidden="true" />

          {/* Pinned & Running Applications */}
          {taskbarApps.map((app) => {
            const win = windows.find((w) => w.id === app.id);
            const isOpen = Boolean(win?.isOpen);
            const isActive = isOpen && !win?.isMinimized && activeWindowId === app.id;

            return (
              <button
                key={app.id}
                type="button"
                onClick={() => onAppClick(app.id)}
                title={app.name}
                className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-colors duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 ${
                  isActive
                    ? 'bg-white/[0.11]'
                    : isOpen
                      ? 'bg-white/[0.055] hover:bg-white/[0.09]'
                      : 'hover:bg-white/[0.07]'
                }`}
              >
                <AppIcon id={app.id} accentHex={accentHex} size="md" />
                {isOpen && (
                  <span
                    className="absolute bottom-[3px] h-[2.5px] rounded-full transition-all duration-150"
                    style={{
                      width: isActive ? '16px' : '6px',
                      backgroundColor: isActive ? accentHex : 'rgba(226, 232, 240, 0.6)',
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Right System Tray */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleQuickSettings}
            title="Quick Settings"
            className={`hidden sm:flex items-center gap-2.5 h-9 px-2.5 rounded-xl transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 ${
              quickSettingsOpen ? 'bg-white/12 text-white' : 'hover:bg-white/[0.07] text-slate-300'
            }`}
          >
            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
            {prefs.wifiEnabled ? (
              <Wifi className="w-3.5 h-3.5" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-slate-500" />
            )}
            {prefs.volume > 0 ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-slate-500" />
            )}
            <BatteryCharging className="w-3.5 h-3.5 text-slate-300" />
          </button>

          <button
            type="button"
            onClick={onToggleCalendar}
            title="Calendar & Notifications"
            className={`h-9 px-2.5 rounded-xl flex items-center gap-2.5 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 ${
              calendarOpen ? 'bg-white/12' : 'hover:bg-white/[0.07]'
            }`}
          >
            <div className="text-right leading-tight">
              <div className="text-[12px] font-mono-tabular font-medium text-slate-100">
                {timeString}
              </div>
              <div className="text-[10.5px] font-mono-tabular text-slate-400">
                {dateString}
              </div>
            </div>
            {notificationCount > 0 && (
              <span
                className="w-5 h-5 rounded-md text-[10.5px] font-mono-tabular font-medium flex items-center justify-center border border-white/10"
                style={{ backgroundColor: 'rgba(255,255,255,0.06)', color: accentHex }}
              >
                {notificationCount}
              </span>
            )}
          </button>

          {/* Windows 11 Show Desktop edge sliver */}
          <button
            type="button"
            onClick={onShowDesktop}
            title="Minimize all windows (Show desktop)"
            aria-label="Show desktop"
            className="w-2 h-7 ml-0.5 rounded-sm border-l border-white/[0.12] hover:bg-white/[0.12] transition-colors shrink-0"
          />
        </div>
      </div>
    </div>
  );
}
