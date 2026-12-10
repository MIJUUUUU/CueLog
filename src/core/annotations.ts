import { Annotation } from './model';
export const highlightColors = { yellow: '#FFF0A6', blue: '#D8E9FF', pink: '#FCE0ED', none: 'transparent' };
export const textColors = { red: '#E5484D', blue: '#2563EB', green: '#16A34A' };
/** Range for a marked word's font size, typed in the selection toolbar. */
export const MARK_FONT = { min: 14, max: 40 };
/** Turn a typed size into the stored ratio against the script's base size. undefined = same as base. */
export function sizeRatio(typed: number, base: number): number | undefined {
  if (!Number.isFinite(typed)) return undefined;
  const px = Math.round(Math.min(MARK_FONT.max, Math.max(MARK_FONT.min, typed)));
  return px === base ? undefined : px / base;
}
export function segments(text: string, annotations: Annotation[]) {
  const valid = annotations.filter(
    (a) => a.start >= 0 && a.end <= text.length && a.start < a.end && text.slice(a.start, a.end) === a.quote,
  );
  const points = [...new Set([0, text.length, ...valid.flatMap((a) => [a.start, a.end])])].sort((a, b) => a - b);
  return points.slice(0, -1).map((start, i) => ({
    start,
    text: text.slice(start, points[i + 1]),
    annotation: valid.filter((a) => a.start <= start && a.end >= points[i + 1]).at(-1),
  }));
}
// Preserve anchors outside an edit; discard only annotations touched by that edit.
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
  return annotations.flatMap((a) =>
    a.end <= start ? [a] : a.start >= oldEnd ? [{ ...a, start: a.start + delta, end: a.end + delta }] : [],
  );
}
