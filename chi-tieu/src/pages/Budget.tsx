import { useState, useMemo } from 'react';
import { useCategories, useBudgets, useTransactionsByMonth } from '../hooks/useDB';
import { currentMonthStr, addMonths, formatMonthVN } from '../utils/date';
import { formatVND, formatNumber, parseAmount } from '../utils/format';
import { db } from '../db/database';
import Modal from '../components/Modal';

export default function Budget() {
  const [month, setMonth] = useState(currentMonthStr());
  const [editOpen, setEditOpen] = useState(false);
  const [editCat, setEditCat] = useState<number | null>(null);
  const [editAmount, setEditAmount] = useState('');

  const budgets = useBudgets(month);
  const categories = useCategories();
  const txs = useTransactionsByMonth(month);

  const spentByCat = useMemo(() => {
    const m = new Map<number, number>();
    txs.forEach(t => m.set(t.categoryId, (m.get(t.categoryId) || 0) + t.amount));
    return m;
  }, [txs]);

  const totalSpent = txs.reduce((s, t) => s + t.amount, 0);
  const totalBudget = budgets.find(b => b.categoryId === null);

  const openEdit = (catId: number | null) => {
    const b = budgets.find(x => x.categoryId === catId);
    setEditCat(catId);
    setEditAmount(b ? String(b.amount) : '');
    setEditOpen(true);
  };

  const saveBudget = async () => {
    const amt = parseAmount(editAmount);
    if (amt <= 0) return alert('Nhập số tiền');
    const existing = budgets.find(b => b.categoryId === editCat);
    if (existing) {
      await db.budgets.update(existing.id!, { amount: amt });
    } else {
      await db.budgets.add({ categoryId: editCat, amount: amt, month });
    }
    setEditOpen(false);
  };

  const removeBudget = async () => {
    const existing = budgets.find(b => b.categoryId === editCat);
    if (existing) await db.budgets.delete(existing.id!);
    setEditOpen(false);
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => setMonth(m => addMonths(m, -1))} className="p-2 text-gray-500">‹</button>
        <h1 className="font-bold text-lg text-gray-900 dark:text-gray-100">Ngân sách {formatMonthVN(month)}</h1>
        <button onClick={() => setMonth(m => addMonths(m, 1))} className="p-2 text-gray-500">›</button>
      </div>

      {/* Total budget */}
      <button
        onClick={() => openEdit(null)}
        className="w-full bg-gradient-to-br from-sky-500 to-indigo-600 text-white rounded-2xl p-5 text-left shadow-lg"
      >
        <div className="text-sm opacity-90">Ngân sách tổng tháng</div>
        <div className="text-2xl font-bold mt-1">
          {totalBudget ? formatVND(totalBudget.amount) : 'Chưa đặt — chạm để đặt'}
        </div>
        {totalBudget && (
          <>
            <div className="w-full h-2 bg-white/30 rounded-full overflow-hidden mt-3">
              <div
                className={`h-full rounded-full ${totalSpent > totalBudget.amount ? 'bg-red-400' : 'bg-white'}`}
                style={{ width: `${Math.min(100, (totalSpent / totalBudget.amount) * 100)}%` }}
              />
            </div>
            <div className="text-xs mt-2 opacity-90">
              Đã chi {formatVND(totalSpent)} · còn {formatVND(Math.max(0, totalBudget.amount - totalSpent))}
            </div>
          </>
        )}
      </button>

      {/* Per category */}
      <div className="space-y-2">
        <div className="text-sm text-gray-500 dark:text-gray-400 px-1">Ngân sách từng danh mục</div>
        {categories.map(cat => {
          const b = budgets.find(x => x.categoryId === cat.id);
          const spent = spentByCat.get(cat.id!) || 0;
          const pct = b ? Math.min(100, (spent / b.amount) * 100) : 0;
          return (
            <button
              key={cat.id}
              onClick={() => openEdit(cat.id!)}
              className="w-full bg-white dark:bg-gray-800 rounded-xl p-3 border border-gray-200 dark:border-gray-700 text-left"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xl">{cat.icon}</span>
                <span className="flex-1 font-medium text-gray-900 dark:text-gray-100">{cat.name}</span>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {b ? `${formatVND(spent)} / ${formatVND(b.amount)}` : 'Chưa đặt'}
                </span>
              </div>
              {b && (
                <div className="w-full h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${pct >= 100 ? 'bg-red-500' : pct >= 80 ? 'bg-orange-500' : 'bg-sky-500'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Đặt ngân sách">
        <div className="space-y-4">
          <div>
            <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">
              {editCat === null ? 'Ngân sách tổng' : categories.find(c => c.id === editCat)?.name}
            </div>
            <input
              type="text"
              inputMode="numeric"
              value={editAmount}
              onChange={e => setEditAmount(formatNumber(parseAmount(e.target.value)))}
              placeholder="0"
              autoFocus
              className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-gray-100 text-2xl font-bold"
            />
          </div>
          <div className="flex gap-2">
            <button onClick={removeBudget} className="flex-1 py-3 rounded-xl bg-red-50 dark:bg-red-900/30 text-red-600 font-medium">
              Xóa
            </button>
            <button onClick={saveBudget} className="flex-1 py-3 rounded-xl bg-sky-500 text-white font-medium">
              Lưu
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}