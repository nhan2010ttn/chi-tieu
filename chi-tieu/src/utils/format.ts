export const formatVND = (n: number): string =>
  n.toLocaleString('vi-VN') + ' ₫';

export const formatNumber = (n: number): string =>
  n.toLocaleString('vi-VN');

export const parseAmount = (s: string): number => {
  const digits = s.replace(/[^\d]/g, '');
  return digits ? parseInt(digits, 10) : 0;
};