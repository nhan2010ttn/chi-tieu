export interface Transaction {
  id?: number;
  amount: number;
  categoryId: number;
  dateStr: string;      // YYYY-MM-DD (local)
  createdAt: string;    // ISO
  note?: string;
  tags?: string[];
  image?: string;       // base64
  deleted?: boolean;
}

export interface Category {
  id?: number;
  name: string;
  icon: string;
  color: string;
  isDefault?: boolean;
}

export interface Budget {
  id?: number;
  categoryId: number | null;  // null = tổng
  amount: number;
  month: string;              // YYYY-MM
}

export interface Template {
  id?: number;
  name: string;
  categoryId: number;
  amount: number;
}

export interface Setting {
  key: string;
  value: any;
}