import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTransactionsByMonth, useCategories, useBudgets } from '../hooks/useDB';
import { currentMonthStr, addMonths, formatMonthVN, todayStr, toDateStr } from '../utils/date';
import { formatVND } from '../utils/format';
import TransactionItem from '../components/TransactionItem';
import { db } from '../db/database';
import { useLiveQuery } from 'dexie-react-hooks';

export default function Home() {
  const [month, setMonth] = useState(currentMonthStr());
  const nav = useNavigate();
  const txs = useTransactionsByMonth(month);
  const categories = useCategories();
  const budgets = useBudgets(month);

  const catMap = useMemo(() => new Map(categories.map(c => [c.id!, c])), [categories]);
  const totalSpent = useMemo(() => txs.reduce((s, t) => s + t.amount, 0), [txs]);

  const todayTxs = txs.filter(t => t.dateStr === todayStr());
  const todaySpent = todayTxs.reduce((s, t) => s + t.amount, 0);

  const totalBudget = budgets.find(b => b.categoryId === null);
  const budgetPct = totalBudget ? Math.min(100, (totalSpent / totalBudget.amount) * 100) : 0;

  // Streak: số ngày liên tiếp có ghi chép
  const streak = useLiveQuery(async () => {
    const all = await db.transactions.filter(t => !t.deleted).toArray();
    const dates = new Set(all.map(t => t.dateStr));
    let count = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(today); d.setDate(d.getDate() - i);
      if (dates.has(toDateStr(d))) count++;
      else if (i > 0) break;
    }
    return count;
  }, []) ?? 0;

  // No-spend days tháng này
  const noSpendDays = useLiveQuery(async () => {
    const { start, end } = monthRangeLocal(month);
    const all = await db.transactions
      .filter(t => !t.deleted && t.dateStr >= start && t.dateStr <= end)
      .toArray();
    const spendDates = new Set(all.map(t => t.dateStr));
    const days = parseInt(end.split('-')[2]);
    const todayD = parseInt(todayStr().split('-')[2]);
    const isCurrentMonth = month === currentMonthStr();
    const maxDay = isCurrentMonth ? todayD : days;
    let ns = 0;
    for (let d = 1; d <= maxDay; d++) {
      const ds = `${month}-${String(d).padStart(2, '0')}`;
      if (!spendDates.has(ds)) ns++;
    }
    return ns;
  }, [month]) ?? 0;

  const groupedByDate = useMemo(() => {
    const m = new Map<string, typeof txs>();
    txs.forEach(t => {
      if (!m.has(t.dateStr)) m.set(t.dateStr, []);
      m.get(t.dateStr)!.push(t);
    });
    return Array.from(m.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [txs]);

  return (
    <div className="p-4 space-y-4">
      {/* Header với month selector */}
      <div className="flex items-center justify-between">
        <button onClick={() => setMonth(m => addMonths(m, -1))} className="p-2 text-gray-500">‹</button>
        <h1 className="font-bold text-lg text-gray-900 dark:text-gray-100">{formatMonthVN(month)}</h1>
        <button onClick={() => setMonth(m => addMonths(m, 1))} className="p-2 text-gray-500">›</button>
      </div>

      {/* Tổng quan */}
      <div className="bg-gradient-to-br from-sky-500 to-indigo-600 text-white rounded-2xl p-5 shadow-lg">
        <div className="text-sm opacity-90">Đã chi tháng này</div>
        <div className="text-3xl font-bold mt-1">{formatVND(totalSpent)}</div>
        <div className="mt-3 flex gap-4 text-sm">
          <div>
            <div className="opacity-80">Hôm nay</div>
            <div className="font-semibold">{formatVND(todaySpent)}</div>
          </div>
          <div>
            <div className="opacity-80">Giao dịch</div>
            <div className="font-semibold">{txs.length}</div>
          </div>
        </div>
      </div>

      {/* Ngân sách */}
      {totalBudget && (
        <button
          onClick={() => nav('/budget')}
          className="w-full bg-white dark:bg-gray-800 rounded-xl p-4 text-left shadow-sm border border-gray-200 dark:border-gray-700"
        >
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-600 dark:text-gray-300">Ngân sách tháng</span>
            <span className={`font-semibold ${budgetPct >= 100 ? 'text-red-500' : 'text-gray-800 dark:text-gray-100'}`}>
              {budgetPct.toFixed(0)}%
            </span>
          </div>
          <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${budgetPct >= 100 ? 'bg-red-500' : budgetPct >= 80 ? 'bg-orange-500' : 'bg-sky-500'}`}
              style={{ width: `${budgetPct}%` }}
            />
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            {formatVND(totalSpent)} / {formatVND(totalBudget.amount)}
          </div>
        </button>
      )}

      {/* Streak & No-spend */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-3 border border-gray-200 dark:border-gray-700">
          <div className="text-xs text-gray-500 dark:text-gray-400">🔥 Chuỗi ngày</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{streak}</div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-3 border border-gray-200 dark:border-gray-700">
          <div className="text-xs text-gray-500 dark:text-gray-400">🎯 Ngày không chi</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{noSpendDays}</div>
        </div>
      </div>

      {/* Danh sách giao dịch */}
      <div className="space-y-4">
        {groupedByDate.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <div className="text-4xl mb-2">📭</div>
            <div>Chưa có khoản chi nào</div>
            <button onClick={() => nav('/add')} className="mt-4 text-sky-500 font-medium">+ Thêm khoản chi đầu tiên</button>
          </div>
        )}
        {groupedByDate.map(([date, list]) => {
          const total = list.reduce((s, t) => s + t.amount, 0);
          return (
            <div key={date}>
              <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 px-2 mb-1">
                <span>{date === todayStr() ? 'Hôm nay' : date.split('-').reverse().join('/')}</span>
                <span>{formatVND(total)}</span>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
                {list.map(t => (
                  <TransactionItem
                    key={t.id}
                    tx={t}
                    category={catMap.get(t.categoryId)}
                    onClick={() => nav(`/add?id=${t.id}`)}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function monthRangeLocal(m: string) {
  const [y, mo] = m.split('-').map(Number);
  const days = new Date(y, mo, 0).getDate();
  return { start: `${m}-01`, end: `${m}-${String(days).padStart(2, '0')}` };
}