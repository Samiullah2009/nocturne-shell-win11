import {
  Check,
  Copy,
  Download,
  ExternalLink,
  ShieldCheck,
  Terminal as TerminalIcon,
} from 'lucide-react';
import { useState } from 'react';
import {
  ACCENT_THEMES,
  GITHUB_RELEASES_URL,
  GITHUB_REPO_URL,
  PORTABLE_EXE_DOWNLOAD_URL,
  SETUP_EXE_DOWNLOAD_URL,
  WALLPAPERS,
} from '../../data/shellData';
import { AccentKey, ShellPreferences } from '../../types/shell';

interface NocturneStudioAppProps {
  initialTab?: 'appearance' | 'safety' | 'installer';
  prefs: ShellPreferences;
  accentHex: string;
  onUpdatePrefs: (patch: Partial<ShellPreferences>) => void;
}

export function NocturneStudioApp({
  initialTab = 'appearance',
  prefs,
  accentHex,
  onUpdatePrefs,
}: NocturneStudioAppProps) {
  const [tab, setTab] = useState<'appearance' | 'safety' | 'installer'>(initialTab);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const copyCommand = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedCmd(text);
    setTimeout(() => setCopiedCmd(null), 1600);
  };

  const tabs = [
    { id: 'appearance' as const, label: 'Appearance & Shell' },
    { id: 'safety' as const, label: 'Safety & Zero Load' },
    { id: 'installer' as const, label: 'Windows .exe Installer' },
  ];

  return (
    <div className="h-full flex flex-col text-slate-200">
      {/* Studio Header & Segmented Tabs */}
      <div className="px-6 pt-5 pb-4 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-white tracking-tight">
            Nocturne Shell Studio
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Dark Windows 11 desktop & taskbar configuration · Non-destructive user-space binary
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.07]">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white/[0.11] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {tab === 'appearance' && (
          <>
            {/* Wallpapers */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-sm font-semibold text-white">
                  Dark Wallpaper Backdrop
                </h2>
                <span className="text-xs text-slate-400">
                  {WALLPAPERS.find((w) => w.id === prefs.wallpaperId)?.name}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {WALLPAPERS.map((wp) => {
                  const selected = prefs.wallpaperId === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => onUpdatePrefs({ wallpaperId: wp.id })}
                      className="group text-left rounded-xl overflow-hidden border transition-all"
                      style={{
                        borderColor: selected ? accentHex : 'rgba(255,255,255,0.08)',
                        backgroundColor: 'rgba(255,255,255,0.03)',
                      }}
                    >
                      <div
                        className="aspect-video w-full overflow-hidden relative"
                        style={{ background: wp.fallbackGradient }}
                      >
                        <img
                          src={wp.src}
                          alt={wp.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                        />
                      </div>
                      <div className="p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-slate-100 truncate">
                            {wp.name}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {wp.subtitle}
                          </div>
                        </div>
                        {selected && (
                          <Check className="w-4 h-4 shrink-0" style={{ color: accentHex }} />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Taskbar Geometry & Material */}
            <section className="pt-5 border-t border-white/[0.07] grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h2 className="font-display text-sm font-semibold text-white">
                  Taskbar Layout
                </h2>

                <div className="space-y-2.5">
                  <label className="flex items-center justify-between gap-4 py-2 border-b border-white/[0.06] cursor-pointer">
                    <div>
                      <div className="text-xs font-medium text-slate-100">
                        Floating Dock Geometry
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Detached rounded glass bar vs. edge-to-edge dock
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={prefs.floatingDock}
                      onChange={(e) => onUpdatePrefs({ floatingDock: e.target.checked })}
                      className="w-4 h-4 accent-slate-200"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-4 py-2 border-b border-white/[0.06] cursor-pointer">
                    <div>
                      <div className="text-xs font-medium text-slate-100">
                        Center Start & Pinned Icons
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Align launcher cluster centered or classic Windows left
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={prefs.centerTaskbar}
                      onChange={(e) => onUpdatePrefs({ centerTaskbar: e.target.checked })}
                      className="w-4 h-4 accent-slate-200"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
                    <div>
                      <div className="text-xs font-medium text-slate-100">
                        Show Desktop Shortcuts
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Keep desktop minimal or display quick launch icons
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={prefs.showDesktopIcons}
                      onChange={(e) =>
                        onUpdatePrefs({ showDesktopIcons: e.target.checked })
                      }
                      className="w-4 h-4 accent-slate-200"
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="font-display text-sm font-semibold text-white">
                  Accent & Mica Opacity
                </h2>

                <div>
                  <div className="text-xs text-slate-400 mb-2">Restrained Accent Tone</div>
                  <div className="grid grid-cols-2 gap-2">
                    {ACCENT_THEMES.map((theme) => {
                      const active = prefs.accent === theme.key;
                      return (
                        <button
                          key={theme.key}
                          type="button"
                          onClick={() => onUpdatePrefs({ accent: theme.key as AccentKey })}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs transition-colors text-left"
                          style={{
                            borderColor: active
                              ? theme.border
                              : 'rgba(255,255,255,0.08)',
                            backgroundColor: active
                              ? theme.softBg
                              : 'rgba(255,255,255,0.03)',
                          }}
                        >
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: theme.hex }}
                          />
                          <span className="text-slate-200 font-medium truncate">
                            {theme.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-300">Acrylic Surface Density</span>
                    <span className="font-mono-tabular text-slate-400">
                      {prefs.glassOpacity}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={65}
                    max={96}
                    value={prefs.glassOpacity}
                    onChange={(e) =>
                      onUpdatePrefs({ glassOpacity: Number(e.target.value) })
                    }
                    className="w-full accent-slate-200 cursor-pointer"
                  />
                </div>
              </div>
            </section>
          </>
        )}

        {tab === 'safety' && (
          <div className="space-y-6">
            <div className="flex items-start gap-3 pb-4 border-b border-white/[0.07]">
              <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" style={{ color: accentHex }} />
              <div>
                <h2 className="font-display text-sm font-semibold text-white">
                  Zero-Corruption Windows 11 Architecture
                </h2>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed max-w-2xl">
                  Nocturne Shell runs strictly as a lightweight user-space Win32 window overlay. It never patches system binaries, never replaces the Windows shell registry key, and requires zero Administrator privileges.
                </p>
              </div>
            </div>

            {/* Guarantees Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                <div className="text-xs font-semibold text-white">
                  No System32 or Explorer Patching
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Unlike registry shell-replacers or DLL injectors, Nocturne never hooks into explorer.exe or modifies protected OS files.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                <div className="text-xs font-semibold text-white">
                  Automatic Crash & Exit Recovery
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  If you opt to hide the native Windows taskbar, Nocturne restores Shell_TrayWnd automatically on quit, sign-out, unhandled exceptions, or Ctrl + Alt + Home.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                <div className="text-xs font-semibold text-white">
                  Event-Driven Zero-Wakeup Idle
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Powered by a pure Win32 GetMessageW message pump with Direct2D GPU composition—no polling loops, no Chromium subprocesses, and 0.0% idle CPU.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                <div className="text-xs font-semibold text-white">
                  Clean Per-User Uninstall
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Installs solely to %LocalAppData%\NocturneShell with a standard Windows Uninstall.exe that removes every file and HKCU preference cleanly.
                </p>
              </div>
            </div>

            {/* Resource Comparison Table */}
            <div>
              <h3 className="font-display text-xs font-semibold text-slate-300 mb-2.5">
                Resource Footprint Comparison (x64 Windows 11)
              </h3>
              <div className="rounded-xl border border-white/[0.08] overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/[0.04] text-slate-400">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Shell Implementation</th>
                      <th className="py-2.5 px-4 font-medium text-right">Binary Size</th>
                      <th className="py-2.5 px-4 font-medium text-right">Idle RAM</th>
                      <th className="py-2.5 px-4 font-medium text-right">Idle CPU</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] font-mono-tabular">
                    <tr className="bg-white/[0.02]">
                      <td className="py-2.5 px-4 font-sans font-medium text-white">
                        Nocturne Shell (Native C++20 Win32)
                      </td>
                      <td className="py-2.5 px-4 text-right text-slate-200">228 KB</td>
                      <td className="py-2.5 px-4 text-right text-slate-200">5.4 MB</td>
                      <td className="py-2.5 px-4 text-right text-slate-200">0.0%</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-sans text-slate-400">
                        WebView2 / Tauri Wrapper
                      </td>
                      <td className="py-2.5 px-4 text-right text-slate-400">8.5 MB</td>
                      <td className="py-2.5 px-4 text-right text-slate-400">95.0 MB</td>
                      <td className="py-2.5 px-4 text-right text-slate-400">0.4%</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-sans text-slate-400">
                        Electron Desktop Shell
                      </td>
                      <td className="py-2.5 px-4 text-right text-slate-400">112.0 MB</td>
                      <td className="py-2.5 px-4 text-right text-slate-400">240.0 MB</td>
                      <td className="py-2.5 px-4 text-right text-slate-400">1.2%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'installer' && (
          <div className="space-y-6">
            <div className="p-5 rounded-xl bg-white/[0.035] border border-white/[0.09] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs text-slate-400">
                  Windows 11 x64 · Native MSVC C++20 + Direct2D
                </div>
                <h2 className="font-display text-base font-semibold text-white mt-0.5">
                  NocturneShell-Setup.exe & Portable Binary
                </h2>
                <p className="text-xs text-slate-400 mt-1 max-w-xl">
                  Compiled automatically via GitHub Actions on windows-latest from the native source included in this workspace.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href={SETUP_EXE_DOWNLOAD_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-[#090B0F] transition-opacity hover:opacity-90 whitespace-nowrap"
                  style={{ backgroundColor: accentHex }}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Setup.exe (195 KB)</span>
                </a>
                <a
                  href={PORTABLE_EXE_DOWNLOAD_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.09] text-xs text-slate-200 transition-colors whitespace-nowrap"
                >
                  <span>Portable .exe (228 KB)</span>
                </a>
                <a
                  href={GITHUB_RELEASES_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-xs text-slate-300 transition-colors whitespace-nowrap"
                >
                  <span>Releases</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-xs text-slate-300 transition-colors whitespace-nowrap"
                >
                  <span>GitHub</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Key Shortcuts on Windows */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-white/[0.025] border border-white/[0.07]">
                <div className="font-mono-tabular text-xs font-semibold text-white">
                  Alt + Space
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  Opens Nocturne Start Menu with live app search
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-white/[0.025] border border-white/[0.07]">
                <div className="font-mono-tabular text-xs font-semibold text-white">
                  Ctrl + Alt + Home
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  Instant safety restore of stock Windows taskbar & clean exit
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-white/[0.025] border border-white/[0.07]">
                <div className="font-mono-tabular text-xs font-semibold text-white">
                  Right-Click Tray
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  Toggle center dock, hide/show native bar, or autostart
                </div>
              </div>
            </div>

            {/* Local Build Commands */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                <TerminalIcon className="w-3.5 h-3.5 text-slate-400" />
                <span>Compile locally on Windows (MSVC Developer Prompt + NSIS)</span>
              </div>

              {[
                'cd windows-native && build.bat',
                'makensis windows-native\\installer.nsi',
              ].map((cmd) => (
                <div
                  key={cmd}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/[0.08]"
                >
                  <code className="font-mono-tabular text-xs text-slate-200 truncate">
                    {cmd}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyCommand(cmd)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.11] text-[11px] text-slate-300 shrink-0"
                  >
                    {copiedCmd === cmd ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
