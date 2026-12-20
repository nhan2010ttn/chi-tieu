export const toDateStr = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const todayStr = () => toDateStr(new Date());

export const toMonthStr = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

export const currentMonthStr = () => toMonthStr(new Date());

export const daysInMonth = (monthStr: string): number => {
  const [y, m] = monthStr.split('-').map(Number);
  return new Date(y, m, 0).getDate();
};

export const monthRange = (monthStr: string): { start: string; end: string } => {
  const days = daysInMonth(monthStr);
  return { start: `${monthStr}-01`, end: `${monthStr}-${String(days).padStart(2, '0')}` };
};

export const formatDateVN = (dateStr: string): string => {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
};

export const formatMonthVN = (monthStr: string): string => {
  const [y, m] = monthStr.split('-');
  return `Tháng ${Number(m)}/${y}`;
};

export const addMonths = (monthStr: string, delta: number): string => {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return toMonthStr(d);
};