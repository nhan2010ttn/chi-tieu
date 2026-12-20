import { useState } from 'react';
import { getSetting } from '../db/database';
import { hashPin } from '../utils/pin';

interface Props { onUnlock: () => void; }

export default function PinLock({ onUnlock }: Props) {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState(false);

  const tryUnlock = async () => {
    const hash = await getSetting<string>('pinHash', '');
    const salt = await getSetting<string>('pinSalt', '');
    const tryHash = await hashPin(pin, salt);
    if (tryHash === hash) {
      sessionStorage.setItem('unlocked', '1');
      onUnlock();
    } else {
      setErr(true); setPin('');
      setTimeout(() => setErr(false), 1500);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-gradient-to-br from-sky-500 to-indigo-600">
      <div className="text-6xl mb-4">🔒</div>
      <div className="text-white font-semibold text-lg mb-6">Nhập mã PIN để mở khóa</div>
      <div className="w-full max-w-xs space-y-3">
        <input
          type="password"
          inputMode="numeric"
          value={pin}
          onChange={e => { setPin(e.target.value.replace(/\D/g, '').slice(0, 6)); setErr(false); }}
          autoFocus
          className={`w-full p-4 rounded-2xl text-center text-2xl tracking-widest bg-white/95 ${err ? 'ring-2 ring-red-500' : ''}`}
        />
        {err && <div className="text-center text-white text-sm">Sai PIN, thử lại</div>}
        <button onClick={tryUnlock} className="w-full py-3 rounded-2xl bg-white text-sky-600 font-semibold">
          Mở khóa
        </button>
      </div>
    </div>
  );
}