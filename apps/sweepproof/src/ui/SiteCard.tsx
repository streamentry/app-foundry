import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import type { Site, SiteToday } from '../domain/index.ts';
import { formatShortDate, formatWindow } from './format';
import { fonts, PANEL_RADIUS, space, STATE_WORD, tabular, useSweepTheme } from './theme';
import { GlyphTile, StateChip } from './visuals';

/** Home card: site, today's state as symbol plus word, window and the last visit. */
export function SiteCard({ site, today, onPress }: { site: Site; today: SiteToday; onPress: () => void }) {
  const { p } = useSweepTheme();
  const window = formatWindow(site.windowStart, site.windowEnd);
  const missed = today.recentMissed;
  const showMissedChip = today.state === 'notExpected' && missed.length > 0;
  const last = today.lastVisitDate ? `Last visit ${formatShortDate(today.lastVisitDate)}` : 'No visits yet';
  const missedLine = missed.length > 0 && !showMissedChip
    ? `Missed ${formatShortDate(missed[missed.length - 1] ?? '')}${missed.length > 1 ? ` and ${missed.length - 1} more` : ''}`
    : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${site.name}, ${showMissedChip ? STATE_WORD.missed : STATE_WORD[today.state]}. ${last}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: p.panel, borderColor: p.rule, opacity: pressed ? 0.85 : 1 }]}
    >
      <GlyphTile icon="business" size={52} />
      <View style={styles.body}>
        <Text style={[styles.name, { color: p.ink }]} numberOfLines={2}>{site.name}</Text>
        <StateChip state={showMissedChip ? 'missed' : today.state} detail={showMissedChip ? formatShortDate(missed[missed.length - 1] ?? '') : undefined} />
        <Text style={[styles.meta, tabular, { color: p.muted }]} numberOfLines={1}>{window ? `${window}  ·  ${last}` : last}</Text>
        {missedLine ? <Text style={[styles.meta, { color: p.missed }]} numberOfLines={1}>{missedLine}</Text> : null}
      </View>
      <Icon name="chevronRight" size={18} color={p.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 88, padding: space.m, borderWidth: StyleSheet.hairlineWidth, borderRadius: PANEL_RADIUS, marginBottom: space.m },
  body: { flex: 1, gap: space.xs },
  name: { fontFamily: fonts.heading, fontSize: 20, lineHeight: 25, fontWeight: '600' },
  meta: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19 },
});
