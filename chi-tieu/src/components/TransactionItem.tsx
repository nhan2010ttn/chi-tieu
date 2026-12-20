import type { Transaction, Category } from '../types';
import { formatVND } from '../utils/format';
import { formatDateVN } from '../utils/date';

interface Props {
  tx: Transaction;
  category?: Category;
  onClick?: () => void;
}

export default function TransactionItem({ tx, category, onClick }: Props) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 active:bg-gray-100 dark:active:bg-gray-700 transition rounded-lg text-left"
    >
      <div
        className="w-11 h-11 rounded-full flex items-center justify-center text-xl shrink-0"
        style={{ backgroundColor: (category?.color || '#64748b') + '25' }}
      >
        {category?.icon || '📦'}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-gray-900 dark:text-gray-100 truncate">
          {category?.name || 'Khác'}
        </div>
        <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
          {tx.note || formatDateVN(tx.dateStr)}
          {tx.tags && tx.tags.length > 0 && (
            <span className="ml-1">· {tx.tags.map(t => '#' + t).join(' ')}</span>
          )}
        </div>
      </div>
      <div className="text-right shrink-0">
        <div className="font-semibold text-red-500 dark:text-red-400">
          -{formatVND(tx.amount)}
        </div>
        {tx.image && <div className="text-xs text-gray-400">📎</div>}
      </div>
    </button>
  );
}