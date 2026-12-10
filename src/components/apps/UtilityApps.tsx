import { useEffect, useState } from 'react';

export function QuickNotesApp() {
  const [text, setText] = useState<string>(() => {
    try {
      return (
        localStorage.getItem('nocturne_notes') ||
        'Nocturne 11 Scratchpad\n\n- Dark Mica taskbar & Start menu\n- Pure Win32 C++20 native build\n- Ctrl + Alt + Home emergency Windows restore'
      );
    } catch {
      return '';
    }
  });

  const handleChange = (val: string) => {
    setText(val);
    try {
      localStorage.setItem('nocturne_notes', val);
    } catch {
      // ignore storage quota errors
    }
  };

  return (
    <div className="h-full flex flex-col p-4">
      <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
        <span>Saved locally</span>
        <span className="font-mono-tabular">{text.length} chars</span>
      </div>
      <textarea
        value={text}
        onChange={(e) => handleChange(e.target.value)}
        className="flex-1 w-full rounded-xl bg-black/35 border border-white/[0.08] p-3.5 text-sm text-slate-100 leading-relaxed resize-none focus:outline-none focus:border-white/20 select-text"
      />
    </div>
  );
}

export function CalculatorApp({ accentHex }: { accentHex: string }) {
  const [display, setDisplay] = useState('0');
  const [prev, setPrev] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [resetNext, setResetNext] = useState(false);

  const pressDigit = (d: string) => {
    if (resetNext || display === '0') {
      setDisplay(d === '.' ? '0.' : d);
      setResetNext(false);
    } else if (d !== '.' || !display.includes('.')) {
      setDisplay(display + d);
    }
  };

  const compute = (a: number, b: number, operator: string) => {
    switch (operator) {
      case '+':
        return a + b;
      case '-':
        return a - b;
      case '×':
        return a * b;
      case '÷':
        return b === 0 ? 0 : a / b;
      default:
        return b;
    }
  };

  const pressOp = (nextOp: string) => {
    const current = parseFloat(display);
    if (prev !== null && op && !resetNext) {
      const res = compute(prev, current, op);
      setDisplay(String(Number(res.toFixed(8))));
      setPrev(res);
    } else {
      setPrev(current);
    }
    setOp(nextOp);
    setResetNext(true);
  };

  const pressEquals = () => {
    if (prev === null || !op) return;
    const current = parseFloat(display);
    const res = compute(prev, current, op);
    setDisplay(String(Number(res.toFixed(8))));
    setPrev(null);
    setOp(null);
    setResetNext(true);
  };

  const buttons = [
    ['C', '±', '%', '÷'],
    ['7', '8', '9', '×'],
    ['4', '5', '6', '-'],
    ['1', '2', '3', '+'],
    ['0', '.', '='],
  ];

  return (
    <div className="h-full p-4 flex flex-col justify-between gap-3 bg-black/25">
      <div className="p-4 rounded-xl bg-black/40 border border-white/[0.07] text-right">
        <div className="text-xs font-mono-tabular text-slate-500 h-4">
          {prev !== null && op ? `${prev} ${op}` : ''}
        </div>
        <div className="font-mono-tabular text-3xl font-medium text-white truncate mt-1">
          {display}
        </div>
      </div>

      <div className="grid gap-1.5 flex-1">
        {buttons.map((row, rIdx) => (
          <div key={rIdx} className="grid grid-cols-4 gap-1.5">
            {row.map((btn) => {
              const isEquals = btn === '=';
              const isZero = btn === '0';
              return (
                <button
                  key={btn}
                  type="button"
                  onClick={() => {
                    if (btn === 'C') {
                      setDisplay('0');
                      setPrev(null);
                      setOp(null);
                    } else if (btn === '±') {
                      setDisplay(String(-parseFloat(display)));
                    } else if (btn === '%') {
                      setDisplay(String(parseFloat(display) / 100));
                    } else if (['+', '-', '×', '÷'].includes(btn)) {
                      pressOp(btn);
                    } else if (btn === '=') {
                      pressEquals();
                    } else {
                      pressDigit(btn);
                    }
                  }}
                  className={`${
                    isZero ? 'col-span-2' : ''
                  } rounded-xl text-sm font-mono-tabular font-medium transition-colors border border-white/[0.06] ${
                    isEquals
                      ? 'text-[#090B0F]'
                      : 'bg-white/[0.045] hover:bg-white/[0.09] text-slate-100'
                  }`}
                  style={isEquals ? { backgroundColor: accentHex } : undefined}
                >
                  {btn}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export function FocusTimerApp({ accentHex }: { accentHex: string }) {
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  return (
    <div className="h-full p-6 flex flex-col items-center justify-center gap-5 text-center">
      <div className="text-xs text-slate-400">Deep Work Session</div>
      <div className="font-mono-tabular text-5xl font-semibold text-white">
        {mins}:{secs}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="px-4 py-2 rounded-xl text-xs font-semibold text-[#090B0F]"
          style={{ backgroundColor: accentHex }}
        >
          {running ? 'Pause' : 'Start'}
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setSeconds(25 * 60);
          }}
          className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.08] text-xs text-slate-200"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
