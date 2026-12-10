import {
  AccentTheme,
  DesktopNotification,
  ShellAppDefinition,
  WallpaperOption,
} from '../types/shell';

export const GITHUB_REPO_OWNER = 'Samiullah2009';
export const GITHUB_REPO_NAME = 'nocturne-shell-win11';
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}`;
export const GITHUB_RELEASES_URL = `${GITHUB_REPO_URL}/releases`;
export const SETUP_EXE_DOWNLOAD_URL = `${GITHUB_REPO_URL}/releases/latest/download/NocturneShell-Setup.exe`;
export const PORTABLE_EXE_DOWNLOAD_URL = `${GITHUB_REPO_URL}/releases/latest/download/NocturneShell.exe`;

export const PROFILE_AVATAR_URL =
  '/src/assets/images/avatar_profile_dark_1796894435825.jpg';

export const WALLPAPERS: WallpaperOption[] = [
  {
    id: 'obsidian-waves',
    name: 'Obsidian Silk',
    subtitle: 'Architectural dark fold study',
    src: '/src/assets/images/wallpaper_obsidian_waves_1796894435511.jpg',
    fallbackGradient:
      'radial-gradient(circle at 75% 25%, #1e2634 0%, #0d1017 55%, #07080b 100%)',
  },
  {
    id: 'basalt-horizon',
    name: 'Basalt Mist',
    subtitle: 'Nocturnal volcanic ridge',
    src: '/src/assets/images/wallpaper_basalt_horizon_1796894436560.jpg',
    fallbackGradient:
      'linear-gradient(160deg, #121720 0%, #1a212d 45%, #0a0c10 100%)',
  },
  {
    id: 'graphite-monolith',
    name: 'Graphite Monolith',
    subtitle: 'Minimalist concrete shadow plane',
    src: '/src/assets/images/wallpaper_graphite_monolith_1796894434753.jpg',
    fallbackGradient:
      'linear-gradient(145deg, #1b1b1d 0%, #111215 60%, #09090b 100%)',
  },
];

export const ACCENT_THEMES: AccentTheme[] = [
  {
    key: 'ice',
    label: 'Obsidian Ice',
    hex: '#7AA2F7',
    softBg: 'rgba(122, 162, 247, 0.14)',
    border: 'rgba(122, 162, 247, 0.36)',
  },
  {
    key: 'silver',
    label: 'Silver Quartz',
    hex: '#CBD5E1',
    softBg: 'rgba(203, 213, 225, 0.13)',
    border: 'rgba(203, 213, 225, 0.34)',
  },
  {
    key: 'amber',
    label: 'Warm Amber',
    hex: '#E0AF68',
    softBg: 'rgba(224, 175, 104, 0.14)',
    border: 'rgba(224, 175, 104, 0.35)',
  },
  {
    key: 'sage',
    label: 'Moss Slate',
    hex: '#73DACA',
    softBg: 'rgba(115, 218, 202, 0.13)',
    border: 'rgba(115, 218, 202, 0.34)',
  },
];

export const SHELL_APPS: ShellAppDefinition[] = [
  {
    id: 'studio',
    name: 'Nocturne Studio',
    category: 'System',
    pinned: true,
    onTaskbar: true,
    description: 'Customize dark taskbar, Start menu, and safety guards',
  },
  {
    id: 'explorer',
    name: 'File Explorer',
    category: 'System',
    pinned: true,
    onTaskbar: true,
    description: 'Browse folders and native Win32 C++20 source files',
  },
  {
    id: 'terminal',
    name: 'Terminal',
    category: 'Developer',
    pinned: true,
    onTaskbar: true,
    description: 'Windows Terminal dark shell and diagnostics',
  },
  {
    id: 'installer',
    name: 'Get .exe Installer',
    category: 'System',
    pinned: true,
    onTaskbar: true,
    description: 'Download NocturneShell-Setup.exe & portable x64 binary',
  },
  {
    id: 'notes',
    name: 'Quick Notes',
    category: 'Productivity',
    pinned: true,
    onTaskbar: false,
    description: 'Minimalist dark scratchpad saved locally',
  },
  {
    id: 'settings',
    name: 'Windows Settings',
    category: 'System',
    pinned: true,
    onTaskbar: false,
    description: 'Display, personalization, and shell preferences',
  },
  {
    id: 'taskmgr',
    name: 'Resource Monitor',
    category: 'System',
    pinned: true,
    onTaskbar: false,
    description: 'Zero-load idle footprint & memory comparison',
  },
  {
    id: 'edge',
    name: 'Browser',
    category: 'Utilities',
    pinned: true,
    onTaskbar: false,
    description: 'Minimalist dark workspace preview',
  },
  {
    id: 'calc',
    name: 'Calculator',
    category: 'Utilities',
    pinned: true,
    onTaskbar: false,
    description: 'Precision tabular arithmetic utility',
  },
  {
    id: 'photos',
    name: 'Wallpapers',
    category: 'Utilities',
    pinned: true,
    onTaskbar: false,
    description: 'Curated obsidian desktop backdrops',
  },
  {
    id: 'clock',
    name: 'Focus Timer',
    category: 'Productivity',
    pinned: true,
    onTaskbar: false,
    description: 'Distraction-free focus session timer',
  },
  {
    id: 'store',
    name: 'GitHub Releases',
    category: 'Developer',
    pinned: true,
    onTaskbar: false,
    description: 'Open compiled Windows .exe artifacts',
  },
];

export const INITIAL_NOTIFICATIONS: DesktopNotification[] = [
  {
    id: 'n1',
    title: 'Non-Destructive Shell Guard Active',
    source: 'Nocturne Safety',
    time: 'Just now',
    body: 'Runs strictly in user space (%LocalAppData%). Zero System32 or HKLM shell edits.',
  },
  {
    id: 'n2',
    title: 'Event-Driven Idle Loop',
    source: 'Resource Monitor',
    time: '2m ago',
    body: 'Native Win32 GetMessageW loop consumes 0.0% CPU at rest and ~5.4 MB RAM.',
  },
  {
    id: 'n3',
    title: 'Emergency Restore Shortcut',
    source: 'System Tray',
    time: '5m ago',
    body: 'Press Ctrl + Alt + Home anytime on Windows to restore stock Explorer instantly.',
  },
];

export interface ExplorerItem {
  id: string;
  folder: 'Desktop' | 'Documents' | 'Downloads' | 'Nocturne Source';
  name: string;
  kind: string;
  size: string;
  modified: string;
  previewContent?: string;
}

export const EXPLORER_ITEMS: ExplorerItem[] = [
  {
    id: 'f1',
    folder: 'Downloads',
    name: 'NocturneShell-Setup.exe',
    kind: 'Windows Installer (NSIS)',
    size: '195 KB',
    modified: 'Today',
    previewContent: `Per-user Windows 11 Installer Package\nInstall path: %LocalAppData%\\NocturneShell\\\nAdmin UAC required: No (User-Space)\nIncludes full Uninstall.exe + Start Menu shortcuts.\n\nDirect Download:\n${SETUP_EXE_DOWNLOAD_URL}`,
  },
  {
    id: 'f2',
    folder: 'Downloads',
    name: 'NocturneShell.exe',
    kind: 'Portable x64 Executable',
    size: '228 KB',
    modified: 'Today',
    previewContent: `Standalone Native C++20 Win32 + Direct2D Binary\nStatic CRT (/MT) — zero external DLL dependencies.\nIdle CPU: 0.0% (GetMessageW event loop)\nWorking Set RAM: ~5.4 MB\n\nDirect Download:\n${PORTABLE_EXE_DOWNLOAD_URL}`,
  },
  {
    id: 'f3',
    folder: 'Nocturne Source',
    name: 'main.cpp',
    kind: 'C++20 Win32 Source',
    size: '23.4 KB',
    modified: 'Today',
    previewContent: `// Native Windows 11 Dark Acrylic & Direct2D Shell\n// Zero explorer.exe patching, user-space reversible.\n\nSetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);\nSetUnhandledExceptionFilter(CrashSafetyFilter);\n\nDWORD backdrop = DWMSBT_TRANSIENTWINDOW;\nDwmSetWindowAttribute(hwnd, DWMWA_SYSTEMBACKDROP_TYPE, &backdrop, sizeof(backdrop));\n\n// Event-driven message pump: 0.0% CPU while idle\nMSG msg{};\nwhile (GetMessageW(&msg, nullptr, 0, 0) > 0) {\n    TranslateMessage(&msg);\n    DispatchMessageW(&msg);\n}`,
  },
  {
    id: 'f4',
    folder: 'Nocturne Source',
    name: 'installer.nsi',
    kind: 'NSIS Installer Script',
    size: '1.9 KB',
    modified: 'Today',
    previewContent: `Name "Nocturne Shell"\nOutFile "dist\\NocturneShell-Setup.exe"\nInstallDir "$LOCALAPPDATA\\NocturneShell"\nRequestExecutionLevel user\n\nSection "Uninstall"\n    nsExec::ExecToLog 'taskkill /F /IM NocturneShell.exe'\n    Delete "$INSTDIR\\NocturneShell.exe"\n    DeleteRegKey HKCU "Software\\NocturneShell"\nSectionEnd`,
  },
  {
    id: 'f5',
    folder: 'Nocturne Source',
    name: 'build-exe.yml',
    kind: 'GitHub Actions Workflow',
    size: '1.3 KB',
    modified: 'Today',
    previewContent: `runs-on: windows-latest\nsteps:\n  - uses: ilammy/msvc-dev-cmd@v1\n  - run: cl /nologo /std:c++20 /O2 /MT /W4 src\\main.cpp /Fe:dist\\NocturneShell.exe /link /SUBSYSTEM:WINDOWS\n  - run: makensis installer.nsi\n  - uses: softprops/action-gh-release@v2`,
  },
  {
    id: 'f6',
    folder: 'Documents',
    name: 'Windows Safety Architecture.txt',
    kind: 'Text Document',
    size: '2.1 KB',
    modified: 'Today',
    previewContent: `Nocturne Shell Safety Specification\n\n1. Never modifies C:\\Windows\\System32 or explorer.exe.\n2. Never writes HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Winlogon\\Shell.\n3. Stock taskbar hiding is opt-in and automatically reversed on WM_DESTROY, WM_ENDSESSION, crash filter, or Ctrl+Alt+Home.`,
  },
  {
    id: 'f7',
    folder: 'Desktop',
    name: 'Nocturne Studio.lnk',
    kind: 'Shell Shortcut',
    size: '1.2 KB',
    modified: 'Today',
    previewContent: 'Opens Nocturne Studio customization and .exe installer panel.',
  },
];
