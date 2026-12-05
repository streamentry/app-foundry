import { PixelRatio, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Icon } from '@foundry/icons';
import { hapticSelection } from '../haptics';
import { RADIUS, space, useBinderTheme, type TabId } from '../theme';
import { TABS, tabTint } from './tabs';

export const TAB_WIDTH = 68;
export const TAB_HEIGHT = 88;
const NARROW_WIDTH = 360;
const LARGE_TEXT = 1.3;

/** True on phones narrower than 360pt and at the largest text sizes, where the tabs become a top segmented control. */
export function useCompactTabs(): boolean {
  const { width, fontScale } = useWindowDimensions();
  return width < NARROW_WIDTH || Math.max(fontScale, PixelRatio.getFontScale()) > LARGE_TEXT;
}

interface TabsProps { readonly tab: TabId; readonly onChange: (id: TabId) => void }

/** Binder dividers stacked on the leading edge. The open tab is tinted, outlined and a little wider. */
export function TabColumn({ tab, onChange }: TabsProps) {
  const { p } = useBinderTheme();
  return (
    <View accessibilityRole="tablist" style={styles.column}>
      {TABS.map((t) => {
        const on = t.id === tab;
        return (
          <Pressable
            key={t.id}
            accessibilityRole="tab"
            accessibilityLabel={`${t.label} tab`}
            accessibilityState={{ selected: on }}
            onPress={() => { if (!on) { hapticSelection(); onChange(t.id); } }}
            style={[styles.tab, {
              width: on ? TAB_WIDTH : TAB_WIDTH - 8, backgroundColor: tabTint(p, t.id), borderColor: on ? p.accent : p.rule, borderWidth: on ? 2 : 1,
            }]}
          >
            <Icon name={t.icon} size={24} color={p.ink} weight={on ? 'bold' : 'regular'} />
            <Text style={[styles.label, { color: p.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** The same four sections as a row across the top, with a symbol and a word each. */
export function SegmentTabs({ tab, onChange }: TabsProps) {
  const { p } = useBinderTheme();
  return (
    <View accessibilityRole="tablist" style={styles.segments}>
      {TABS.map((t) => {
        const on = t.id === tab;
        return (
          <Pressable
            key={t.id}
            accessibilityRole="tab"
            accessibilityLabel={`${t.label} tab`}
            accessibilityState={{ selected: on }}
            onPress={() => { if (!on) { hapticSelection(); onChange(t.id); } }}
            style={[styles.segment, { backgroundColor: tabTint(p, t.id), borderColor: on ? p.accent : p.rule, borderWidth: on ? 2 : 1 }]}
          >
            <Icon name={t.icon} size={20} color={p.ink} weight={on ? 'bold' : 'regular'} />
            <Text style={[styles.segmentLabel, { color: p.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  column: { gap: 6, paddingTop: space.m, alignItems: 'flex-start' },
  tab: {
    height: TAB_HEIGHT, alignItems: 'center', justifyContent: 'center', gap: space.xs, paddingHorizontal: 2,
    borderTopStartRadius: RADIUS.tab, borderBottomStartRadius: RADIUS.tab, borderTopEndRadius: 0, borderBottomEndRadius: 0,
  },
  label: { fontSize: 13, fontWeight: '600', maxWidth: '100%' },
  segments: { flexDirection: 'row', gap: 6, paddingHorizontal: space.m, paddingBottom: space.s },
  segment: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: RADIUS.chip, paddingHorizontal: 2 },
  segmentLabel: { fontSize: 13, fontWeight: '600', maxWidth: '100%' },
});
