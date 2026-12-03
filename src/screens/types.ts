export type Screen = 'home' | 'ready' | 'editor' | 'practice' | 'present' | 'result';
export type RehearsalMode = 'practice' | 'present';

export const SCRIPT_FONT = { min: 18, max: 40, step: 2, default: 22 };

export const isLive = (screen: Screen): screen is RehearsalMode => screen === 'practice' || screen === 'present';
