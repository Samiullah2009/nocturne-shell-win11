import { useState } from 'react';
import { AppId } from '../../types/shell';

interface TerminalAppProps {
  onOpenApp: (id: AppId) => void;
  onLock: () => void;
}

interface Line {
  prompt?: string;
  output: string;
}

const INITIAL_LINES: Line[] = [
  {
    output:
      'Nocturne Shell Diagnostics [Windows 11 x64 User-Space]\nType "help" for available commands.',
  },
];

export function TerminalApp({ onOpenApp, onLock }: TerminalAppProps) {
  const [lines, setLines] = useState<Line[]>(INITIAL_LINES);
  const [input, setInput] = useState('');

  const runCommand = (raw: string) => {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;

    if (cmd === 'clear' || cmd === 'cls') {
      setLines([]);
      return;
    }

    let output = '';
    switch (cmd) {
      case 'help':
        output = [
          'Available commands:',
          '  status     - Show shell runtime and safety guard state',
          '  resources  - Print CPU, memory, and binary footprint',
          '  safety     - Audit Windows integrity guarantees',
          '  ver        - Print Nocturne Shell native build target',
          '  whoami     - Print current user-space context',
          '  open studio | open explorer | lock | clear',
        ].join('\n');
        break;
      case 'ver':
        output = 'Nocturne Shell 1.0.0 · Native Win32 C++20 + Direct2D / DWM Acrylic';
        break;
      case 'whoami':
        output = 'DESKTOP-NOCTURNE\\Samiullah (Standard User · No UAC Elevation)';
        break;
      case 'status':
        output =
          'State: Running in user space\nSystem32 integrity: Untouched\nHKLM Winlogon\\Shell: Untouched\nEmergency exit hotkey: Ctrl + Alt + Home';
        break;
      case 'resources':
        output =
          'Working Set RAM : 5.4 MB\nIdle CPU Load   : 0.0% (GetMessageW event loop)\nBinary Size     : 342 KB (Static CRT, 0 external DLLs)';
        break;
      case 'safety':
        output =
          '[PASS] Zero explorer.exe patching\n[PASS] Zero System32 file edits\n[PASS] Crash & WM_ENDSESSION taskbar recovery armed\n[PASS] Clean per-user Uninstall.exe registered in HKCU';
        break;
      case 'open studio':
        onOpenApp('studio');
        output = 'Opened Nocturne Studio.';
        break;
      case 'open explorer':
        onOpenApp('explorer');
        output = 'Opened File Explorer.';
        break;
      case 'lock':
        onLock();
        output = 'Locking session...';
        break;
      default:
        output = `'${raw.trim()}' is not recognized. Type "help" for commands.`;
    }

    setLines((prev) => [
      ...prev,
      { prompt: `C:\\Users\\Samiullah\\Nocturne> ${raw.trim()}`, output },
    ]);
  };

  return (
    <div className="h-full bg-[#080a0e] p-4 font-mono-tabular text-xs text-slate-200 flex flex-col select-text">
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {lines.map((line, i) => (
          <div key={i} className="space-y-1">
            {line.prompt && <div className="text-slate-400">{line.prompt}</div>}
            <pre className="whitespace-pre-wrap text-slate-200 leading-relaxed">
              {line.output}
            </pre>
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runCommand(input);
          setInput('');
        }}
        className="pt-3 mt-2 border-t border-white/[0.07] flex items-center gap-2"
      >
        <span className="text-slate-400 shrink-0">
          C:\Users\Samiullah\Nocturne&gt;
        </span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="help"
          autoFocus
          className="flex-1 bg-transparent text-slate-100 placeholder:text-slate-600 focus:outline-none"
        />
      </form>
    </div>
  );
}
