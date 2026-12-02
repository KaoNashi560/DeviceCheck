import {
  AlertCircle,
  Ban,
  CheckCircle2,
  CircleDashed,
  Loader2,
  MinusCircle,
  Radio,
  ShieldAlert,
  TriangleAlert,
} from 'lucide-react';
import type { TestStatus } from '../types/diagnostics';
import { getStatusDisplayLabel } from '../utils/readiness';

interface StatusBadgeProps {
  status: TestStatus;
  customLabel?: string;
}

export function StatusBadge({ status, customLabel }: StatusBadgeProps) {
  const label = customLabel ?? getStatusDisplayLabel(status);

  let colorClass = 'text-slate-600 dark:text-slate-400';
  let Icon = CircleDashed;
  let spin = false;

  switch (status) {
    case 'user-confirmed':
    case 'verified':
      colorClass = 'text-emerald-700 dark:text-emerald-400';
      Icon = CheckCircle2;
      break;
    case 'active':
    case 'testing':
      colorClass = 'text-indigo-700 dark:text-indigo-400';
      Icon = Radio;
      break;
    case 'requesting-permission':
      colorClass = 'text-amber-700 dark:text-amber-400';
      Icon = Loader2;
      spin = true;
      break;
    case 'needs-attention':
      colorClass = 'text-amber-700 dark:text-amber-400';
      Icon = TriangleAlert;
      break;
    case 'blocked':
      colorClass = 'text-red-700 dark:text-red-400';
      Icon = ShieldAlert;
      break;
    case 'error':
      colorClass = 'text-red-700 dark:text-red-400';
      Icon = AlertCircle;
      break;
    case 'unsupported':
      colorClass = 'text-slate-500 dark:text-slate-400';
      Icon = Ban;
      break;
    case 'skipped':
      colorClass = 'text-slate-500 dark:text-slate-400';
      Icon = MinusCircle;
      break;
    case 'idle':
    default:
      colorClass = 'text-slate-600 dark:text-slate-400';
      Icon = CircleDashed;
      break;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${colorClass}`}>
      <Icon
        className={`w-3.5 h-3.5 shrink-0 ${spin ? 'animate-spin' : ''}`}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}
