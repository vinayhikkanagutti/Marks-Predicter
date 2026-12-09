import { AlertTriangle, CheckCircle2, Info, TrendingUp } from 'lucide-react';
import { PerformanceCategory } from '../types';

export function CategoryLabel({
  category,
  size = 'sm',
}: {
  category: PerformanceCategory;
  size?: 'sm' | 'md';
}) {
  const styles: Record<
    PerformanceCategory,
    { text: string; icon: typeof CheckCircle2 }
  > = {
    Excellent: {
      text: 'text-emerald-700',
      icon: CheckCircle2,
    },
    Good: {
      text: 'text-blue-700',
      icon: TrendingUp,
    },
    Average: {
      text: 'text-amber-700',
      icon: Info,
    },
    'Needs Improvement': {
      text: 'text-red-700',
      icon: AlertTriangle,
    },
  };

  const { text, icon: Icon } = styles[category];
  const iconSize = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';
  const textSize = size === 'md' ? 'text-sm font-semibold' : 'text-xs font-semibold';

  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${text} ${textSize}`}>
      <Icon className={`${iconSize} shrink-0`} aria-hidden="true" />
      <span>{category}</span>
    </span>
  );
}

export function RiskLabel({
  riskLevel,
}: {
  riskLevel: 'Low Risk' | 'Moderate Risk' | 'High Support Priority';
}) {
  const map = {
    'Low Risk': { text: 'text-emerald-700', icon: CheckCircle2 },
    'Moderate Risk': { text: 'text-amber-700', icon: Info },
    'High Support Priority': { text: 'text-red-700', icon: AlertTriangle },
  } as const;

  const { text, icon: Icon } = map[riskLevel];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${text}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{riskLevel}</span>
    </span>
  );
}
