import { Annotation, uid } from './model';

export const highlightColors = { yellow: '#FFF0A6', blue: '#D8E9FF', pink: '#FCE0ED', none: 'transparent' };
export const textColors = { red: '#E5484D', blue: '#2563EB', green: '#16A34A' };
/** Range for a marked word's font size, typed in the format bar. */
export const MARK_FONT = { min: 10, max: 40 };

/** Turn a typed size into the stored ratio against the script's base size. undefined = same as base. */
export function sizeRatio(typed: number, base: number): number | undefined {
  if (!Number.isFinite(typed)) return undefined;
  const px = Math.round(Math.min(MARK_FONT.max, Math.max(MARK_FONT.min, typed)));
  return px === base ? undefined : px / base;
}

const validMarks = (text: string, annotations: Annotation[]) =>
  annotations.filter(
    (a) => a.start >= 0 && a.end <= text.length && a.start < a.end && text.slice(a.start, a.end) === a.quote,
  );

export function segments(text: string, annotations: Annotation[]) {
  const valid = validMarks(text, annotations);
  const points = [...new Set([0, text.length, ...valid.flatMap((a) => [a.start, a.end])])].sort((a, b) => a - b);
  return points.slice(0, -1).map((start, i) => ({
    start,
    text: text.slice(start, points[i + 1]),
    annotation: valid.filter((a) => a.start <= start && a.end >= points[i + 1]).at(-1),
  }));
}

// ---- Styled runs: the script split into pieces that each have one combined style ----

/** The visible style of a piece of script. Missing fields mean "off". */
export type MarkStyle = {
  color?: Exclude<Annotation['color'], 'none'>;
  textColor?: Annotation['textColor'];
  underline?: boolean;
  strike?: boolean;
  bold?: boolean;
  size?: number;
  memo?: string;
};
/** A change from the format bar. `undefined`/false/'none' turns a field off. */
export type StylePatch = { [K in Exclude<keyof MarkStyle, 'color'>]?: MarkStyle[K] | null } & {
  color?: Annotation['color'] | null;
};

const STYLE_KEYS = ['color', 'textColor', 'underline', 'strike', 'bold', 'size', 'memo'] as const;

function cleanStyle(s: StylePatch | Annotation): MarkStyle {
  const out: MarkStyle = {};
  if (s.color && s.color !== 'none') out.color = s.color;
  if (s.textColor) out.textColor = s.textColor;
  if (s.underline) out.underline = true;
  if (s.strike) out.strike = true;
  if (s.bold) out.bold = true;
  if (s.size && Math.abs(s.size - 1) > 0.001) out.size = s.size;
  if (s.memo) out.memo = s.memo;
  return out;
}
export const styleKey = (s: MarkStyle) => JSON.stringify(STYLE_KEYS.map((k) => s[k] ?? null));
export const isPlain = (s: MarkStyle) => Object.keys(s).length === 0;

export type Run = { start: number; end: number; text: string; style: MarkStyle };

/** Split the script into runs. Overlapping marks combine; a later mark wins for the fields it sets. */
export function runs(text: string, annotations: Annotation[] = [], cuts: number[] = []): Run[] {
  const valid = validMarks(text, annotations);
  const points = [
    ...new Set([
      0,
      text.length,
      ...valid.flatMap((a) => [a.start, a.end]),
      ...cuts.filter((n) => n > 0 && n < text.length),
    ]),
  ].sort((a, b) => a - b);
  return points.slice(0, -1).map((start, i) => {
    const end = points[i + 1];
    let style: MarkStyle = {};
    for (const a of valid) if (a.start <= start && a.end >= end) style = { ...style, ...cleanStyle(a) };
    return { start, end, text: text.slice(start, end), style };
  });
}

/** Apply a format change to [start, end) and return a clean, non-overlapping list of marks. */
export function applyStyle(
  text: string,
  annotations: Annotation[] = [],
  start: number,
  end: number,
  patch: StylePatch,
): Annotation[] {
  const merged: Run[] = [];
  for (const r of runs(text, annotations, [start, end])) {
    const style = r.start >= start && r.end <= end ? cleanStyle({ ...r.style, ...patch }) : r.style;
    const last = merged.at(-1);
    if (last && styleKey(last.style) === styleKey(style)) {
      last.end = r.end;
      last.text += r.text;
    } else merged.push({ ...r, style });
  }
  return merged
    .filter((r) => !isPlain(r.style))
    .map(({ start, end, style }) => ({
      id: uid(),
      start,
      end,
      quote: text.slice(start, end),
      ...style,
      color: style.color ?? 'none',
      memo: style.memo ?? '',
    }));
}

/** The style shared by every run in [start, end). A field is set only when the whole selection has it. */
export function selectionStyle(text: string, annotations: Annotation[] = [], start: number, end: number): MarkStyle {
  const inside = runs(text, annotations, [start, end]).filter((r) => r.start >= start && r.end <= end);
  if (!inside.length) return {};
  const shared: MarkStyle = {};
  for (const key of STYLE_KEYS) {
    const value = inside[0].style[key];
    if (value !== undefined && inside.every((r) => r.style[key] === value)) (shared as any)[key] = value;
  }
  return shared;
}

/**
 * Keep marks in place while the script is edited.
 * Text typed inside a mark joins it; text typed at its edges stays plain. Deleted text shrinks the mark.
 */
export function remapAnnotations(before: string, after: string, annotations: Annotation[]): Annotation[] {
  if (before === after) return annotations;
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start++;
  let oldEnd = before.length,
    newEnd = after.length;
  while (oldEnd > start && newEnd > start && before[oldEnd - 1] === after[newEnd - 1]) {
    oldEnd--;
    newEnd--;
  }
  const delta = newEnd - oldEnd;
  return annotations.flatMap((a) => {
    if (a.end <= start) return [a];
    if (a.start >= oldEnd) return [{ ...a, start: a.start + delta, end: a.end + delta }];
    const s = a.start <= start ? a.start : newEnd;
    const e = a.end >= oldEnd ? a.end + delta : start;
    return e > s ? [{ ...a, start: s, end: e, quote: after.slice(s, e) }] : [];
  });
}
