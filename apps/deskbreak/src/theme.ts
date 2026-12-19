import { createContext, useContext } from 'react';
import { Platform, StyleSheet } from 'react-native';

type Palette = {
  ink: string;
  paper: string;
  sage: string;
  muted: string;
  panel: string;
  card: string;
  border: string;
  accent: string;
  bar: string;
};
const light: Palette = {
  ink: '#133F34',
  paper: '#F9F8F0',
  sage: '#DFECDD',
  muted: '#495F56',
  panel: '#F0F1E7',
  card: '#FFFDF7',
  border: '#D7DDD0',
  accent: '#CF5733',
  bar: '#6A9479',
};
const dark: Palette = {
  ink: '#E4EFE7',
  paper: '#0F1A17',
  sage: '#24362F',
  muted: '#AFC2B8',
  panel: '#18261F',
  card: '#1C2B25',
  border: '#3A5046',
  accent: '#F08A64',
  bar: '#82B492',
};
export const serif = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia,serif',
});
const makeStyles = (c: Palette) =>
  StyleSheet.create({
    title: { fontSize: 37, fontFamily: serif, color: c.ink, letterSpacing: -1.1 },
    body: { color: c.muted, fontSize: 17, lineHeight: 25 },
    strong: { color: c.ink, fontWeight: '600', fontSize: 17 },
    micro: { fontWeight: '700', fontSize: 12, color: c.muted, letterSpacing: 1.5 },
    row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
    panel: { backgroundColor: c.panel, borderRadius: 23, padding: 16, gap: 12 },
    shell: {
      width: '100%',
      maxWidth: 540,
      alignSelf: 'center',
      paddingHorizontal: 18,
      paddingTop: 14,
      paddingBottom: 44,
      gap: 15,
    },
  });
export const lightTheme = { c: light, styles: makeStyles(light) };
export const darkTheme = { c: dark, styles: makeStyles(dark) };
export const ThemeContext = createContext(lightTheme);
export const useTheme = () => useContext(ThemeContext);
