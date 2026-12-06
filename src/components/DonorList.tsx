import { formatINR } from '../utils/format';

export interface DonorRow {
  id: string | number;
  name: string;
  amount: number;
  billNo?: number;
}

interface DonorListProps {
  items: DonorRow[];
  caption: string;
  emptyMessage: string;
  accent?: 'emerald' | 'amber';
}

export function DonorList({ items, caption, emptyMessage, accent = 'emerald' }: DonorListProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white px-4 py-10 text-center text-sm text-stone-500 shadow-sm">
        {emptyMessage}
      </div>
    );
  }

  return (
    <>
      {/* Mobile-first purpose-built cards (< 640px) */}
      <ul aria-label={caption} className="space-y-2.5 sm:hidden print:hidden">
        {items.map((item, idx) => {
          const isMajor = item.amount >= 10000;
          const isTop3 = idx < 3 && item.amount >= 10000;
          return (
            <li
              key={item.id}
              className={`rounded-2xl border bg-white p-3.5 shadow-sm transition-shadow ${
                isMajor
                  ? 'border-amber-200/90 border-l-4 border-l-amber-500 bg-gradient-to-r from-amber-50/35 to-white'
                  : 'border-stone-200/90'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <span
                    className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold ${
                      isTop3
                        ? 'bg-amber-500 text-white'
                        : isMajor
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  {item.billNo !== undefined && (
                    <span className="whitespace-nowrap rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-stone-600">
                      #{item.billNo}
                    </span>
                  )}
                  {isMajor && (
                    <span className="whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 ring-1 ring-amber-300/60">
                      Major Donor
                    </span>
                  )}
                </div>
                <span
                  className={`shrink-0 text-base font-extrabold tabular-nums ${
                    accent === 'amber' ? 'text-amber-900' : 'text-emerald-900'
                  }`}
                >
                  {formatINR(item.amount)}
                </span>
              </div>

              <p className="mt-2 text-[15px] font-bold leading-snug text-stone-900">{item.name}</p>
            </li>
          );
        })}
      </ul>

      {/* Desktop/Tablet & Print clean table (>= 640px or printing) */}
      <div
        tabIndex={0}
        role="region"
        aria-label={caption}
        className="hidden sm:block print:block overflow-auto print:overflow-visible rounded-2xl border border-stone-200 bg-white shadow-sm print:shadow-none print:rounded-none"
      >
        <table className="w-full border-separate border-spacing-0 text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="sticky top-0 z-10 bg-stone-100 text-xs font-bold uppercase tracking-wider text-stone-600">
            <tr>
              <th scope="col" className="border-b border-stone-200 px-4 py-3 w-16">
                #
              </th>
              <th scope="col" className="border-b border-stone-200 px-4 py-3">
                దాత పేరు (Donor Name)
              </th>
              <th scope="col" className="border-b border-stone-200 px-4 py-3 text-right w-36">
                చందా (Amount)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {items.map((item, idx) => {
              const isMajor = item.amount >= 10000;
              return (
                <tr
                  key={item.id}
                  className={`transition-colors ${
                    accent === 'amber' ? 'hover:bg-amber-50/40' : 'hover:bg-emerald-50/40'
                  }`}
                >
                  <th scope="row" className="px-4 py-3 text-xs font-semibold text-stone-500">
                    {idx + 1}
                  </th>
                  <td className="px-4 py-3 font-medium text-stone-900">
                    <span>{item.name}</span>
                    {item.billNo !== undefined && (
                      <span className="ml-2 inline-flex items-center rounded-md bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-stone-600">
                        Bill #{item.billNo}
                      </span>
                    )}
                    {isMajor && (
                      <span className="ml-1.5 inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                        Major Donor
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums text-emerald-900">
                    {formatINR(item.amount)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
