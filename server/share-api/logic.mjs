export const ROLES = ['view', 'practice', 'edit'];
export const SCOPES = ['slides', 'slides_and_script'];

export function validOptions(role, scope) {
  return ROLES.includes(role) && SCOPES.includes(scope) && (role !== 'edit' || scope === 'slides_and_script');
}

/** This allowlist is the security boundary: notes, memo annotations and sessions never leave the private deck. */
export function projectDeck(deck, scope, pdfUrl) {
  return {
    title: deck.title,
    pages: deck.pages.map((page) => ({
      id: page.id,
      title: page.title,
      ...(page.pdfPage ? { pdfPage: page.pdfPage } : {}),
      ...(scope === 'slides_and_script' ? { script: page.script } : {}),
    })),
    ...(pdfUrl && deck.pdf ? { pdf: pdfUrl } : {}),
  };
}

export function ownerCanEdit(document, userId) {
  return !!userId && document.$permissions?.includes(`update("user:${userId}")`);
}

export function linkNeedsLogin(role) {
  return role === 'edit' || role === 'practice';
}

export function canEditLink(link, userId) {
  return link.role === 'edit' && !!userId;
}

/** Match the editor's range update so private marks and memos stay attached to their text. */
export function remapAnnotations(before, after, annotations = []) {
  if (before === after) return annotations;
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start++;
  let oldEnd = before.length;
  let newEnd = after.length;
  while (oldEnd > start && newEnd > start && before[oldEnd - 1] === after[newEnd - 1]) {
    oldEnd--;
    newEnd--;
  }
  const delta = newEnd - oldEnd;
  return annotations.flatMap((annotation) => {
    if (annotation.end <= start) return [annotation];
    if (annotation.start >= oldEnd)
      return [{ ...annotation, start: annotation.start + delta, end: annotation.end + delta }];
    const rangeStart = annotation.start <= start ? annotation.start : newEnd;
    const rangeEnd = annotation.end >= oldEnd ? annotation.end + delta : start;
    return rangeEnd > rangeStart
      ? [{ ...annotation, start: rangeStart, end: rangeEnd, quote: after.slice(rangeStart, rangeEnd) }]
      : [];
  });
}
