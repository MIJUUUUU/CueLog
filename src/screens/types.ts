export type Screen = 'home' | 'ready' | 'editor' | 'practice' | 'present' | 'result' | 'profile' | 'settings';
export type RehearsalMode = 'practice' | 'present';

export const SCRIPT_FONT = { min: 10, max: 40, step: 2, default: 18 };

export const isLive = (screen: Screen): screen is RehearsalMode => screen === 'practice' || screen === 'present';
