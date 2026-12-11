import React, { useRef, useState } from 'react';
import { theme } from '../theme';

const SIZE = 168;

/** Hue around the circle (red at the top, clockwise), white in the middle, full color at the edge. */
function colorAt(x: number, y: number) {
  const r = SIZE / 2;
  const dx = x - r;
  const dy = y - r;
  const distance = Math.hypot(dx, dy);
  const hue = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
  const sat = Math.min(1, distance / r);
  // Keep the marker inside the circle even when the pointer is dragged outside.
  const scale = distance > r ? r / distance : 1;
  return { hex: hslToHex(hue, 1, 1 - sat / 2), x: r + dx * scale, y: r + dy * scale };
}

function hslToHex(h: number, s: number, l: number) {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return (
    '#' +
    [f(0), f(8), f(4)]
      .map((v) =>
        Math.round(v * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
      .toUpperCase()
  );
}

/**
 * Round color wheel. Dragging shows the color in the preview; letting go applies it (one undo step per pick).
 */
export default function ColorWheel({ disabled, onPick }: { disabled?: boolean; onPick: (color: string) => void }) {
  const [point, setPoint] = useState<{ x: number; y: number; hex: string } | null>(null);
  const dragging = useRef(false);
  const read = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return colorAt(e.clientX - box.left, e.clientY - box.top);
  };
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <div
        role="slider"
        aria-label="색상환에서 색 고르기"
        aria-valuetext={point?.hex}
        onPointerDown={(e) => {
          if (disabled) return;
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          setPoint(read(e));
        }}
        onPointerMove={(e) => dragging.current && setPoint(read(e))}
        onPointerUp={(e) => {
          if (!dragging.current) return;
          dragging.current = false;
          const picked = read(e);
          setPoint(picked);
          onPick(picked.hex);
        }}
        style={{
          position: 'relative',
          width: SIZE,
          height: SIZE,
          borderRadius: '50%',
          flex: 'none',
          cursor: disabled ? 'not-allowed' : 'crosshair',
          opacity: disabled ? 0.45 : 1,
          touchAction: 'none',
          background:
            'radial-gradient(closest-side, #fff, rgba(255,255,255,0.85) 18%, rgba(255,255,255,0) 100%), conic-gradient(#ff3b30, #ffcc00, #34c759, #00c7be, #007aff, #5856d6, #af52de, #ff2d92, #ff3b30)',
          boxShadow: `0 0 0 1px ${theme.colors.border}, 0 4px 14px rgba(15, 23, 42, 0.12)`,
        }}
      >
        {point && (
          <span
            style={{
              position: 'absolute',
              left: point.x - 8,
              top: point.y - 8,
              width: 16,
              height: 16,
              borderRadius: '50%',
              border: '2.5px solid #fff',
              boxShadow: '0 0 0 1px rgba(0,0,0,0.35), 0 1px 4px rgba(0,0,0,0.3)',
              background: point.hex,
              pointerEvents: 'none',
            }}
          />
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <span
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            background: point?.hex ?? 'transparent',
            border: `1px ${point ? 'solid' : 'dashed'} ${theme.colors.inputBorder}`,
          }}
        />
        <span style={{ fontSize: 11, color: theme.colors.muted, fontVariantNumeric: 'tabular-nums' }}>
          {point?.hex ?? '—'}
        </span>
      </div>
    </div>
  );
}
