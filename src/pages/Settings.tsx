import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCategories, useTemplates } from '../hooks/useDB';
import { db, getSetting, setSetting } from '../db/database';
import { hashPin, genSalt } from '../utils/pin';
import { requestNotificationPermission } from '../hooks/useNotification';
import Modal from '../components/Modal';
import { formatVND, formatNumber, parseAmount } from '../utils/format';

export default function Settings() {
  const nav = useNavigate();
  const categories = useCategories();
  const templates = useTemplates();

  const [dark, setDark] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [notifCfg, setNotifCfg] = useState<any>({});
  const [notifPerm, setNotifPerm] = useState<string>('default');

  // category modal
  const [catOpen, setCatOpen] = useState(false);
  const [catEdit, setCatEdit] = useState<{ id?: number; name: string; icon: string; color: string }>({ name: '', icon: '📦', color: '#64748b' });

  // template modal
  const [tplOpen, setTplOpen] = useState(false);
  const [tplEdit, setTplEdit] = useState<{ id?: number; name: string; amount: string; categoryId: number }>({ name: '', amount: '', categoryId: 0 });

  // pin modal
  const [pinOpen, setPinOpen] = useState(false);
  const [pinStep, setPinStep] = useState<'new' | 'confirm'>('new');
  const [pinInput, setPinInput] = useState('');
  const [pinFirst, setPinFirst] = useState('');

  useEffect(() => {
    (async () => {
      const darkMode = await getSetting('darkMode', false);
      setDark(darkMode);
      document.documentElement.classList.toggle('dark', darkMode);

      const pinHash = await getSetting<string>('pinHash', '');
      setHasPin(!!pinHash);

      const nc = await getSetting('notifications', {});
      setNotifCfg(nc);

      if ('Notification' in window) setNotifPerm(Notification.permission);
    })();
  }, []);

  const toggleDark = async () => {
    const v = !dark;
    setDark(v);
    document.documentElement.classList.toggle('dark', v);
    await setSetting('darkMode', v);
  };

  // ===== PIN =====
  const startSetPin = () => {
    setPinStep('new'); setPinInput(''); setPinFirst(''); setPinOpen(true);
  };
  const submitPin = async () => {
    if (!/^\d{4,6}$/.test(pinInput)) return alert('PIN phải 4-6 số');
    if (pinStep === 'new') {
      setPinFirst(pinInput); setPinInput(''); setPinStep('confirm');
    } else {
      if (pinInput !== pinFirst) { alert('PIN không khớp'); setPinInput(''); setPinStep('new'); return; }
      const salt = genSalt();
      const hash = await hashPin(pinInput, salt);
      await setSetting('pinHash', hash);
      await setSetting('pinSalt', salt);
      setHasPin(true);
      setPinOpen(false);
    }
  };
  const removePin = async () => {
    if (!confirm('Xóa PIN?')) return;
    await setSetting('pinHash', '');
    setHasPin(false);
  };

  // ===== Categories =====
  const openCatEdit = (cat?: any) => {
    setCatEdit(cat ? { ...cat } : { name: '', icon: '📦', color: '#64748b' });
    setCatOpen(true);
  };
  const saveCat = async () => {
    if (!catEdit.name.trim()) return alert('Nhập tên');
    if (catEdit.id) {
      await db.categories.update(catEdit.id, { name: catEdit.name, icon: catEdit.icon, color: catEdit.color });
    } else {
      await db.categories.add({ name: catEdit.name, icon: catEdit.icon, color: catEdit.color });
    }
    setCatOpen(false);
  };
  const deleteCat = async () => {
    if (!catEdit.id) return;
    if (!confirm('Xóa danh mục này? Giao dịch cũ sẽ mất danh mục.')) return;
    await db.categories.delete(catEdit.id);
    setCatOpen(false);
  };

  // ===== Templates =====
  const openTplEdit = (tpl?: any) => {
    setTplEdit(tpl ? { id: tpl.id, name: tpl.name, amount: String(tpl.amount), categoryId: tpl.categoryId } : { name: '', amount: '', categoryId: categories[0]?.id || 0 });
    setTplOpen(true);
  };
  const saveTpl = async () => {
    if (!tplEdit.name.trim() || !tplEdit.amount || !tplEdit.categoryId) return alert('Nhập đủ thông tin');
    const data = { name: tplEdit.name, amount: parseAmount(tplEdit.amount), categoryId: tplEdit.categoryId };
    if (tplEdit.id) await db.templates.update(tplEdit.id, data);
    else await db.templates.add(data);
    setTplOpen(false);
  };
  const deleteTpl = async () => {
    if (tplEdit.id) await db.templates.delete(tplEdit.id);
    setTplOpen(false);
  };

  // ===== Notifications =====
  const enableNotifications = async () => {
    const ok = await requestNotificationPermission();
    setNotifPerm(Notification.permission);
    if (!ok) return alert('Bạn cần cho phép thông báo trong cài đặt trình duyệt');
    // bật mặc định
    const cfg = { ...notifCfg };
    if (!cfg.daily) cfg.daily = { enabled: true, time: '21:00' };
    if (!cfg.budgetAlert) cfg.budgetAlert = { enabled: true };
    if (!cfg.weekly) cfg.weekly = { enabled: true };
    if (!cfg.monthly) cfg.monthly = { enabled: true };
    setNotifCfg(cfg);
    await setSetting('notifications', cfg);
  };
  const updateNotif = async (patch: any) => {
    const cfg = { ...notifCfg, ...patch };
    setNotifCfg(cfg);
    await setSetting('notifications', cfg);
  };

  // ===== Export / Import =====
  const exportData = async () => {
    const data = {
      version: 1,
      exportedAt: new Date().toISOString(),
      transactions: await db.transactions.toArray(),
      categories: await db.categories.toArray(),
      budgets: await db.budgets.toArray(),
      templates: await db.templates.toArray(),
      settings: await db.settings.toArray()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chi-tieu-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!confirm('Import sẽ GHI ĐÈ dữ liệu hiện tại. Tiếp tục?')) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      await db.transaction('rw', [db.transactions, db.categories, db.budgets, db.templates, db.settings], async () => {
        await Promise.all([
          db.transactions.clear(), db.categories.clear(),
          db.budgets.clear(), db.templates.clear(), db.settings.clear()
        ]);
        if (data.transactions) await db.transactions.bulkAdd(data.transactions);
        if (data.categories) await db.categories.bulkAdd(data.categories);
        if (data.budgets) await db.budgets.bulkAdd(data.budgets);
        if (data.templates) await db.templates.bulkAdd(data.templates);
        if (data.settings) await db.settings.bulkAdd(data.settings);
      });
      alert('Import thành công! Ứng dụng sẽ tải lại.');
      location.reload();
    } catch (err) {
      alert('File không hợp lệ: ' + err);
    }
  };

  return (
    <div className="p-4 space-y-4">
      <h1 className="font-bold text-lg text-gray-900 dark:text-gray-100">Cài đặt</h1>

      {/* Appearance */}
      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
        <button onClick={toggleDark} className="w-full flex items-center justify-between p-4">
          <span className="text-gray-900 dark:text-gray-100">🌙 Chế độ tối</span>
          <div className={`w-11 h-6 rounded-full transition ${dark ? 'bg-sky-500' : 'bg-gray-300'} relative`}>
            <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition ${dark ? 'left-5' : 'left-0.5'}`} />
          </div>
        </button>
      </section>

      {/* Security */}
      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
        <div className="p-4 font-semibold text-gray-900 dark:text-gray-100">🔒 Bảo mật</div>
        <div className="border-t border-gray-100 dark:border-gray-700 p-4">
          {hasPin ? (
            <div className="flex gap-2">
              <button onClick={startSetPin} className="flex-1 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100">Đổi PIN</button>
              <button onClick={removePin} className="flex-1 py-2 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-600">Xóa PIN</button>
            </div>
          ) : (
            <button onClick={startSetPin} className="w-full py-2 rounded-lg bg-sky-500 text-white">Đặt mã PIN</button>
          )}
        </div>
      </section>

      {/* Notifications */}
      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
        <div className="p-4 font-semibold text-gray-900 dark:text-gray-100">🔔 Thông báo</div>
        <div className="border-t border-gray-100 dark:border-gray-700 p-4 space-y-3">
          {notifPerm !== 'granted' ? (
            <button onClick={enableNotifications} className="w-full py-2 rounded-lg bg-sky-500 text-white">
              Bật thông báo
            </button>
          ) : (
            <>
              <div className="text-xs text-gray-500 dark:text-gray-400">✅ Đã cho phép thông báo</div>
              <label className="flex items-center justify-between">
                <span className="text-gray-900 dark:text-gray-100">Nhắc ghi chép hàng ngày</span>
                <input
                  type="checkbox"
                  checked={notifCfg.daily?.enabled || false}
                  onChange={e => updateNotif({ daily: { ...notifCfg.daily, enabled: e.target.checked, time: notifCfg.daily?.time || '21:00' } })}
                  className="w-5 h-5"
                />
              </label>
              {notifCfg.daily?.enabled && (
                <input
                  type="time"
                  value={notifCfg.daily?.time || '21:00'}
                  onChange={e => updateNotif({ daily: { ...notifCfg.daily, time: e.target.value } })}
                  className="w-full p-2 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600"
                />
              )}
              <label className="flex items-center justify-between">
                <span className="text-gray-900 dark:text-gray-100">Cảnh báo vượt ngân sách</span>
                <input
                  type="checkbox"
                  checked={notifCfg.budgetAlert?.enabled || false}
                  onChange={e => updateNotif({ budgetAlert: { enabled: e.target.checked } })}
                  className="w-5 h-5"
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="text-gray-900 dark:text-gray-100">Báo cáo cuối tuần (CN)</span>
                <input
                  type="checkbox"
                  checked={notifCfg.weekly?.enabled || false}
                  onChange={e => updateNotif({ weekly: { enabled: e.target.checked } })}
                  className="w-5 h-5"
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="text-gray-900 dark:text-gray-100">Báo cáo đầu tháng</span>
                <input
                  type="checkbox"
                  checked={notifCfg.monthly?.enabled || false}
                  onChange={e => updateNotif({ monthly: { enabled: e.target.checked } })}
                  className="w-5 h-5"
                />
              </label>
              <div className="text-xs text-gray-500 dark:text-gray-400 pt-2">
                💡 Thông báo kiểm tra khi bạn mở app. Vì app hoạt động offline nên đây là cách nhắc chuẩn xác nhất.
              </div>
            </>
          )}
        </div>
      </section>

      {/* Categories */}
      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between p-4">
          <div className="font-semibold text-gray-900 dark:text-gray-100">🏷️ Danh mục</div>
          <button onClick={() => openCatEdit()} className="text-sky-500 text-sm">+ Thêm</button>
        </div>
        <div className="border-t border-gray-100 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
          {categories.map(c => (
            <button key={c.id} onClick={() => openCatEdit(c)} className="w-full flex items-center gap-3 p-3 text-left">
              <span className="text-xl">{c.icon}</span>
              <span className="flex-1 text-gray-900 dark:text-gray-100">{c.name}</span>
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color }} />
            </button>
          ))}
        </div>
      </section>

      {/* Templates */}
      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between p-4">
          <div className="font-semibold text-gray-900 dark:text-gray-100">⚡ Mẫu nhanh</div>
          <button onClick={() => openTplEdit()} className="text-sky-500 text-sm">+ Thêm</button>
        </div>
        <div className="border-t border-gray-100 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
          {templates.length === 0 && (
            <div className="p-4 text-sm text-gray-400">Chưa có mẫu nào. VD: "Cà phê 30k", "Ăn trưa 50k"</div>
          )}
          {templates.map(t => (
            <button key={t.id} onClick={() => openTplEdit(t)} className="w-full flex items-center gap-3 p-3 text-left">
              <span className="flex-1 text-gray-900 dark:text-gray-100">{t.name}</span>
              <span className="text-gray-500 dark:text-gray-400">{formatVND(t.amount)}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Data */}
      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
        <div className="p-4 font-semibold text-gray-900 dark:text-gray-100">💾 Dữ liệu</div>
        <div className="border-t border-gray-100 dark:border-gray-700 p-4 space-y-2">
          <button onClick={exportData} className="w-full py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100">
            📤 Xuất file JSON
          </button>
          <label className="block w-full py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-center cursor-pointer text-gray-900 dark:text-gray-100">
            📥 Nhập file JSON
            <input type="file" accept="application/json" onChange={importData} className="hidden" />
          </label>
          <div className="text-xs text-gray-500 dark:text-gray-400 pt-2">
            Dữ liệu lưu 100% trên máy bạn (IndexedDB). Không gửi lên server nào.
          </div>
        </div>
      </section>

      <div className="text-center text-xs text-gray-400 pb-6">Chi Tiêu v1.0 · Offline · Made with 💙</div>

      {/* ===== Modals ===== */}

      {/* Category */}
      <Modal open={catOpen} onClose={() => setCatOpen(false)} title={catEdit.id ? 'Sửa danh mục' : 'Thêm danh mục'}>
        <div className="space-y-3">
          <input
            type="text"
            value={catEdit.name}
            onChange={e => setCatEdit({ ...catEdit, name: e.target.value })}
            placeholder="Tên danh mục"
            className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-gray-100"
          />
          <div className="flex gap-3">
            <input
              type="text"
              value={catEdit.icon}
              onChange={e => setCatEdit({ ...catEdit, icon: e.target.value })}
              placeholder="Icon (emoji)"
              className="w-24 p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-center text-2xl"
            />
            <input
              type="color"
              value={catEdit.color}
              onChange={e => setCatEdit({ ...catEdit, color: e.target.value })}
              className="flex-1 h-12 rounded-xl"
            />
          </div>
          <div className="flex gap-2">
            {catEdit.id && <button onClick={deleteCat} className="flex-1 py-3 rounded-xl bg-red-50 dark:bg-red-900/30 text-red-600">Xóa</button>}
            <button onClick={saveCat} className="flex-1 py-3 rounded-xl bg-sky-500 text-white">Lưu</button>
          </div>
        </div>
      </Modal>

      {/* Template */}
      <Modal open={tplOpen} onClose={() => setTplOpen(false)} title={tplEdit.id ? 'Sửa mẫu' : 'Thêm mẫu'}>
        <div className="space-y-3">
          <input
            type="text"
            value={tplEdit.name}
            onChange={e => setTplEdit({ ...tplEdit, name: e.target.value })}
            placeholder="Tên mẫu (VD: Cà phê)"
            className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600"
          />
          <input
            type="text"
            inputMode="numeric"
            value={tplEdit.amount}
            onChange={e => setTplEdit({ ...tplEdit, amount: formatNumber(parseAmount(e.target.value)) })}
            placeholder="Số tiền"
            className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600"
          />
          <select
            value={tplEdit.categoryId}
            onChange={e => setTplEdit({ ...tplEdit, categoryId: Number(e.target.value) })}
            className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600"
          >
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
            ))}
          </select>
          <div className="flex gap-2">
            {tplEdit.id && <button onClick={deleteTpl} className="flex-1 py-3 rounded-xl bg-red-50 dark:bg-red-900/30 text-red-600">Xóa</button>}
            <button onClick={saveTpl} className="flex-1 py-3 rounded-xl bg-sky-500 text-white">Lưu</button>
          </div>
        </div>
      </Modal>

      {/* PIN */}
      <Modal open={pinOpen} onClose={() => setPinOpen(false)} title={pinStep === 'new' ? 'Đặt PIN mới' : 'Nhập lại PIN'}>
        <div className="space-y-3">
          <input
            type="password"
            inputMode="numeric"
            value={pinInput}
            onChange={e => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="••••"
            autoFocus
            className="w-full p-4 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-center text-2xl tracking-widest"
          />
          <button onClick={submitPin} className="w-full py-3 rounded-xl bg-sky-500 text-white">
            {pinStep === 'new' ? 'Tiếp tục' : 'Xác nhận'}
          </button>
        </div>
      </Modal>
    </div>
  );
}