import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Image } from 'react-native';
import { theme } from '../theme';
import { FORMAT_BAR_ID } from './scriptEditorTypes';

const c = theme.colors;
const mascot = require('../../assets/brand/cuelog-mascot-v1.png');
const OFF_KEY = 'cuelog:tour:workspace'; // '1' = "다시 보지 않기"
const SEEN_KEY = 'cuelog:tour:workspace:seen'; // shown once per browser session

/** Settings: is the feature guide on? */
export function isTourOn() {
  try {
    return localStorage.getItem(OFF_KEY) !== '1';
  } catch {
    return true;
  }
}
/** Settings: turn the guide on (it shows again on the next visit to the script page) or off. */
export function setTourOn(on: boolean) {
  try {
    if (on) {
      localStorage.removeItem(OFF_KEY);
      sessionStorage.removeItem(SEEN_KEY);
    } else localStorage.setItem(OFF_KEY, '1');
  } catch {}
}

/** Each step points at an element by its id (React Native `nativeID`). */
const STEPS = [
  {
    target: 'tour-pages',
    title: '페이지 목록',
    body: '페이지를 한눈에 보고 이동하거나, 새 페이지를 추가할 수 있어요.',
  },
  { target: 'tour-slide', title: '발표 자료', body: 'PDF를 불러오면 지금 페이지의 자료가 여기에 보여요.' },
  {
    target: 'tour-script',
    title: '발표 대본',
    body: '자료를 보며 이 페이지에서 할 말을 적어요. 쓰는 대로 자동 저장돼요.',
  },
  {
    target: FORMAT_BAR_ID,
    title: '서식 바',
    body: '글자를 드래그해 선택한 뒤 형광펜·밑줄·색·크기·메모를 넣어요. ⌘B 굵게, ⌘U 밑줄 같은 단축키도 있어요.',
  },
  { target: 'tour-font', title: '본문 크기', body: '대본 전체의 글자 크기를 10~40 사이에서 바꿔요.' },
  { target: 'tour-settings', title: '발표 설정', body: '발표 제목과 목표 시간을 바꾸거나 발표를 삭제할 수 있어요.' },
  { target: 'tour-complete', title: '완성', body: '대본을 다 썼다면 완성을 눌러요. 그다음 연습을 시작할 수 있어요.' },
];

type Box = { left: number; top: number; width: number; height: number };
const CARD_W = 340;
const GAP = 14;

function storage(kind: 'local' | 'session') {
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * First visit to the script page: dims the screen and highlights one part at a time with a short explanation.
 * Clicking anywhere goes to the next part. "다시 보지 않기" turns it off for good; otherwise it shows once per session.
 */
export default function WorkspaceTour() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [never, setNever] = useState(false);
  const [card, setCard] = useState({ width: CARD_W, height: 180 });
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (storage('local')?.getItem(OFF_KEY) === '1' || storage('session')?.getItem(SEEN_KEY) === '1') return;
    const timer = setTimeout(() => setOpen(true), 400); // let the page lay out first
    return () => clearTimeout(timer);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    storage('session')?.setItem(SEEN_KEY, '1');
    if (never) storage('local')?.setItem(OFF_KEY, '1');
  }, [never]);

  const next = useCallback(() => {
    // Skip parts that are not on screen.
    let i = step + 1;
    while (i < STEPS.length && !document.getElementById(STEPS[i].target)) i++;
    if (i >= STEPS.length) close();
    else setStep(i);
  }, [step, close]);

  // Measure the highlighted part (again on resize).
  useLayoutEffect(() => {
    if (!open) return;
    const measure = () => {
      const el = document.getElementById(STEPS[step].target);
      if (!el) return setBox(null);
      const r = el.getBoundingClientRect();
      setBox({ left: r.left - 6, top: r.top - 6, width: r.width + 12, height: r.height + 12 });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [open, step]);

  useLayoutEffect(() => {
    if (cardRef.current) setCard({ width: cardRef.current.offsetWidth, height: cardRef.current.offsetHeight });
  }, [open, step]);

  // Keys: Enter / Space / → next, Esc closes. Captured so they never reach the script.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as Element | null)?.closest?.('[data-tour-keep]')) return;
      if (['Enter', ' ', 'ArrowRight'].includes(e.key)) next();
      else if (e.key === 'Escape') close();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, next, close]);

  if (!open) return null;
  const { title, body } = STEPS[step];
  const total = STEPS.length;
  const position = place(box, card);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="대본 작성 화면 안내"
      onClick={next}
      style={{ position: 'fixed', inset: 0, zIndex: 2000, cursor: 'pointer' }}
    >
      {/* the spotlight: a clear box whose huge shadow dims everything else */}
      <div
        style={{
          position: 'fixed',
          ...(box ?? { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 }),
          borderRadius: 14,
          boxShadow: `0 0 0 9999px ${theme.glass.scrim}`,
          // dashed ring around the highlighted part
          outline: `2px dashed ${c.primary}`,
          outlineOffset: 2,
          transition: 'all 280ms cubic-bezier(.2,.8,.2,1)',
          pointerEvents: 'none',
        }}
      />
      <div
        ref={cardRef}
        style={{
          position: 'fixed',
          ...position,
          width: CARD_W,
          maxWidth: 'calc(100vw - 32px)',
          boxSizing: 'border-box',
          padding: 18,
          borderRadius: 16,
          background: c.surface,
          color: c.text,
          border: `1px solid ${c.border}`,
          boxShadow: '0 18px 48px rgba(10,16,28,.28)',
          transition: 'top 280ms cubic-bezier(.2,.8,.2,1), left 280ms cubic-bezier(.2,.8,.2,1)',
          fontFamily: 'inherit',
        }}
      >
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <Image source={mascot} resizeMode="contain" style={{ width: 44, height: 44, flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: c.primary, marginBottom: 4 }}>
              {step + 1} / {total}
            </div>
            <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>{title}</div>
            <div style={{ fontSize: 14, lineHeight: '22px', color: c.muted }}>{body}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14 }}>
          <label
            data-tour-keep
            onClick={(e) => e.stopPropagation()}
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: c.muted, cursor: 'pointer' }}
          >
            <input
              type="checkbox"
              checked={never}
              onChange={(e) => setNever(e.target.checked)}
              style={{ width: 16, height: 16, accentColor: c.primary as string, cursor: 'pointer' }}
            />
            다시 보지 않기
          </label>
          <span style={{ flex: 1 }} />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              close();
            }}
            style={buttonStyle(false)}
          >
            건너뛰기
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              next();
            }}
            style={buttonStyle(true)}
          >
            {step === total - 1 ? '시작하기' : '다음'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function buttonStyle(primary: boolean): React.CSSProperties {
  return {
    height: 34,
    padding: '0 14px',
    borderRadius: 10,
    border: `1px solid ${primary ? 'transparent' : theme.glass.line}`,
    background: primary ? theme.glass.primary : 'transparent',
    color: primary ? theme.glass.primaryText : theme.colors.text,
    fontSize: 13,
    fontWeight: 600,
    fontFamily: 'inherit',
    cursor: 'pointer',
  };
}

/** Card below the part if there is room, else above, else inside it near the bottom. Kept on screen. */
function place(box: Box | null, card: { width: number; height: number }) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (!box) return { left: (vw - card.width) / 2, top: (vh - card.height) / 2 };
  const left = Math.max(16, Math.min(box.left + box.width / 2 - card.width / 2, vw - card.width - 16));
  if (box.top + box.height + GAP + card.height <= vh - 16) return { left, top: box.top + box.height + GAP };
  if (box.top - GAP - card.height >= 16) return { left, top: box.top - GAP - card.height };
  return { left, top: Math.max(16, Math.min(box.top + box.height - card.height - 24, vh - card.height - 16)) };
}
