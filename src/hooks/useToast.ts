import { useEffect, useRef, useState } from 'react';

const TOAST_DURATION = 2500;

export function useToast() {
  const [message, setMessage] = useState<{ text: string; id: number } | null>(null);
  const toastId = useRef(0);
  const notify = (text: string) => setMessage({ text, id: ++toastId.current });
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), TOAST_DURATION);
    return () => clearTimeout(timer);
  }, [message?.id]);
  return { message: message?.text ?? '', notify };
}
