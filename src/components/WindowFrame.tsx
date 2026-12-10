import { Maximize2, Minimize2, Minus, X } from 'lucide-react';
import React, { useRef } from 'react';
import { AppId, WindowInstance } from '../types/shell';
import { AppIcon } from './AppIcon';

interface WindowFrameProps {
  win: WindowInstance;
  isActive: boolean;
  accentHex: string;
  floatingDock: boolean;
  onFocus: (id: AppId) => void;
  onClose: (id: AppId) => void;
  onMinimize: (id: AppId) => void;
  onToggleMaximize: (id: AppId) => void;
  onMove: (id: AppId, x: number, y: number) => void;
  children: React.ReactNode;
}

export function WindowFrame({
  win,
  isActive,
  accentHex,
  floatingDock,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  onMove,
  children,
}: WindowFrameProps) {
  const dragRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  if (!win.isOpen || win.isMinimized) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    onFocus(win.id);
    if (win.isMaximized) return;

    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: win.x,
      originY: win.y,
    };

    const handleMove = (moveEvent: PointerEvent) => {
      if (!dragRef.current) return;
      const dx = moveEvent.clientX - dragRef.current.startX;
      const dy = moveEvent.clientY - dragRef.current.startY;
      const nextX = Math.max(12, Math.min(window.innerWidth - 240, dragRef.current.originX + dx));
      const nextY = Math.max(12, Math.min(window.innerHeight - 140, dragRef.current.originY + dy));
      onMove(win.id, nextX, nextY);
    };

    const handleUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const dockClearance = floatingDock ? 74 : 58;

  const frameStyle: React.CSSProperties = win.isMaximized
    ? {
        left: 10,
        top: 10,
        width: 'calc(100vw - 20px)',
        height: `calc(100vh - ${dockClearance + 14}px)`,
        zIndex: win.zIndex,
      }
    : {
        left: win.x,
        top: win.y,
        width: `min(${win.width}px, calc(100vw - 24px))`,
        height: `min(${win.height}px, calc(100vh - ${dockClearance + 24}px))`,
        zIndex: win.zIndex,
      };

  return (
    <div
      onMouseDown={() => onFocus(win.id)}
      style={frameStyle}
      className={`fixed mica-window rounded-2xl flex flex-col overflow-hidden transition-shadow duration-150 ${
        isActive ? 'ring-1 ring-white/[0.14]' : 'opacity-[0.96]'
      }`}
    >
      {/* Window Title Bar */}
      <div
        onPointerDown={handlePointerDown}
        onDoubleClick={() => onToggleMaximize(win.id)}
        className="h-10 px-3.5 flex items-center justify-between border-b border-white/[0.07] bg-white/[0.02] cursor-grab active:cursor-grabbing shrink-0"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <AppIcon id={win.id} accentHex={accentHex} size="sm" />
          <span className="font-display text-xs font-medium text-slate-200 truncate">
            {win.title}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onMinimize(win.id)}
            aria-label={`Minimize ${win.title}`}
            className="w-8 h-7 rounded-lg hover:bg-white/[0.08] flex items-center justify-center text-slate-400 hover:text-slate-100 transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onToggleMaximize(win.id)}
            aria-label={win.isMaximized ? `Restore ${win.title}` : `Maximize ${win.title}`}
            className="w-8 h-7 rounded-lg hover:bg-white/[0.08] flex items-center justify-center text-slate-400 hover:text-slate-100 transition-colors"
          >
            {win.isMaximized ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onClose(win.id)}
            aria-label={`Close ${win.title}`}
            className="w-8 h-7 rounded-lg hover:bg-red-500/80 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Content Viewport */}
      <div className="flex-1 min-h-0 overflow-auto">{children}</div>
    </div>
  );
}
