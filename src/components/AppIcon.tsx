import {
  Activity,
  Calculator,
  Clock,
  Download,
  FolderOpen,
  Globe,
  Image,
  Package,
  Settings,
  Sliders,
  StickyNote,
  Terminal,
} from 'lucide-react';
import { AppId } from '../types/shell';

interface AppIconProps {
  id: AppId;
  accentHex?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function AppIcon({ id, accentHex = '#7AA2F7', size = 'md' }: AppIconProps) {
  const boxClass =
    size === 'sm'
      ? 'w-5 h-5 rounded-md'
      : size === 'lg'
        ? 'w-11 h-11 rounded-xl'
        : 'w-8 h-8 rounded-lg';

  const iconClass =
    size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  const renderGlyph = () => {
    switch (id) {
      case 'studio':
        return <Sliders className={iconClass} style={{ color: accentHex }} />;
      case 'installer':
        return <Download className={iconClass} style={{ color: accentHex }} />;
      case 'explorer':
        return <FolderOpen className={iconClass} style={{ color: '#E0AF68' }} />;
      case 'terminal':
        return <Terminal className={iconClass} style={{ color: '#CBD5E1' }} />;
      case 'notes':
        return <StickyNote className={iconClass} style={{ color: '#9ECE6A' }} />;
      case 'settings':
        return <Settings className={iconClass} style={{ color: '#94A3B8' }} />;
      case 'taskmgr':
        return <Activity className={iconClass} style={{ color: '#73DACA' }} />;
      case 'edge':
        return <Globe className={iconClass} style={{ color: accentHex }} />;
      case 'calc':
        return <Calculator className={iconClass} style={{ color: '#CBD5E1' }} />;
      case 'photos':
        return <Image className={iconClass} style={{ color: '#BB9AF7' }} />;
      case 'clock':
        return <Clock className={iconClass} style={{ color: '#E0AF68' }} />;
      case 'store':
        return <Package className={iconClass} style={{ color: '#94A3B8' }} />;
      default:
        return <Sliders className={iconClass} />;
    }
  };

  return (
    <span
      className={`${boxClass} inline-flex items-center justify-center bg-white/[0.05] border border-white/[0.09] shrink-0 transition-transform duration-150`}
    >
      {renderGlyph()}
    </span>
  );
}
