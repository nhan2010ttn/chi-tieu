import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import type { Transaction } from '../types';

export function useTransactions() {
  return useLiveQuery(
    () => db.transactions.filter(t => !t.deleted).reverse().sortBy('dateStr'),
    []
  ) ?? [];
}

export function useTransactionsByMonth(monthStr: string): Transaction[] {
  const { start, end } = monthRange(monthStr);
  return useLiveQuery(
    () => db.transactions
      .filter(t => !t.deleted && t.dateStr >= start && t.dateStr <= end)
      .toArray(),
    [monthStr]
  ) ?? [];
}

export function useCategories() {
  return useLiveQuery(() => db.categories.toArray(), []) ?? [];
}

export function useBudgets(monthStr: string) {
  return useLiveQuery(
    () => db.budgets.where('month').equals(monthStr).toArray(),
    [monthStr]
  ) ?? [];
}

export function useTemplates() {
  return useLiveQuery(() => db.templates.toArray(), []) ?? [];
}

import { monthRange } from '../utils/date';