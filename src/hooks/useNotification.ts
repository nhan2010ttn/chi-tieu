import { db, getSetting, setSetting } from '../db/database';
import { todayStr, currentMonthStr } from '../utils/date';

export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  const p = await Notification.requestPermission();
  return p === 'granted';
}

export function showNotification(title: string, body: string, tag = 'ct') {
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(title, {
      body,
      icon: new URL('/pwa-192x192.png', location.href).href,
      badge: new URL('/pwa-192x192.png', location.href).href,
      tag,
      silent: false
    });
  } catch (e) { console.warn('Notif failed', e); }
}

/** Kiểm tra nhắc ghi chép mỗi ngày — gọi khi app mở */
export async function checkDailyReminder() {
  if (Notification.permission !== 'granted') return;
  const cfg = await getSetting<any>('notifications', {});
  if (!cfg.daily?.enabled) return;

  const [h, m] = (cfg.daily.time || '21:00').split(':').map(Number);
  const now = new Date();
  const sched = new Date(); sched.setHours(h, m, 0, 0);
  if (now < sched) return;

  const lastSent = await getSetting<string>('lastReminderDay', '');
  const today = todayStr();
  if (lastSent === today) return;

  // đếm giao dịch hôm nay
  const count = await db.transactions
    .where('dateStr').equals(today)
    .and(t => !t.deleted).count();

  if (count === 0) {
    showNotification('💰 Nhắc ghi chi tiêu', 'Hôm nay bạn chưa ghi khoản chi nào. Ghi ngay nhé!', 'daily');
  }
  await setSetting('lastReminderDay', today);
}

/** Cảnh báo vượt ngân sách tháng — gọi sau khi thêm giao dịch */
export async function checkBudgetAlert() {
  if (Notification.permission !== 'granted') return;
  const cfg = await getSetting<any>('notifications', {});
  if (!cfg.budgetAlert?.enabled) return;

  const month = currentMonthStr();
  const totalBudget = await db.budgets.where('month').equals(month)
    .filter(b => b.categoryId === null).first();
  if (!totalBudget) return;

  const txs = await db.transactions
    .filter(t => !t.deleted && t.dateStr.startsWith(month))
    .toArray();
  const spent = txs.reduce((s, t) => s + t.amount, 0);

  if (spent > totalBudget.amount) {
    const lastKey = 'budgetAlert_' + month;
    const lastSent = await getSetting<string>(lastKey, '');
    const dayKey = todayStr();
    if (lastSent === dayKey) return;  // chỉ nhắc 1 lần/ngày

    showNotification(
      '⚠️ Vượt ngân sách!',
      `Đã chi ${spent.toLocaleString('vi-VN')}₫ / ${totalBudget.amount.toLocaleString('vi-VN')}₫`,
      'budget'
    );
    await setSetting(lastKey, dayKey);
  }
}

/** Báo cáo tuần (Chủ nhật) */
export async function checkWeeklyReport() {
  if (Notification.permission !== 'granted') return;
  const cfg = await getSetting<any>('notifications', {});
  if (!cfg.weekly?.enabled) return;
  const now = new Date();
  if (now.getDay() !== 0) return;  // chỉ CN
  const last = await getSetting<string>('lastWeekly', '');
  const today = todayStr();
  if (last === today) return;

  const weekStart = new Date(now); weekStart.setDate(now.getDate() - 6);
  const txs = await db.transactions
    .filter(t => !t.deleted && t.dateStr >= toDateStr(weekStart))
    .toArray();
  const total = txs.reduce((s, t) => s + t.amount, 0);
  showNotification('📊 Báo cáo tuần', `Tuần này bạn đã chi ${total.toLocaleString('vi-VN')}₫`, 'weekly');
  await setSetting('lastWeekly', today);
}

/** Báo cáo tháng (ngày đầu tháng mới) */
export async function checkMonthlyReport() {
  if (Notification.permission !== 'granted') return;
  const cfg = await getSetting<any>('notifications', {});
  if (!cfg.monthly?.enabled) return;
  const now = new Date();
  if (now.getDate() > 2) return;  // chỉ chạy ngày 1-2

  const month = currentMonthStr();
  const last = await getSetting<string>('lastMonthly', '');
  if (last === month) return;

  // tháng trước
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonth = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;
  const txs = await db.transactions
    .filter(t => !t.deleted && t.dateStr.startsWith(prevMonth))
    .toArray();
  const total = txs.reduce((s, t) => s + t.amount, 0);
  showNotification('📈 Báo cáo tháng', `Tháng trước bạn đã chi ${total.toLocaleString('vi-VN')}₫`, 'monthly');
  await setSetting('lastMonthly', month);
}

import { toDateStr } from '../utils/date';