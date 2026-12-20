import Dexie, { Table } from 'dexie';
import type { Transaction, Category, Budget, Template, Setting } from '../types';

class AppDB extends Dexie {
  transactions!: Table<Transaction>;
  categories!: Table<Category>;
  budgets!: Table<Budget>;
  templates!: Table<Template>;
  settings!: Table<Setting>;

  constructor() {
    super('ChiTieuDB');
    this.version(1).stores({
      transactions: '++id, dateStr, categoryId, deleted',
      categories: '++id, name',
      budgets: '++id, categoryId, month',
      templates: '++id, name',
      settings: 'key'
    });
  }
}

export const db = new AppDB();

export async function getSetting<T = any>(key: string, defaultValue?: T): Promise<T> {
  const s = await db.settings.get(key);
  return s ? (s.value as T) : (defaultValue as T);
}

export async function setSetting(key: string, value: any) {
  await db.settings.put({ key, value });
}