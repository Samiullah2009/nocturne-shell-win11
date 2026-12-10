export type AppId =
  | 'studio'
  | 'installer'
  | 'explorer'
  | 'terminal'
  | 'notes'
  | 'settings'
  | 'edge'
  | 'taskmgr'
  | 'calc'
  | 'photos'
  | 'store'
  | 'clock';

export type AccentKey = 'ice' | 'silver' | 'amber' | 'sage';

export interface AccentTheme {
  key: AccentKey;
  label: string;
  hex: string;
  softBg: string;
  border: string;
}

export interface WallpaperOption {
  id: string;
  name: string;
  subtitle: string;
  src: string;
  fallbackGradient: string;
}

export interface ShellAppDefinition {
  id: AppId;
  name: string;
  category: 'System' | 'Developer' | 'Utilities' | 'Productivity';
  pinned: boolean;
  onTaskbar: boolean;
  description: string;
}

export interface WindowInstance {
  id: AppId;
  title: string;
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  zIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  activeTab?: string;
}

export interface ShellPreferences {
  wallpaperId: string;
  floatingDock: boolean;
  centerTaskbar: boolean;
  glassOpacity: number;
  accent: AccentKey;
  showDesktopIcons: boolean;
  nightLight: boolean;
  focusAssist: boolean;
  wifiEnabled: boolean;
  bluetoothEnabled: boolean;
  brightness: number;
  volume: number;
}

export interface DesktopNotification {
  id: string;
  title: string;
  source: string;
  time: string;
  body: string;
}
