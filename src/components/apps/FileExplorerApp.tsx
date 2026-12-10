import { Code2, Download, FileText, Folder, HardDrive } from 'lucide-react';
import { useState } from 'react';
import { EXPLORER_ITEMS, ExplorerItem, GITHUB_RELEASES_URL } from '../../data/shellData';

const FOLDERS: ExplorerItem['folder'][] = [
  'Desktop',
  'Documents',
  'Downloads',
  'Nocturne Source',
];

export function FileExplorerApp({ accentHex }: { accentHex: string }) {
  const [activeFolder, setActiveFolder] =
    useState<ExplorerItem['folder']>('Nocturne Source');
  const [selectedItem, setSelectedItem] = useState<ExplorerItem | null>(
    EXPLORER_ITEMS.find((i) => i.folder === 'Nocturne Source') ?? null,
  );

  const items = EXPLORER_ITEMS.filter((i) => i.folder === activeFolder);

  return (
    <div className="h-full flex text-xs text-slate-200">
      {/* Sidebar */}
      <aside className="w-44 border-r border-white/[0.07] p-3 space-y-1 bg-black/20 shrink-0">
        <div className="px-2 py-1 text-[11px] font-medium text-slate-500">
          Quick Access
        </div>
        {FOLDERS.map((folder) => {
          const active = folder === activeFolder;
          return (
            <button
              key={folder}
              type="button"
              onClick={() => {
                setActiveFolder(folder);
                const first = EXPLORER_ITEMS.find((i) => i.folder === folder) ?? null;
                setSelectedItem(first);
              }}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                active
                  ? 'bg-white/[0.09] text-white font-medium'
                  : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-200'
              }`}
            >
              <Folder
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: active ? accentHex : '#94A3B8' }}
              />
              <span className="truncate">{folder}</span>
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-white/[0.06] px-2 flex items-center gap-2 text-[11px] text-slate-500">
          <HardDrive className="w-3.5 h-3.5" />
          <span>Local Disk (C:)</span>
        </div>
      </aside>

      {/* Main Split: File List + Preview */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="h-9 px-4 border-b border-white/[0.07] flex items-center justify-between bg-white/[0.015]">
          <span className="text-slate-400">
            This PC / Users / Samiullah /{' '}
            <strong className="text-slate-200 font-medium">{activeFolder}</strong>
          </span>
          <span className="font-mono-tabular text-[11px] text-slate-500">
            {items.length} items
          </span>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.07]">
          <div className="p-2 overflow-y-auto space-y-1">
            {items.map((item) => {
              const selected = selectedItem?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                    selected
                      ? 'bg-white/[0.09] text-white'
                      : 'hover:bg-white/[0.05] text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.name.endsWith('.cpp') || item.name.endsWith('.yml') ? (
                      <Code2 className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="font-medium truncate">{item.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {item.kind}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-slate-400 shrink-0">
                    {item.size}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="p-4 bg-black/25 overflow-y-auto flex flex-col justify-between gap-4">
            {selectedItem ? (
              <>
                <div>
                  <div className="text-sm font-display font-semibold text-white">
                    {selectedItem.name}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {selectedItem.kind} · {selectedItem.size}
                  </div>
                  <pre className="mt-3 p-3 rounded-xl bg-black/45 border border-white/[0.07] font-mono-tabular text-[11.5px] leading-relaxed text-slate-300 whitespace-pre-wrap overflow-x-auto select-text">
                    {selectedItem.previewContent}
                  </pre>
                </div>
                {selectedItem.name.endsWith('.exe') && (
                  <a
                    href={GITHUB_RELEASES_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#090B0F]"
                    style={{ backgroundColor: accentHex }}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download from GitHub Releases</span>
                  </a>
                )}
              </>
            ) : (
              <div className="text-slate-500">Select a file to inspect details.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
