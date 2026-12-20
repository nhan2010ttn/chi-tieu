import { db } from './database';

export const DEFAULT_CATEGORIES = [
  { name: 'Ăn uống',  icon: '🍔', color: '#f97316', isDefault: true },
  { name: 'Đi lại',   icon: '🚗', color: '#0ea5e9', isDefault: true },
  { name: 'Hóa đơn',  icon: '💡', color: '#eab308', isDefault: true },
  { name: 'Mua sắm',  icon: '🛍️', color: '#ec4899', isDefault: true },
  { name: 'Giải trí', icon: '🎬', color: '#8b5cf6', isDefault: true },
  { name: 'Sức khỏe', icon: '💊', color: '#10b981', isDefault: true },
  { name: 'Giáo dục', icon: '📚', color: '#6366f1', isDefault: true },
  { name: 'Khác',     icon: '📦', color: '#64748b', isDefault: true }
];

export async function ensureDefaults() {
  const count = await db.categories.count();
  if (count === 0) {
    await db.categories.bulkAdd(DEFAULT_CATEGORIES);
  }
}