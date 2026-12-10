import { BellOff, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useState } from 'react';
import { DesktopNotification, ShellPreferences } from '../types/shell';

interface NotificationCalendarProps {
  open: boolean;
  prefs: ShellPreferences;
  accentHex: string;
  now: Date;
  notifications: DesktopNotification[];
  onDismissNotification: (id: string) => void;
  onClearAll: () => void;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function NotificationCalendar({
  open,
  prefs,
  accentHex,
  now,
  notifications,
  onDismissNotification,
  onClearAll,
}: NotificationCalendarProps) {
  const [monthOffset, setMonthOffset] = useState(0);

  if (!open) return null;

  const viewDate = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);

  const isCurrentMonth =
    year === now.getFullYear() && month === now.getMonth();

  return (
    <div
      className={`fixed z-40 right-3 ${
        prefs.floatingDock ? 'bottom-[74px]' : 'bottom-[62px]'
      } w-[356px] mica-surface rounded-2xl overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.68)]`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Notifications */}
      <div className="p-4 border-b border-white/[0.07]">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-xs font-semibold text-slate-200">
            Notifications
          </h3>
          {notifications.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-[11px] text-slate-400 hover:text-slate-200 transition-colors"
            >
              Clear all
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="py-5 flex flex-col items-center text-center gap-1.5">
            <BellOff className="w-4 h-4 text-slate-500" />
            <p className="text-xs text-slate-400">No unread notifications</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {notifications.map((n) => (
              <div
                key={n.id}
                className="p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <span>{n.source}</span>
                    <span aria-hidden="true">·</span>
                    <span>{n.time}</span>
                  </div>
                  <div className="text-xs font-medium text-slate-100 mt-0.5">
                    {n.title}
                  </div>
                  <p className="text-[11.5px] text-slate-400 leading-snug mt-0.5">
                    {n.body}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDismissNotification(n.id)}
                  aria-label="Dismiss notification"
                  className="p-1 rounded-md text-slate-500 hover:text-slate-200 hover:bg-white/[0.06] shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Calendar */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="font-display text-xs font-semibold text-slate-200">
            {viewDate.toLocaleDateString([], { month: 'long', year: 'numeric' })}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMonthOffset((m) => m - 1)}
              aria-label="Previous month"
              className="w-7 h-7 rounded-lg hover:bg-white/[0.08] flex items-center justify-center text-slate-400"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMonthOffset((m) => m + 1)}
              aria-label="Next month"
              className="w-7 h-7 rounded-lg hover:bg-white/[0.08] flex items-center justify-center text-slate-400"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center mb-1">
          {WEEKDAYS.map((day) => (
            <div key={day} className="text-[11px] font-medium text-slate-500 py-1">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {cells.map((day, idx) => {
            if (!day) return <div key={`empty-${idx}`} className="h-8" />;
            const isToday = isCurrentMonth && day === now.getDate();
            return (
              <div
                key={day}
                className="h-8 rounded-lg flex items-center justify-center text-xs font-mono-tabular transition-colors"
                style={
                  isToday
                    ? {
                        backgroundColor: accentHex,
                        color: '#090B0F',
                        fontWeight: 600,
                      }
                    : { color: '#CBD5E1' }
                }
              >
                {day}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
