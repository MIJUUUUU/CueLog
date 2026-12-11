import { newPage, Page } from './model';

const hasContent = (p: Page) => !!(p.script.trim() || p.note.trim() || p.annotations?.length);

/**
 * Pages after loading a (new) PDF with `count` pages, keeping the script that belongs to each page.
 * - Pages already tied to a PDF page keep their script on the same page number.
 * - If no page was tied to a PDF yet (script written first), scripts are placed on PDF pages in order.
 * - Scripts that no longer have a PDF page (the new PDF is shorter) stay at the end as script-only pages.
 * - Empty leftover pages are dropped.
 */
export function pagesForPdf(old: Page[], count: number): { pages: Page[]; kept: number; leftover: number } {
  const tied = old.some((p) => p.pdfPage);
  const byNumber = new Map<number, Page>();
  const rest: Page[] = [];
  old.forEach((p, i) => {
    const n = tied ? p.pdfPage : i + 1;
    if (n && n <= count && !byNumber.has(n)) byNumber.set(n, p);
    else rest.push(p);
  });
  let kept = 0;
  const pages: Page[] = Array.from({ length: count }, (_, i) => {
    const match = byNumber.get(i + 1);
    if (!match) return { ...newPage(`${i + 1}쪽`), pdfPage: i + 1 };
    if (hasContent(match)) kept++;
    return { ...match, pdfPage: i + 1 };
  });
  const leftovers = rest.filter(hasContent).map(({ pdfPage: _, ...p }) => p);
  return { pages: [...pages, ...leftovers], kept, leftover: leftovers.length };
}
