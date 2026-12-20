import { useState, useMemo } from 'react';
import { useTransactionsByMonth, useCategories } from '../hooks/useDB';
import { currentMonthStr, addMonths, formatMonthVN, daysInMonth, todayStr } from '../utils/date';
import { formatVND } from '../utils/format';
import TransactionItem from '../components/TransactionItem';

export default function Calendar() {
  const [month, setMonth] = useState(currentMonthStr());
  const [selected, setSelected] = useState<string | null>(todayStr());
  const txs = useTransactionsByMonth(month);
  const categories = useCategories();
  const catMap = useMemo(() => new Map(categories.map(c => [c.id!, c])), [categories]);

  const byDay = useMemo(() => {
    const m = new Map<string, number>();
    txs.forEach(t => m.set(t.dateStr, (m.get(t.dateStr) || 0) + t.amount));
    return m;
  }, [txs]);

  const [y, mo] = month.split('-').map(Number);
  const days = daysInMonth(month);
  const firstDay = new Date(y, mo - 1, 1).getDay(); // 0 = CN
  const cells: (string | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= days; d++) {
    cells.push(`${month}-${String(d).padStart(2, '0')}`);
  }

  const selectedTxs = selected
    ? txs.filter(t => t.dateStr === selected).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => setMonth(m => addMonths(m, -1))} className="p-2 text-gray-500">‹</button>
        <h1 className="font-bold text-lg text-gray-900 dark:text-gray-100">{formatMonthVN(month)}</h1>
        <button onClick={() => setMonth(m => addMonths(m, 1))} className="p-2 text-gray-500">›</button>
      </div>

      {/* Calendar grid */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-3 border border-gray-200 dark:border-gray-700">
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-500 dark:text-gray-400 mb-2">
          {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map(d => <div key={d}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((ds, i) => {
            if (!ds) return <div key={i} />;
            const day = parseInt(ds.split('-')[2]);
            const spent = byDay.get(ds) || 0;
            const isSel = selected === ds;
            const isToday = ds === todayStr();
            return (
              <button
                key={ds}
                onClick={() => setSelected(ds)}
                className={`aspect-square rounded-lg flex flex-col items-center justify-center text-xs p-1 transition ${
                  isSel ? 'bg-sky-500 text-white' : isToday ? 'bg-sky-100 dark:bg-sky-900/40 text-sky-600' : 'text-gray-700 dark:text-gray-300'
                }`}
              >
                <span className="font-medium">{day}</span>
                {spent > 0 && (
                  <span className={`text-[9px] leading-tight ${isSel ? 'text-white/90' : 'text-red-500'}`}>
                    {spent >= 1000000 ? (spent/1000000).toFixed(1) + 'M' : spent >= 1000 ? (spent/1000).toFixed(0) + 'K' : spent}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected day transactions */}
      {selected && (
        <div>
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">
            Ngày {selected.split('-').reverse().join('/')}
            {' '}— tổng: <span className="font-semibold text-red-500">{formatVND(selectedTxs.reduce((s, t) => s + t.amount, 0))}</span>
          </div>
          {selectedTxs.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-sm">Không có khoản chi nào</div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
              {selectedTxs.map(t => (
                <TransactionItem key={t.id} tx={t} category={catMap.get(t.categoryId)} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}