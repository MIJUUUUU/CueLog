/** Future server boundary. No live sharing service is connected in v0.1. */
export type ShareScope = 'slides' | 'slides_and_script';
export type AudiencePage = { id: string; title: string; assetUrl?: string };
export type TeamPage = AudiencePage & { script: string };
export type SharedPresentation =
  | { scope: 'slides'; title: string; pages: AudiencePage[] }
  | { scope: 'slides_and_script'; title: string; pages: TeamPage[] };
export type LiveState = {
  sessionId: string;
  pageId: string;
  revision: number;
  status: 'waiting' | 'presenting' | 'ended';
};
// Server authentication must resolve scope from token, not from a client flag.
// Never serialize the private Deck object to either audience type.
