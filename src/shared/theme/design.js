const primary = '#FFD700';
const onPrimary = '#1A1600';

export const darkColors = Object.freeze({
  background: '#0B0E12',
  surface: '#171C23',
  surfaceRaised: '#20272E',
  navigation: '#10151A',
  text: '#F3F6F9',
  muted: '#A5AFBA',
  border: '#2B333D',
  accent: primary,
  primary,
  onPrimary,
  danger: '#FFB4AB',
  failure: '#FF6860',
  dangerSurface: '#3B2428',
  chartSurface: '#171C23',
  chartLine: primary,
  selectedPeriod: '#20272E',
});

export const lightColors = Object.freeze({
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceRaised: '#F0F0F0',
  navigation: '#FFFFFF',
  text: '#111827',
  muted: '#666666',
  border: '#DDDDDD',
  accent: '#756000',
  primary,
  onPrimary,
  danger: '#B91C1C',
  failure: '#B91C1C',
  dangerSurface: '#FDEDEB',
  chartSurface: 'rgba(229,231,235,0.65)',
  chartLine: '#F3F319',
  selectedPeriod: 'rgba(255,215,0,0.26)',
});

export const typography = Object.freeze({
  display: { fontFamily: 'BarlowCondensed-Bold', fontSize: 44, lineHeight: 46 },
  title: { fontFamily: 'BarlowCondensed-Bold', fontSize: 32, lineHeight: 35 },
  section: { fontFamily: 'DMSans-Bold', fontSize: 16, lineHeight: 21 },
  body: { fontFamily: 'DMSans-Regular', fontSize: 15, lineHeight: 21 },
  medium: { fontFamily: 'DMSans-Medium', fontSize: 15, lineHeight: 21 },
  meta: { fontFamily: 'DMSans-Medium', fontSize: 12, lineHeight: 17 },
  button: { fontFamily: 'DMSans-Bold', fontSize: 14, lineHeight: 19 },
  value: { fontFamily: 'DMSans-Bold', fontSize: 41, lineHeight: 45, letterSpacing: -2, fontVariant: ['tabular-nums'] },
});
