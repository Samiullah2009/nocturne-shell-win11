import {
  AlignCenter,
  BatteryCharging,
  Bluetooth,
  LayoutGrid,
  Moon,
  Sliders,
  Sun,
  Volume2,
  Wifi,
} from 'lucide-react';
import { ShellPreferences } from '../types/shell';

interface QuickSettingsProps {
  open: boolean;
  prefs: ShellPreferences;
  accentHex: string;
  onUpdatePrefs: (patch: Partial<ShellPreferences>) => void;
  onOpenStudio: () => void;
}

export function QuickSettings({
  open,
  prefs,
  accentHex,
  onUpdatePrefs,
  onOpenStudio,
}: QuickSettingsProps) {
  if (!open) return null;

  const tiles = [
    {
      label: 'Wi-Fi',
      sub: prefs.wifiEnabled ? 'Connected' : 'Off',
      active: prefs.wifiEnabled,
      icon: Wifi,
      onClick: () => onUpdatePrefs({ wifiEnabled: !prefs.wifiEnabled }),
    },
    {
      label: 'Bluetooth',
      sub: prefs.bluetoothEnabled ? 'Ready' : 'Off',
      active: prefs.bluetoothEnabled,
      icon: Bluetooth,
      onClick: () => onUpdatePrefs({ bluetoothEnabled: !prefs.bluetoothEnabled }),
    },
    {
      label: 'Night Light',
      sub: prefs.nightLight ? 'Warm tint' : 'Off',
      active: prefs.nightLight,
      icon: Moon,
      onClick: () => onUpdatePrefs({ nightLight: !prefs.nightLight }),
    },
    {
      label: 'Floating Dock',
      sub: prefs.floatingDock ? 'Detached' : 'Full width',
      active: prefs.floatingDock,
      icon: LayoutGrid,
      onClick: () => onUpdatePrefs({ floatingDock: !prefs.floatingDock }),
    },
    {
      label: 'Center Dock',
      sub: prefs.centerTaskbar ? 'Centered' : 'Left',
      active: prefs.centerTaskbar,
      icon: AlignCenter,
      onClick: () => onUpdatePrefs({ centerTaskbar: !prefs.centerTaskbar }),
    },
    {
      label: 'Focus Mode',
      sub: prefs.focusAssist ? 'Quiet' : 'Off',
      active: prefs.focusAssist,
      icon: Sliders,
      onClick: () => onUpdatePrefs({ focusAssist: !prefs.focusAssist }),
    },
  ];

  return (
    <div
      className={`fixed z-40 right-3 ${
        prefs.floatingDock ? 'bottom-[74px]' : 'bottom-[62px]'
      } w-[348px] mica-surface rounded-2xl p-4 shadow-[0_24px_64px_rgba(0,0,0,0.68)]`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="grid grid-cols-3 gap-2 mb-4">
        {tiles.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.label}
              type="button"
              onClick={t.onClick}
              className="flex flex-col items-start justify-between p-2.5 h-[68px] rounded-xl border transition-colors text-left"
              style={{
                backgroundColor: t.active ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.03)',
                borderColor: t.active ? `${accentHex}55` : 'rgba(255,255,255,0.07)',
              }}
            >
              <Icon
                className="w-4 h-4"
                style={{ color: t.active ? accentHex : '#94A3B8' }}
              />
              <div>
                <div className="text-[11.5px] font-medium text-slate-100 leading-tight">
                  {t.label}
                </div>
                <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                  {t.sub}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Sliders */}
      <div className="space-y-3 py-3 border-t border-white/[0.07]">
        <div className="flex items-center gap-3">
          <Sun className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="range"
            min={45}
            max={100}
            value={prefs.brightness}
            onChange={(e) => onUpdatePrefs({ brightness: Number(e.target.value) })}
            aria-label="Desktop brightness"
            className="w-full accent-slate-200 cursor-pointer"
          />
          <span className="text-xs font-mono-tabular text-slate-400 w-9 text-right">
            {prefs.brightness}%
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Volume2 className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="range"
            min={0}
            max={100}
            value={prefs.volume}
            onChange={(e) => onUpdatePrefs({ volume: Number(e.target.value) })}
            aria-label="System volume"
            className="w-full accent-slate-200 cursor-pointer"
          />
          <span className="text-xs font-mono-tabular text-slate-400 w-9 text-right">
            {prefs.volume}%
          </span>
        </div>
      </div>

      {/* Footer */}
      <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-2 font-mono-tabular">
          <BatteryCharging className="w-3.5 h-3.5 text-slate-300" />
          <span>96% · Balanced</span>
        </div>
        <button
          type="button"
          onClick={onOpenStudio}
          className="text-xs text-slate-200 hover:underline whitespace-nowrap"
        >
          Customize Shell
        </button>
      </div>
    </div>
  );
}
