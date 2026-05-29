'use client';
import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, AlertCircle, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ToastType = 'success' | 'error' | 'info';

interface ToastProps {
  message: string;
  type?:   ToastType;
  onClose?: () => void;
  duration?: number;
}

export function Toast({ message, type = 'success', onClose, duration = 4000 }: ToastProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => { setVisible(false); onClose?.(); }, duration);
    return () => clearTimeout(t);
  }, [duration, onClose]);

  if (!visible) return null;

  const icons = {
    success: <CheckCircle size={18} className="text-green-600 shrink-0" />,
    error:   <XCircle    size={18} className="text-red-600 shrink-0" />,
    info:    <AlertCircle size={18} className="text-blue-600 shrink-0" />,
  };

  const styles = {
    success: 'bg-green-50 border-green-200 text-green-800',
    error:   'bg-red-50 border-red-200 text-red-800',
    info:    'bg-blue-50 border-blue-200 text-blue-800',
  };

  return (
    <div className={cn('flex items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg animate-slide-up', styles[type])}>
      {icons[type]}
      <span className="flex-1">{message}</span>
      <button onClick={() => { setVisible(false); onClose?.(); }} className="ml-2 opacity-60 hover:opacity-100">
        <X size={14} />
      </button>
    </div>
  );
}

// ── Toast container (fixed bottom-right) ─────────────────────────────────────
interface ToastItem { id: string; message: string; type: ToastType; }

let _setToasts: React.Dispatch<React.SetStateAction<ToastItem[]>> | null = null;

export function toast(message: string, type: ToastType = 'success') {
  _setToasts?.((prev) => [...prev, { id: Date.now().toString(), message, type }]);
}

export function ToastProvider() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  _setToasts = setToasts;

  return (
    <div className="fixed bottom-6 right-4 left-4 md:left-auto md:w-96 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto">
          <Toast
            message={t.message}
            type={t.type}
            onClose={() => setToasts((p) => p.filter((x) => x.id !== t.id))}
          />
        </div>
      ))}
    </div>
  );
}
