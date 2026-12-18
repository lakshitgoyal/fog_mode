import { AlertTriangle, CheckCircle2, Clock, HelpCircle } from 'lucide-react';
import type { ConnectionStatus } from '../types';

export interface StatusStyleConfig {
  label: string;
  Icon: typeof CheckCircle2;
  surface: string;
  border: string;
  text: string;
  subtleText: string;
  iconBg: string;
  connectorLine: string;
  nodeRing: string;
  solidFill: string;
}

export const STATUS_CONFIG: Record<ConnectionStatus, StatusStyleConfig> = {
  safe: {
    label: 'Safe',
    Icon: CheckCircle2,
    surface: 'bg-emerald-50/90 dark:bg-emerald-950/35',
    border: 'border-emerald-200 dark:border-emerald-800/80',
    text: 'text-emerald-900 dark:text-emerald-200',
    subtleText: 'text-emerald-800 dark:text-emerald-300',
    iconBg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300',
    connectorLine: 'bg-emerald-500 dark:bg-emerald-400',
    nodeRing: 'border-emerald-600 dark:border-emerald-400',
    solidFill: 'bg-emerald-700 dark:bg-emerald-500',
  },
  tight: {
    label: 'Tight',
    Icon: Clock,
    surface: 'bg-amber-50/95 dark:bg-amber-950/35',
    border: 'border-amber-200 dark:border-amber-800/80',
    text: 'text-amber-950 dark:text-amber-200',
    subtleText: 'text-amber-900 dark:text-amber-300',
    iconBg: 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300',
    connectorLine: 'bg-amber-500 dark:bg-amber-400',
    nodeRing: 'border-amber-600 dark:border-amber-400',
    solidFill: 'bg-amber-600 dark:bg-amber-500',
  },
  at_risk: {
    label: 'At risk',
    Icon: AlertTriangle,
    surface: 'bg-red-50/95 dark:bg-red-950/40',
    border: 'border-red-200 dark:border-red-800/80',
    text: 'text-red-950 dark:text-red-200',
    subtleText: 'text-red-900 dark:text-red-300',
    iconBg: 'bg-red-100 text-red-700 dark:bg-red-900/60 dark:text-red-300',
    connectorLine: 'bg-red-500 dark:bg-red-400',
    nodeRing: 'border-red-600 dark:border-red-400',
    solidFill: 'bg-red-700 dark:bg-red-500',
  },
  unknown: {
    label: 'Unknown',
    Icon: HelpCircle,
    surface: 'bg-slate-100 dark:bg-slate-800/60',
    border: 'border-slate-300 dark:border-slate-700',
    text: 'text-slate-900 dark:text-slate-100',
    subtleText: 'text-slate-700 dark:text-slate-300',
    iconBg: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
    connectorLine: 'bg-slate-400 dark:bg-slate-500',
    nodeRing: 'border-slate-500 dark:border-slate-400',
    solidFill: 'bg-slate-600 dark:bg-slate-400',
  },
};

interface StatusIndicatorProps {
  status: ConnectionStatus;
  size?: 'sm' | 'lg';
}

/**
 * Accessible status indicator that always pairs color with an icon and text label.
 */
export function StatusIndicator({ status, size = 'sm' }: StatusIndicatorProps) {
  const cfg = STATUS_CONFIG[status];
  const Icon = cfg.Icon;

  if (size === 'lg') {
    return (
      <div className="inline-flex items-center gap-3">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${cfg.iconBg}`}
          aria-hidden="true"
        >
          <Icon className="h-6 w-6" strokeWidth={2.2} />
        </span>
        <span className={`text-3xl font-bold tracking-tight sm:text-4xl ${cfg.text}`}>
          {cfg.label}
        </span>
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${cfg.text}`}>
      <Icon className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
      <span className="whitespace-nowrap">{cfg.label}</span>
    </span>
  );
}
