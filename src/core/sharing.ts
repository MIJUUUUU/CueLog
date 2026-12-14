export type ShareRole = 'view' | 'practice' | 'edit';
export type ShareScope = 'slides' | 'slides_and_script';
export type SharedPage = { id: string; title: string; pdfPage?: number; script?: string };
export type SharedPresentation = { title: string; pages: SharedPage[]; pdf?: string };
export type LiveState = {
  pageId: string;
  revision: number;
  status: 'waiting' | 'presenting' | 'ended';
};
export type ShareLink = {
  id: string;
  deckId: string;
  ownerId: string;
  role: ShareRole;
  scope: ShareScope;
  createdAt: string;
  live: LiveState;
  liveChannelId: string;
};
export type SharedView = {
  id: string;
  role: ShareRole;
  scope: ShareScope;
  live: LiveState;
  liveChannelId: string;
  updated: string;
  deck: SharedPresentation;
};
