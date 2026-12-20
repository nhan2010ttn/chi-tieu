import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import AddTransaction from './pages/AddTransaction';
import Reports from './pages/Reports';
import Budget from './pages/Budget';
import Calendar from './pages/Calendar';
import Settings from './pages/Settings';
import PinLock from './pages/PinLock';
import { ensureDefaults } from './db/defaults';
import { getSetting } from './db/database';

export default function App() {
  const [ready, setReady] = useState(false);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    (async () => {
      await ensureDefaults();
      const pinHash = await getSetting<string>('pinHash', '');
      const unlocked = sessionStorage.getItem('unlocked') === '1';
      if (pinHash && !unlocked) setLocked(true);
      setReady(true);
    })();
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-sky-500 text-lg">Đang tải...</div>
      </div>
    );
  }

  if (locked) return <PinLock onUnlock={() => setLocked(false)} />;

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/add" element={<AddTransaction />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/budget" element={<Budget />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}