import type { ReactNode } from 'react';

interface KpiCardProps {
  labelTe: string;
  labelEn: string;
  value: string;
  subtext?: string;
  icon: ReactNode;
  tone?: 'emerald' | 'amber' | 'slate' | 'rose';
}

const TONE_MAP = {
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  slate: 'bg-stone-100 text-stone-800 border-stone-200',
  rose: 'bg-rose-50 text-rose-800 border-rose-200',
};

export function KpiCard({ labelTe, labelEn, value, subtext, icon, tone = 'emerald' }: KpiCardProps) {
  return (
    <div className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{labelEn}</p>
          <p className="text-xs font-medium text-stone-700">{labelTe}</p>
        </div>
        <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${TONE_MAP[tone]}`}>
          {icon}
        </span>
      </div>
      <p className="mt-2.5 text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">{value}</p>
      {subtext && <p className="mt-1 text-xs text-stone-500">{subtext}</p>}
    </div>
  );
}
