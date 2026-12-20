import { Outlet } from 'react-router-dom';
import BottomNav from './BottomNav';
import { useEffect } from 'react';
import { checkDailyReminder, checkWeeklyReport, checkMonthlyReport, checkBudgetAlert } from '../hooks/useNotification';

export default function Layout() {
  useEffect(() => {
    // kiểm tra nhắc nhở khi mở app
    const run = async () => {
      await checkDailyReminder();
      await checkWeeklyReport();
      await checkMonthlyReport();
      await checkBudgetAlert();
    };
    run();
  }, []);

  return (
    <div className="min-h-screen pb-20 max-w-2xl mx-auto">
      <Outlet />
      <BottomNav />
    </div>
  );
}