import { useEffect, useRef, useState } from 'react';

const TOAST_DURATION = 2800;
export type ToastKind = 'info' | 'success' | 'error';
export type ToastAction = { label: string; onPress: () => void };
export type Toast = { text: string; kind: ToastKind; id: number; action?: ToastAction };

/** One snackbar at a time; a new message replaces the old one. */
export function useToast() {
  const [toast, setToast] = useState<Toast | null>(null);
  const toastId = useRef(0);
  const notify = (text: string, kind: ToastKind = 'info', action?: ToastAction) =>
    setToast({ text, kind, action, id: ++toastId.current });
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(
      () => setToast(null),
      toast.kind === 'error' || toast.action ? TOAST_DURATION * 1.8 : TOAST_DURATION,
    );
    return () => clearTimeout(timer);
  }, [toast?.id]);
  return { toast, message: toast?.text ?? '', notify, dismiss: () => setToast(null) };
}
