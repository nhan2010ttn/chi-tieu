import { useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useCategories, useTemplates } from '../hooks/useDB';
import CategoryPicker from '../components/CategoryPicker';
import { db } from '../db/database';
import { todayStr } from '../utils/date';
import { formatNumber, parseAmount, formatVND } from '../utils/format';
import { checkBudgetAlert } from '../hooks/useNotification';
import type { Transaction } from '../types';

export default function AddTransaction() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const editId = params.get('id');
  const categories = useCategories();
  const templates = useTemplates();

  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState<number>(0);
  const [dateStr, setDateStr] = useState(todayStr());
  const [note, setNote] = useState('');
  const [tags, setTags] = useState('');
  const [image, setImage] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editId) {
      db.transactions.get(Number(editId)).then(t => {
        if (t) {
          setAmount(String(t.amount));
          setCategoryId(t.categoryId);
          setDateStr(t.dateStr);
          setNote(t.note || '');
          setTags((t.tags || []).join(' '));
          setImage(t.image);
        }
      });
    }
  }, [editId]);

  useEffect(() => {
    if (categoryId === 0 && categories.length > 0) {
      setCategoryId(categories[0].id!);
    }
  }, [categories, categoryId]);

  const handleSave = async () => {
    if (!amount || parseAmount(amount) <= 0) return alert('Nhập số tiền');
    if (!categoryId) return alert('Chọn danh mục');
    setSaving(true);

    const data: Transaction = {
      amount: parseAmount(amount),
      categoryId,
      dateStr,
      createdAt: new Date().toISOString(),
      note: note.trim() || undefined,
      tags: tags.trim()
        ? tags.trim().split(/\s+/).filter(x => x.length > 0)
        : undefined,
      image,
      deleted: false
    };

    if (editId) {
      await db.transactions.put({ ...data, id: Number(editId) });
    } else {
      await db.transactions.add(data);
      await checkBudgetAlert();
    }

    setSaving(false);
    nav(-1);
  };

  const handleDelete = async () => {
    if (!editId) return;
    if (!confirm('Xóa khoản chi này?')) return;
    const id = Number(editId);
    const existing = await db.transactions.get(id);
    if (existing) {
      await db.transactions.put({ ...existing, deleted: true });
    }
    nav(-1);
    setTimeout(async () => {
      const t = await db.transactions.get(id);
      if (t?.deleted) await db.transactions.delete(id);
    }, 5000);
  };

  const handleImage = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return alert('Ảnh tối đa 2MB');
    const reader = new FileReader();
    reader.onload = () => setImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const applyTemplate = (t: { amount: number; categoryId: number }) => {
    setAmount(String(t.amount));
    setCategoryId(t.categoryId);
  };

  return (
    <div className="p-4 space-y-4 pb-24">
      <div className="flex items-center justify-between">
        <button onClick={() => nav(-1)} className="text-sky-500">← Quay lại</button>
        <h1 className="font-bold text-lg text-gray-900 dark:text-gray-100">
          {editId ? 'Sửa khoản chi' : 'Thêm khoản chi'}
        </h1>
        {editId ? (
          <button onClick={handleDelete} className="text-red-500 text-sm">Xóa</button>
        ) : (
          <span />
        )}
      </div>

      {/* Amount */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 border border-gray-200 dark:border-gray-700">
        <label className="text-xs text-gray-500 dark:text-gray-400">Số tiền</label>
        <div className="flex items-baseline gap-2 mt-1">
          <input
            type="text"
            inputMode="numeric"
            value={amount}
            onChange={e => setAmount(formatNumber(parseAmount(e.target.value)))}
            placeholder="0"
            autoFocus
            className="flex-1 text-3xl font-bold bg-transparent border-none outline-none text-gray-900 dark:text-gray-100 placeholder-gray-300"
          />
          <span className="text-2xl text-gray-400">₫</span>
        </div>
      </div>

      {/* Templates */}
      {templates.length > 0 && !editId && (
        <div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">Mẫu nhanh</div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {templates.map(t => (
              <button
                key={t.id}
                onClick={() => applyTemplate(t)}
                className="shrink-0 px-3 py-2 rounded-full bg-gray-100 dark:bg-gray-700 text-sm text-gray-700 dark:text-gray-200"
              >
                {t.name} · {formatVND(t.amount)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Category */}
      <div>
        <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">Danh mục</div>
        <CategoryPicker categories={categories} selectedId={categoryId} onSelect={setCategoryId} />
      </div>

      {/* Date */}
      <div>
        <label className="text-xs text-gray-500 dark:text-gray-400">Ngày</label>
        <input
          type="date"
          value={dateStr}
          onChange={e => setDateStr(e.target.value)}
          className="w-full mt-1 p-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100"
        />
      </div>

      {/* Note */}
      <div>
        <label className="text-xs text-gray-500 dark:text-gray-400">Ghi chú</label>
        <input
          type="text"
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder="VD: Cơm trưa công ty"
          className="w-full mt-1 p-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100"
        />
      </div>

      {/* Tags */}
      <div>
        <label className="text-xs text-gray-500 dark:text-gray-400">Tag (cách nhau bằng dấu cách)</label>
        <input
          type="text"
          value={tags}
          onChange={e => setTags(e.target.value)}
          placeholder="dulich congviec"
          className="w-full mt-1 p-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100"
        />
      </div>

      {/* Image */}
      <div>
        <label className="text-xs text-gray-500 dark:text-gray-400">Ảnh hóa đơn (tùy chọn)</label>
        <input type="file" accept="image/*" onChange={handleImage} className="w-full mt-1 text-sm" />
        {image && (
          <div className="mt-2 relative inline-block">
            <img src={image} className="max-h-32 rounded-lg" />
            <button
              onClick={() => setImage(undefined)}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 text-xs"
            >
              ×
            </button>
          </div>
        )}
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full py-3 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 text-white font-semibold shadow-lg active:scale-[0.98] transition disabled:opacity-50"
      >
        {saving ? 'Đang lưu...' : editId ? 'Cập nhật' : 'Lưu khoản chi'}
      </button>
    </div>
  );
}
