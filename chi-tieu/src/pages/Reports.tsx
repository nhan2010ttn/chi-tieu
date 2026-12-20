import { useState, useMemo } from 'react';
import { useTransactionsByMonth, useCategories } from '../hooks/useDB';
import { currentMonthStr, addMonths, formatMonthVN, daysInMonth, monthRange } from '../utils/date';
import { formatVND } from '../utils/format';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { db } from '../db/database';
import { useLiveQuery } from 'dexie-react-hooks';
import TransactionItem from '../components/TransactionItem';

export default function Reports() {
  const [month, setMonth] = useState(currentMonthStr());
  const txs = useTransactionsByMonth(month);
  const categories = useCategories();
  const catMap = useMemo(() => new Map(categories.map(c => [c.id!, c])), [categories]);

  const total = txs.reduce((s, t) => s + t.amount, 0);

  // Pie data
  const pieData = useMemo(() => {
    const map = new Map<number, number>();
    txs.forEach(t => map.set(t.categoryId, (map.get(t.categoryId) || 0) + t.amount));
    return Array.from(map.entries()).map(([cid, val]) => {
      const cat = catMap.get(cid);
      return { name: cat?.name || 'Khác', value: val, color: cat?.color || '#64748b' };
    }).sort((a, b) => b.value - a.value);
  }, [txs, catMap]);

  // Bar data theo ngày
  const barData = useMemo(() => {
    const days = daysInMonth(month);
    const arr = Array.from({ length: days }, (_, i) => ({ day: i + 1, amount: 0 }));
    txs.forEach(t => {
      const d = parseInt(t.dateStr.split('-')[2]);
      arr[d - 1].amount += t.amount;
    });
    return arr;
  }, [txs, month]);

  // So sánh tháng trước
  const prevMonth = addMonths(month, -1);
  const prevTotal = useLiveQuery(async () => {
    const { start, end } = monthRange(prevMonth);
    const list = await db.transactions
      .filter(t => !t.deleted && t.dateStr >= start && t.dateStr <= end)
      .toArray();
    return list.reduce((s, t) => s + t.amount, 0);
  }, [prevMonth]) ?? 0;

  const diffPct = prevTotal > 0 ? ((total - prevTotal) / prevTotal) * 100 : 0;

  // Dự báo cuối tháng
  const forecast = useMemo(() => {
    if (month !== currentMonthStr()) return null;
    const today = new Date().getDate();
    const days = daysInMonth(month);
    if (today < 3) return null;
    const avg = total / today;
    return avg * days;
  }, [total, month]);

  // Top 3
  const top3 = pieData.slice(0, 3);

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => setMonth(m => addMonths(m, -1))} className="p-2 text-gray-500">‹</button>
        <h1 className="font-bold text-lg text-gray-900 dark:text-gray-100">Báo cáo {formatMonthVN(month)}</h1>
        <button onClick={() => setMonth(m => addMonths(m, 1))} className="p-2 text-gray-500">›</button>
      </div>

      {/* Summary */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
        <div className="text-sm text-gray-500 dark:text-gray-400">Tổng chi</div>
        <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{formatVND(total)}</div>
        {prevTotal > 0 && (
          <div className={`text-sm mt-1 ${diffPct >= 0 ? 'text-red-500' : 'text-green-500'}`}>
            {diffPct >= 0 ? '▲' : '▼'} {Math.abs(diffPct).toFixed(1)}% so với tháng trước
          </div>
        )}
        {forecast !== null && (
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            🔮 Dự kiến cuối tháng: {formatVND(Math.round(forecast))}
          </div>
        )}
      </div>

      {/* Pie */}
      {pieData.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
          <div className="font-semibold mb-2 text-gray-900 dark:text-gray-100">Theo danh mục</div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={90}>
                {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
              <Tooltip formatter={(v: any) => formatVND(v)} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1 mt-2">
            {pieData.map((d, i) => (
              <div key={i} className="flex items-center gap-2 text-sm">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: d.color }} />
                <span className="flex-1 text-gray-700 dark:text-gray-300">{d.name}</span>
                <span className="text-gray-500 dark:text-gray-400">{formatVND(d.value)}</span>
                <span className="text-xs text-gray-400 w-12 text-right">
                  {((d.value / total) * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bar */}
      {txs.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
          <div className="font-semibold mb-2 text-gray-900 dark:text-gray-100">Theo ngày</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={barData}>
              <XAxis dataKey="day" tick={{ fontSize: 10 }} />
              <YAxis hide />
              <Tooltip formatter={(v: any) => formatVND(v)} labelFormatter={(l) => `Ngày ${l}`} />
              <Bar dataKey="amount" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Top 3 */}
      {top3.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
          <div className="font-semibold mb-2 text-gray-900 dark:text-gray-100">Top 3 khoản chi lớn nhất</div>
          <div className="space-y-2">
            {top3.map((d, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-lg">{catMap.get(pieData[i] ? [...catMap.values()].find(c => c.name === d.name)?.id! : 0)?.icon || '🏆'}</span>
                <span className="flex-1 text-gray-700 dark:text-gray-300">{d.name}</span>
                <span className="font-semibold text-gray-900 dark:text-gray-100">{formatVND(d.value)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Danh sách đầy đủ */}
      {txs.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
          {txs.sort((a, b) => b.dateStr.localeCompare(a.dateStr)).map(t => (
            <TransactionItem key={t.id} tx={t} category={catMap.get(t.categoryId)} />
          ))}
        </div>
      )}

      {txs.length === 0 && (
        <div className="text-center py-12 text-gray-400">Chưa có dữ liệu tháng này</div>
      )}
    </div>
  );
}