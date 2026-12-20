import { NavLink, useNavigate } from 'react-router-dom';

const Tab = ({ to, icon, label }: { to: string; icon: string; label: string }) => (
  <NavLink
    to={to}
    className={({ isActive }) =>
      `flex-1 flex flex-col items-center justify-center py-2 text-xs gap-0.5 transition ${
        isActive ? 'text-sky-500 font-semibold' : 'text-gray-500 dark:text-gray-400'
      }`
    }
  >
    <span className="text-xl leading-none">{icon}</span>
    <span>{label}</span>
  </NavLink>
);

export default function BottomNav() {
  const nav = useNavigate();
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 flex items-center z-40 shadow-lg"
         style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <Tab to="/" icon="🏠" label="Tổng quan" />
      <Tab to="/calendar" icon="📅" label="Lịch" />
      <button
        onClick={() => nav('/add')}
        className="w-14 h-14 -mt-6 rounded-full bg-gradient-to-br from-sky-500 to-indigo-500 text-white text-3xl shadow-lg flex items-center justify-center active:scale-95 transition"
        aria-label="Thêm chi tiêu"
      >+</button>
      <Tab to="/reports" icon="📊" label="Báo cáo" />
      <Tab to="/settings" icon="⚙️" label="Cài đặt" />
    </nav>
  );
}