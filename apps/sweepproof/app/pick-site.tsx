import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { isOpen, siteToday } from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { errorText } from '../src/ui/confirm';
import { formatWindow } from '../src/ui/format';
import { Banner, Screen } from '../src/ui/layout';
import { fonts, MIN_TARGET, PANEL_RADIUS, space, useSweepTheme } from '../src/ui/theme';
import { useStartVisit } from '../src/ui/useStartVisit';
import { GlyphTile, StateChip } from '../src/ui/visuals';

export default function PickSite() {
  const { p } = useSweepTheme();
  const { sites, visits, today } = useRecords();
  const startVisit = useStartVisit();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (siteId: string) => {
    if (busy) return;
    setBusy(true);
    try {
      router.back();
      await startVisit(siteId);
    } catch (e: unknown) {
      setError(errorText(e, 'The visit could not be started.'));
      setBusy(false);
    }
  };
  const now = Date.now();
  const ordered = sites.slice().sort((a, b) => (a.windowStart ?? 1441) - (b.windowStart ?? 1441) || a.name.localeCompare(b.name));
  return (
    <Screen>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {ordered.map((site) => {
        const t = siteToday(site, visits, today, now);
        const resume = visits.some((v) => v.siteId === site.id && isOpen(v));
        const window = formatWindow(site.windowStart, site.windowEnd);
        return (
          <Pressable
            key={site.id}
            accessibilityRole="button"
            accessibilityLabel={`${resume ? 'Resume' : 'Start'} a visit at ${site.name}`}
            onPress={() => void pick(site.id)}
            style={({ pressed }) => [styles.row, { backgroundColor: p.panel, borderColor: p.rule, opacity: pressed ? 0.8 : 1 }]}
          >
            <GlyphTile icon="business" size={44} />
            <View style={styles.body}>
              <Text style={[styles.name, { color: p.ink }]} numberOfLines={2}>{site.name}</Text>
              <StateChip state={t.state} />
              {window ? <Text style={[styles.meta, { color: p.muted }]}>{window}</Text> : null}
            </View>
            <Icon name={resume ? 'timer' : 'play'} size={22} color={p.accent} />
          </Pressable>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: Math.max(72, MIN_TARGET + 24), padding: space.m, borderWidth: StyleSheet.hairlineWidth, borderRadius: PANEL_RADIUS, marginBottom: space.m },
  body: { flex: 1, gap: space.xs },
  name: { fontFamily: fonts.heading, fontSize: 18, lineHeight: 23, fontWeight: '600' },
  meta: { fontFamily: fonts.body, fontSize: 14 },
});
