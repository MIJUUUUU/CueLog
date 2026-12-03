export type SelectionAnchor = { left: number; top: number; bottom: number };
export type ScriptSelection = { start: number; end: number; anchor?: SelectionAnchor };
export function toolbarPosition(
  anchor: SelectionAnchor,
  viewport: { width: number; height: number },
  panel: { width: number; height: number },
) {
  const left = Math.max(8, Math.min(anchor.left, viewport.width - panel.width - 8));
  const above = anchor.top - panel.height - 10;
  const top = above >= 8 ? above : Math.max(8, Math.min(anchor.bottom + 10, viewport.height - panel.height - 8));
  return { left, top };
}
