export type Annotation = {
  id: string;
  start: number;
  end: number;
  quote: string;
  /** Highlighter: a named color, a custom hex color like '#FFD6D6', or 'none'. */
  color: 'yellow' | 'blue' | 'pink' | 'none' | (string & {});
  memo: string;
  bold?: boolean;
  underline?: boolean;
  strike?: boolean;
  size?: number;
  /** Text color of the marked words (drag-select toolbar). */
  textColor?: 'red' | 'blue' | 'green' | (string & {});
};
export type Page = {
  id: string;
  title: string;
  script: string;
  note: string;
  target: number;
  pdfPage?: number;
  annotations?: Annotation[];
};
export type Check = { pageId: string; at: number };
export type Session = {
  id: string;
  version: number;
  date: string;
  total: number;
  times: Record<string, number>;
  checks: Check[];
  complete: boolean;
  mode?: 'practice' | 'present';
  pageTitles?: Record<string, string>;
  target?: number;
};
export type Deck = {
  id: string;
  title: string;
  target: number;
  version: number;
  updated: string;
  pages: Page[];
  sessions: Session[];
  pdf?: string;
  pdfName?: string;
  status?: 'draft' | 'ready';
  scriptFontSize?: number;
  lastPageId?: string;
};
export const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
export const newPage = (title = '새 페이지'): Page => ({ id: uid(), title, script: '', note: '', target: 0 });
export const newDeck = (title: string, target: number): Deck => ({
  id: uid(),
  title,
  target,
  version: 1,
  updated: new Date().toISOString(),
  pages: [newPage('도입')],
  sessions: [],
});
export function exampleDeck(): Deck {
  const deck = newDeck('우리의 다음 발표를 준비해요', 300);
  deck.pages = [
    {
      ...newPage('함께 준비하면, 더 자연스럽게'),
      target: 60,
      script:
        '안녕하세요. 오늘은 Cuelog와 함께 발표를 준비하는 방법을 소개할게요.\n\n자료와 대본을 한곳에 모으고, 한 번씩 연습하면서 나에게 맞는 흐름을 찾아보세요.',
      note: '첫 문장은 천천히. 청중을 보고 시작하기.',
    },
    {
      ...newPage('대본을 보고, 내 속도로 연습해요'),
      target: 150,
      script:
        '페이지를 넘길 때마다 연습 시간이 자동으로 기록됩니다.\n\n잠깐 막혔거나 다시 확인하고 싶은 부분은 체크만 해두세요. 연습을 마친 뒤 차분하게 돌아볼 수 있어요.',
      note: '',
    },
    {
      ...newPage('한 번 더, 조금 더 자신 있게'),
      target: 90,
      script:
        '연습을 마치면 이전 회차와 비교해볼 수 있어요. 시간이 얼마나 달라졌는지 확인하고, 필요한 부분만 다듬어보세요.\n\n실전에서는 대본과 자료에만 집중하면 됩니다. 감사합니다.',
      note: '',
    },
  ];
  return deck;
}
export const formatTime = (ms: number) => {
  const s = Math.floor(Math.max(0, ms) / 1000);
  return `${Math.floor(s / 60)
    .toString()
    .padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;
};
export const previousSession = (deck: Deck, session: Session) =>
  deck.sessions.find(
    (s) =>
      s.id !== session.id &&
      s.version === session.version &&
      s.complete === session.complete &&
      (s.mode || 'practice') === (session.mode || 'practice') &&
      new Date(s.date) <= new Date(session.date),
  );
