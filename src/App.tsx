import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppIcon } from './components/AppIcon';
import { LockScreen } from './components/LockScreen';
import { NotificationCalendar } from './components/NotificationCalendar';
import { QuickSettings } from './components/QuickSettings';
import { StartMenu } from './components/StartMenu';
import { Taskbar } from './components/Taskbar';
import { WindowFrame } from './components/WindowFrame';
import { FileExplorerApp } from './components/apps/FileExplorerApp';
import { NocturneStudioApp } from './components/apps/NocturneStudioApp';
import { TerminalApp } from './components/apps/TerminalApp';
import {
  CalculatorApp,
  FocusTimerApp,
  QuickNotesApp,
} from './components/apps/UtilityApps';
import {
  ACCENT_THEMES,
  GITHUB_RELEASES_URL,
  INITIAL_NOTIFICATIONS,
  SHELL_APPS,
  WALLPAPERS,
} from './data/shellData';
import {
  AppId,
  DesktopNotification,
  ShellPreferences,
  WindowInstance,
} from './types/shell';

const DEFAULT_PREFS: ShellPreferences = {
  wallpaperId: 'obsidian-waves',
  floatingDock: true,
  centerTaskbar: true,
  glassOpacity: 86,
  accent: 'ice',
  showDesktopIcons: true,
  nightLight: false,
  focusAssist: false,
  wifiEnabled: true,
  bluetoothEnabled: true,
  brightness: 100,
  volume: 64,
};

const INITIAL_WINDOWS: WindowInstance[] = [
  {
    id: 'studio',
    title: 'Nocturne Studio',
    isOpen: true,
    isMinimized: false,
    isMaximized: false,
    zIndex: 12,
    x: 160,
    y: 44,
    width: 820,
    height: 540,
  },
];

const DESKTOP_SHORTCUTS: { id: AppId; label: string }[] = [
  { id: 'studio', label: 'Nocturne Studio' },
  { id: 'installer', label: 'Get .exe Installer' },
  { id: 'explorer', label: 'File Explorer' },
  { id: 'terminal', label: 'Terminal' },
  { id: 'notes', label: 'Quick Notes' },
];

export default function App() {
  const [prefs, setPrefs] = useState<ShellPreferences>(() => {
    try {
      const saved = localStorage.getItem('nocturne_prefs');
      return saved ? { ...DEFAULT_PREFS, ...JSON.parse(saved) } : DEFAULT_PREFS;
    } catch {
      return DEFAULT_PREFS;
    }
  });

  const [windows, setWindows] = useState<WindowInstance[]>(INITIAL_WINDOWS);
  const [topZ, setTopZ] = useState(14);
  const [activeWindowId, setActiveWindowId] = useState<AppId | null>('studio');
  const [selectedDesktopIcon, setSelectedDesktopIcon] = useState<AppId | null>(null);

  const [startOpen, setStartOpen] = useState(false);
  const [startFocusSearch, setStartFocusSearch] = useState(false);
  const [quickSettingsOpen, setQuickSettingsOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [locked, setLocked] = useState(false);

  const [notifications, setNotifications] = useState<DesktopNotification[]>(
    INITIAL_NOTIFICATIONS,
  );
  const [now, setNow] = useState(() => new Date());

  const [contextMenu, setContextMenu] = useState<{
    open: boolean;
    x: number;
    y: number;
  }>({ open: false, x: 0, y: 0 });

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.code === 'Space') {
        e.preventDefault();
        setQuickSettingsOpen(false);
        setCalendarOpen(false);
        setContextMenu({ open: false, x: 0, y: 0 });
        setStartFocusSearch(true);
        setStartOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setStartOpen(false);
        setQuickSettingsOpen(false);
        setCalendarOpen(false);
        setContextMenu({ open: false, x: 0, y: 0 });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const updatePrefs = useCallback((patch: Partial<ShellPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem('nocturne_prefs', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const currentWallpaper = useMemo(
    () => WALLPAPERS.find((w) => w.id === prefs.wallpaperId) ?? WALLPAPERS[0],
    [prefs.wallpaperId],
  );

  const currentAccent = useMemo(
    () => ACCENT_THEMES.find((a) => a.key === prefs.accent) ?? ACCENT_THEMES[0],
    [prefs.accent],
  );

  const focusWindow = useCallback(
    (id: AppId) => {
      setTopZ((z) => {
        const nextZ = z + 1;
        setWindows((prev) =>
          prev.map((w) =>
            w.id === id ? { ...w, zIndex: nextZ, isMinimized: false } : w,
          ),
        );
        return nextZ;
      });
      setActiveWindowId(id);
    },
    [],
  );

  const openApp = useCallback(
    (id: AppId) => {
      if (id === 'store') {
        window.open(GITHUB_RELEASES_URL, '_blank', 'noopener,noreferrer');
        return;
      }

      const appMeta = SHELL_APPS.find((a) => a.id === id);
      setWindows((prev) => {
        const existing = prev.find((w) => w.id === id);
        const nextZ = topZ + 1;
        setTopZ(nextZ);
        setActiveWindowId(id);

        if (existing) {
          return prev.map((w) =>
            w.id === id
              ? { ...w, isOpen: true, isMinimized: false, zIndex: nextZ }
              : w,
          );
        }

        const offset = (prev.length % 5) * 28;
        const sizeMap: Partial<Record<AppId, { w: number; h: number }>> = {
          calc: { w: 320, h: 460 },
          clock: { w: 360, h: 320 },
          notes: { w: 460, h: 420 },
          terminal: { w: 680, h: 440 },
          explorer: { w: 800, h: 520 },
        };
        const dims = sizeMap[id] ?? { w: 820, h: 540 };

        return [
          ...prev,
          {
            id,
            title: appMeta?.name ?? 'Window',
            isOpen: true,
            isMinimized: false,
            isMaximized: false,
            zIndex: nextZ,
            x: Math.max(40, 120 + offset),
            y: Math.max(32, 48 + offset),
            width: dims.w,
            height: dims.h,
          },
        ];
      });
    },
    [topZ],
  );

  const handleTaskbarAppClick = useCallback(
    (id: AppId) => {
      const existing = windows.find((w) => w.id === id && w.isOpen);
      if (!existing) {
        openApp(id);
        return;
      }
      if (existing.isMinimized) {
        focusWindow(id);
      } else if (activeWindowId === id) {
        setWindows((prev) =>
          prev.map((w) => (w.id === id ? { ...w, isMinimized: true } : w)),
        );
        setActiveWindowId(null);
      } else {
        focusWindow(id);
      }
    },
    [activeWindowId, focusWindow, openApp, windows],
  );

  const closeWindow = useCallback((id: AppId) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, isOpen: false } : w)),
    );
    setActiveWindowId((curr) => (curr === id ? null : curr));
  }, []);

  const minimizeWindow = useCallback((id: AppId) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, isMinimized: true } : w)),
    );
    setActiveWindowId((curr) => (curr === id ? null : curr));
  }, []);

  const toggleMaximizeWindow = useCallback((id: AppId) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, isMaximized: !w.isMaximized } : w)),
    );
  }, []);

  const moveWindow = useCallback((id: AppId, x: number, y: number) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, x, y } : w)),
    );
  }, []);

  const minimizeAllWindows = useCallback(() => {
    setWindows((prev) => prev.map((w) => ({ ...w, isMinimized: true })));
    setActiveWindowId(null);
    setStartOpen(false);
    setQuickSettingsOpen(false);
    setCalendarOpen(false);
  }, []);

  const resetDesktop = useCallback(() => {
    updatePrefs(DEFAULT_PREFS);
    setWindows(INITIAL_WINDOWS);
    setActiveWindowId('studio');
    setNotifications(INITIAL_NOTIFICATIONS);
  }, [updatePrefs]);

  const closeAllOverlays = () => {
    setStartOpen(false);
    setQuickSettingsOpen(false);
    setCalendarOpen(false);
    setContextMenu({ open: false, x: 0, y: 0 });
    setSelectedDesktopIcon(null);
  };

  const handleDesktopContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    setStartOpen(false);
    setQuickSettingsOpen(false);
    setCalendarOpen(false);
    const x = Math.min(e.clientX, window.innerWidth - 220);
    const y = Math.min(e.clientY, window.innerHeight - 220);
    setContextMenu({ open: true, x, y });
  };

  const renderWindowContent = (win: WindowInstance) => {
    switch (win.id) {
      case 'studio':
      case 'settings':
      case 'photos':
        return (
          <NocturneStudioApp
            initialTab="appearance"
            prefs={prefs}
            accentHex={currentAccent.hex}
            onUpdatePrefs={updatePrefs}
          />
        );
      case 'taskmgr':
        return (
          <NocturneStudioApp
            initialTab="safety"
            prefs={prefs}
            accentHex={currentAccent.hex}
            onUpdatePrefs={updatePrefs}
          />
        );
      case 'installer':
        return (
          <NocturneStudioApp
            initialTab="installer"
            prefs={prefs}
            accentHex={currentAccent.hex}
            onUpdatePrefs={updatePrefs}
          />
        );
      case 'explorer':
        return <FileExplorerApp accentHex={currentAccent.hex} />;
      case 'terminal':
        return (
          <TerminalApp
            onOpenApp={openApp}
            onLock={() => setLocked(true)}
          />
        );
      case 'notes':
        return <QuickNotesApp />;
      case 'calc':
        return <CalculatorApp accentHex={currentAccent.hex} />;
      case 'clock':
        return <FocusTimerApp accentHex={currentAccent.hex} />;
      case 'edge':
        return (
          <div className="p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-white">
              Nocturne Shell Repository & Release Artifacts
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
              Compiled native Windows executables (NocturneShell-Setup.exe and NocturneShell.exe) are built cleanly on GitHub Actions using MSVC C++20 and NSIS.
            </p>
            <a
              href={GITHUB_RELEASES_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center px-4 py-2 rounded-xl text-xs font-semibold text-[#090B0F]"
              style={{ backgroundColor: currentAccent.hex }}
            >
              Open GitHub Releases
            </a>
          </div>
        );
      default:
        return null;
    }
  };

  const cycleWallpaper = () => {
    const idx = WALLPAPERS.findIndex((w) => w.id === prefs.wallpaperId);
    const next = WALLPAPERS[(idx + 1) % WALLPAPERS.length];
    updatePrefs({ wallpaperId: next.id });
  };

  return (
    <div
      className="relative w-screen h-screen overflow-hidden select-none"
      style={{ background: currentWallpaper.fallbackGradient }}
      onClick={closeAllOverlays}
      onContextMenu={handleDesktopContextMenu}
    >
      {/* Wallpaper Canvas */}
      <img
        src={currentWallpaper.src}
        alt={currentWallpaper.name}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover transition-opacity duration-300 pointer-events-none"
      />

      {/* Subtle Ambient Vignette for Crisp Contrast */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(9,11,15,0.08) 0%, rgba(9,11,15,0.48) 100%)',
        }}
      />

      {/* Desktop Shortcuts Grid */}
      {prefs.showDesktopIcons && (
        <div
          className="relative z-10 p-4 flex flex-col flex-wrap content-start gap-2 h-[calc(100vh-80px)] w-fit"
          onClick={(e) => e.stopPropagation()}
        >
          {DESKTOP_SHORTCUTS.map((item) => {
            const selected = selectedDesktopIcon === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedDesktopIcon(item.id)}
                onDoubleClick={() => openApp(item.id)}
                className={`w-[88px] py-2.5 px-1.5 rounded-xl flex flex-col items-center gap-1.5 text-center transition-colors border ${
                  selected
                    ? 'bg-white/[0.12] border-white/[0.18]'
                    : 'border-transparent hover:bg-white/[0.06]'
                }`}
              >
                <AppIcon id={item.id} accentHex={currentAccent.hex} size="lg" />
                <span className="text-[11.5px] font-medium text-slate-100 leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] line-clamp-2">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Open Application Windows */}
      {windows.map((win) => (
        <WindowFrame
          key={win.id}
          win={win}
          isActive={activeWindowId === win.id}
          accentHex={currentAccent.hex}
          floatingDock={prefs.floatingDock}
          onFocus={focusWindow}
          onClose={closeWindow}
          onMinimize={minimizeWindow}
          onToggleMaximize={toggleMaximizeWindow}
          onMove={moveWindow}
        >
          {renderWindowContent(win)}
        </WindowFrame>
      ))}

      {/* Desktop Right-Click Context Menu */}
      {contextMenu.open && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
          className="fixed z-50 w-52 mica-window rounded-xl p-1.5 text-xs text-slate-200"
        >
          <button
            type="button"
            onClick={() => {
              openApp('studio');
              setContextMenu({ open: false, x: 0, y: 0 });
            }}
            className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.08] transition-colors"
          >
            Personalize Nocturne
          </button>
          <button
            type="button"
            onClick={() => {
              openApp('installer');
              setContextMenu({ open: false, x: 0, y: 0 });
            }}
            className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.08] transition-colors"
          >
            Download Windows .exe
          </button>
          <button
            type="button"
            onClick={() => {
              openApp('terminal');
              setContextMenu({ open: false, x: 0, y: 0 });
            }}
            className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.08] transition-colors"
          >
            Open Terminal
          </button>
          <div className="my-1 border-t border-white/[0.07]" />
          <button
            type="button"
            onClick={() => {
              cycleWallpaper();
              setContextMenu({ open: false, x: 0, y: 0 });
            }}
            className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.08] transition-colors"
          >
            Next Dark Wallpaper
          </button>
          <button
            type="button"
            onClick={() => {
              updatePrefs({ showDesktopIcons: !prefs.showDesktopIcons });
              setContextMenu({ open: false, x: 0, y: 0 });
            }}
            className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.08] transition-colors"
          >
            {prefs.showDesktopIcons ? 'Hide Desktop Icons' : 'Show Desktop Icons'}
          </button>
          <div className="my-1 border-t border-white/[0.07]" />
          <button
            type="button"
            onClick={() => {
              setLocked(true);
              setContextMenu({ open: false, x: 0, y: 0 });
            }}
            className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.08] transition-colors"
          >
            Lock Screen
          </button>
        </div>
      )}

      {/* Start Menu */}
      <StartMenu
        open={startOpen}
        focusSearch={startFocusSearch}
        prefs={prefs}
        accentHex={currentAccent.hex}
        apps={SHELL_APPS}
        onLaunchApp={openApp}
        onClose={() => setStartOpen(false)}
        onLock={() => setLocked(true)}
        onSleepToggle={() => updatePrefs({ nightLight: !prefs.nightLight })}
        onResetDesktop={resetDesktop}
      />

      {/* Quick Settings Flyout */}
      <QuickSettings
        open={quickSettingsOpen}
        prefs={prefs}
        accentHex={currentAccent.hex}
        onUpdatePrefs={updatePrefs}
        onOpenStudio={() => {
          setQuickSettingsOpen(false);
          openApp('studio');
        }}
      />

      {/* Calendar & Notifications Flyout */}
      <NotificationCalendar
        open={calendarOpen}
        prefs={prefs}
        accentHex={currentAccent.hex}
        now={now}
        notifications={notifications}
        onDismissNotification={(id) =>
          setNotifications((prev) => prev.filter((n) => n.id !== id))
        }
        onClearAll={() => setNotifications([])}
      />

      {/* Taskbar */}
      <div onClick={(e) => e.stopPropagation()}>
        <Taskbar
          prefs={prefs}
          accentHex={currentAccent.hex}
          apps={SHELL_APPS}
          windows={windows}
          activeWindowId={activeWindowId}
          startOpen={startOpen}
          quickSettingsOpen={quickSettingsOpen}
          calendarOpen={calendarOpen}
          now={now}
          notificationCount={notifications.length}
          onToggleStart={(focusSearch = false) => {
            setQuickSettingsOpen(false);
            setCalendarOpen(false);
            setContextMenu({ open: false, x: 0, y: 0 });
            setStartFocusSearch(focusSearch);
            setStartOpen((v) => (focusSearch ? true : !v));
          }}
          onToggleQuickSettings={() => {
            setStartOpen(false);
            setCalendarOpen(false);
            setContextMenu({ open: false, x: 0, y: 0 });
            setQuickSettingsOpen((v) => !v);
          }}
          onToggleCalendar={() => {
            setStartOpen(false);
            setQuickSettingsOpen(false);
            setContextMenu({ open: false, x: 0, y: 0 });
            setCalendarOpen((v) => !v);
          }}
          onAppClick={handleTaskbarAppClick}
          onShowDesktop={minimizeAllWindows}
        />
      </div>

      {/* Brightness & Night Light Screen Filter Overlays */}
      {prefs.nightLight && (
        <div
          className="fixed inset-0 z-45 pointer-events-none transition-opacity duration-300"
          style={{ backgroundColor: 'rgba(255, 166, 77, 0.11)' }}
        />
      )}
      {prefs.brightness < 100 && (
        <div
          className="fixed inset-0 z-45 pointer-events-none transition-opacity duration-150"
          style={{
            backgroundColor: `rgba(0, 0, 0, ${(100 - prefs.brightness) * 0.0085})`,
          }}
        />
      )}

      {/* Lock Screen */}
      <LockScreen
        locked={locked}
        wallpaper={currentWallpaper}
        now={now}
        onUnlock={() => setLocked(false)}
      />
    </div>
  );
}
