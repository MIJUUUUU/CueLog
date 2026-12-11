import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SelectionAnchor, toolbarPosition } from '../core/selection';
import { theme } from '../theme';
export default function SelectionTools({
  anchor,
  children,
  onClose,
}: {
  anchor?: SelectionAnchor;
  children: React.ReactNode;
  onClose: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 360, height: 60 });
  useLayoutEffect(() => {
    if (!root.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height }),
    );
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const dismiss = (e: Event) => {
      const target = e.target as Element | null;
      if (target?.closest?.('#script-format-controls')) return;
      if (!root.current?.contains(target as Node)) onClose();
    };
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', dismiss);
    window.addEventListener('resize', onClose);
    document.addEventListener('scroll', dismiss, true);
    return () => {
      document.removeEventListener('keydown', key);
      document.removeEventListener('pointerdown', dismiss);
      window.removeEventListener('resize', onClose);
      document.removeEventListener('scroll', dismiss, true);
    };
  }, [onClose]);
  const position = toolbarPosition(
    anchor || { left: window.innerWidth / 2 - 180, top: 100, bottom: 130 },
    { width: window.innerWidth, height: window.innerHeight },
    size,
  );
  return createPortal(
    <div
      ref={root}
      role="region"
      aria-label="선택한 대본 편집 도구"
      style={{
        position: 'fixed',
        ...position,
        zIndex: 1000,
        width: 'max-content',
        maxWidth: 'calc(100vw - 16px)',
        maxHeight: 'calc(100vh - 16px)',
        overflowY: 'auto',
        background: theme.colors.surface,
        border: `1px solid ${theme.colors.border}`,
        borderRadius: 26,
        boxShadow: '0 8px 30px rgba(25,31,40,.16)',
      }}
      onPointerDown={(e) => {
        if (!(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) e.preventDefault();
      }}
    >
      {children}
    </div>,
    document.body,
  );
}
