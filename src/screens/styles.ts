import { StyleSheet } from 'react-native';
import { theme } from '../theme';

const c = theme.colors;

/** Styles shared by more than one screen. */
export const shared = StyleSheet.create({
  workSheet: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 18,
    overflow: 'hidden',
  },
  sheetHalf: { flex: 1, minWidth: 0, minHeight: 0 },
  sheetDivider: { borderRightWidth: 1, borderRightColor: c.border },
  sheetHeading: {
    height: 56,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderColor: c.border,
  },
  listRow: {
    paddingVertical: 18,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: c.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
  },
  clock: { fontSize: 38, fontWeight: '600', color: c.text, fontVariant: ['tabular-nums'], letterSpacing: -1 },
  note: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: 12, backgroundColor: c.soft, marginTop: 12 },
});

/**
 * Side-by-side sheet: PDF on the left, script on the right.
 * `fit`: the screen fills the window without page scroll, so the sheet takes the remaining height.
 */
export function workSheetLayout(wide: boolean, width: number, fit = false) {
  if (fit) return { flexDirection: 'row' as const, flex: 1, minHeight: 0 };
  return {
    flexDirection: wide ? ('row' as const) : ('column' as const),
    minHeight: wide ? Math.min(760, ((width - 96) * 210) / 297) : undefined,
  };
}
