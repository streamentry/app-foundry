/** Greenhouse tag: pale leaf-green paper, deep-green ink, clay for late, straw for due today, water-blue for soon. */
export interface Tone {
  bg: string; card: string; ink: string; muted: string; line: string;
  accent: string; onAccent: string; okTint: string;
  late: string; lateTint: string; today: string; todayTint: string; soon: string; soonTint: string;
}

export const light: Tone = {
  bg: '#F2F4EA', card: '#FFFFFB', ink: '#1B2A1F', muted: '#505C54', line: '#D5DBC9',
  accent: '#2E6A3A', onAccent: '#FFFFFF', okTint: '#DDEBD6',
  late: '#A13C18', lateTint: '#F6DDD2', today: '#7A4F00', todayTint: '#F8E8BE', soon: '#1F5873', soonTint: '#D6E8F0',
};

export const dark: Tone = {
  bg: '#121711', card: '#1B221A', ink: '#EAF1E4', muted: '#B3BFAE', line: '#2E382C',
  accent: '#8FD39B', onAccent: '#0B2411', okTint: '#26382A',
  late: '#FFB59A', lateTint: '#4A2418', today: '#F2C96B', todayTint: '#43340C', soon: '#8CC8E4', soonTint: '#1B3846',
};
