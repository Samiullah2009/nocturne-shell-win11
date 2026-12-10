import { ArrowUp, Lock } from 'lucide-react';
import { useEffect } from 'react';
import { PROFILE_AVATAR_URL } from '../data/shellData';
import { WallpaperOption } from '../types/shell';

interface LockScreenProps {
  locked: boolean;
  wallpaper: WallpaperOption;
  now: Date;
  onUnlock: () => void;
}

export function LockScreen({ locked, wallpaper, now, onUnlock }: LockScreenProps) {
  useEffect(() => {
    if (!locked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onUnlock();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [locked, onUnlock]);

  if (!locked) return null;

  const timeString = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const dateString = now.toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div
      onClick={onUnlock}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between py-16 px-6 cursor-pointer"
      style={{ background: wallpaper.fallbackGradient }}
    >
      <img
        src={wallpaper.src}
        alt={wallpaper.name}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover brightness-75"
      />
      <div className="absolute inset-0 bg-black/45 backdrop-blur-md" />

      <div className="relative z-10 text-center mt-8">
        <div className="font-mono-tabular text-6xl sm:text-7xl font-medium tracking-tight text-white">
          {timeString}
        </div>
        <div className="font-display text-lg text-slate-300 mt-2">
          {dateString}
        </div>
      </div>

      <div className="relative z-10 flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-full overflow-hidden border border-white/20 bg-slate-900">
          <img
            src={PROFILE_AVATAR_URL}
            alt="User profile"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="text-center">
          <div className="font-display text-base font-medium text-white">
            Samiullah
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-300 mt-1">
            <Lock className="w-3.5 h-3.5" />
            <span>Click anywhere or press Enter to sign in</span>
          </div>
        </div>
        <div className="w-8 h-8 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-slate-200 mt-2">
          <ArrowUp className="w-4 h-4" />
        </div>
      </div>
    </div>
  );
}
