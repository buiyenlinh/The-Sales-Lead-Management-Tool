import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react';
import { ToastContext, type ToastType } from '@/components/ui/toast-context';

type ToastItem = {
  id: number;
  type: ToastType;
  message: string;
};

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info') => {
      const id = nextId.current++;
      setToasts((current) => [...current.slice(-3), { id, type, message }]);
      timers.current.push(setTimeout(() => dismissToast(id), type === 'error' ? 6000 : 4000));
    },
    [dismissToast],
  );

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
    },
    [],
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        className="fixed right-4 top-4 z-[100] flex w-[min(360px,calc(100vw-32px))] flex-col gap-2"
        aria-label="Notifications"
      >
        {toasts.map((toast) => {
          const Icon =
            toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? CircleAlert : Info;
          const handleDismiss = () => dismissToast(toast.id);

          return (
            <div
              key={toast.id}
              className={`flex items-start gap-2.5 rounded-md border px-3.5 py-3 shadow-[0_12px_35px_rgba(34,49,40,.16)] ${
                toast.type === 'error'
                  ? 'border-[#e8c7bb] bg-[#fffaf7] text-[#8d4937]'
                  : toast.type === 'success'
                    ? 'border-[#cadfd0] bg-[#f7fbf8] text-[#245c4b]'
                    : 'border-[#dfe4dc] bg-white text-[#52635a]'
              }`}
              role="status"
            >
              <Icon className="mt-0.5 shrink-0" size={17} aria-hidden="true" />
              <p className="m-0 flex-1 text-[12px] leading-[1.45]">{toast.message}</p>
              <button
                type="button"
                className="grid size-5 shrink-0 place-items-center rounded-sm opacity-70 transition hover:bg-black/5 hover:opacity-100"
                aria-label="Dismiss notification"
                onClick={handleDismiss}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};
