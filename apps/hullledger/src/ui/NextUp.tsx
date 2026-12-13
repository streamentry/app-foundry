import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import {
  describeExpiry,
  equipmentName,
  formatHours,
  headline,
  serviceName,
  spokenText,
  type NextUp,
  type ServiceSummary,
} from '../domain';
import { StatusTag } from './chart';
import { EXPIRY_TONE, EXPIRY_WORD, fonts, MIN_TARGET, SERVICE_WORD, soundingText, space, toneColor, useChartTheme, type Tone } from './theme';

/** Same figure rule as the service ledger: hour meter when hours drive the limit, else the date. */
function serviceFigure(s: ServiceSummary): string {
  if (s.driver === 'hours' && s.dueAtMeter !== null) return `${formatHours(s.dueAtMeter)} h`;
  if (s.dueDate) return s.dueDate;
  if (s.dueAtMeter !== null) return `${formatHours(s.dueAtMeter)} h`;
  return '—';
}

function moreText(n: number): string {
  return n === 1 ? '1 more needs attention' : `${n} more need attention`;
}

interface Summary {
  readonly name: string;
  readonly word: string;
  readonly tone: Tone;
  readonly figure: string;
  readonly detail: string;
  readonly others: number;
  readonly open: () => void;
}

function summarize(vesselId: string, next: NextUp): Summary {
  if (next.kind === 'service') {
    const s = next.service;
    return {
      name: serviceName(s.item),
      word: SERVICE_WORD[s.status],
      tone: s.status,
      figure: serviceFigure(s),
      detail: headline(s),
      others: next.others,
      open: () => router.push({ pathname: '/item/[id]', params: { id: s.item.id } }),
    };
  }
  const e = next.equipment;
  return {
    name: equipmentName(e.item),
    word: EXPIRY_WORD[e.status],
    tone: EXPIRY_TONE[e.status],
    figure: e.item.expires,
    detail: describeExpiry(e),
    others: next.others,
    open: () => router.push({ pathname: '/equipment-form', params: { vesselId, id: e.item.id } }),
  };
}

/** The single most urgent item on a vessel, ruled like a neatline so it reads as part of the chart. */
export function NextUpPanel({ vesselId, next }: { vesselId: string; next: NextUp }) {
  const { p } = useChartTheme();
  const s = summarize(vesselId, next);
  const tone = toneColor(p, s.tone);
  const a11yLabel = spokenText(`Next up: ${s.name}. ${s.word.toLowerCase()}. ${s.figure}. ${s.detail}.${s.others ? ` ${moreText(s.others)}.` : ''}`);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      accessibilityHint="Opens this record"
      onPress={s.open}
      style={({ pressed }) => [
        styles.outer,
        { borderColor: p.ink, backgroundColor: pressed ? p.depth : p.paper },
      ]}
    >
      <View style={[styles.inner, { borderColor: p.ink }]}>
        <View style={styles.row}>
          <View style={styles.flex}>
            <View style={styles.kickerRow}>
              <Icon name="warning" size={16} color={tone} weight="semibold" />
              <Text style={[styles.kicker, { color: tone }]}>NEXT UP</Text>
            </View>
            <Text style={[styles.name, { color: p.ink }]}>{s.name}</Text>
            <Text style={[styles.figure, { color: p.ink }]}>{s.figure}</Text>
            <View style={styles.footRow}>
              <StatusTag word={s.word} tone={s.tone} />
              <Text style={[styles.detail, { color: p.muted }]}>{s.detail}</Text>
            </View>
            {s.others > 0 ? (
              <Text style={[styles.detail, { color: p.muted }]}>{`+${moreText(s.others)}`}</Text>
            ) : null}
          </View>
          <Icon name="chevronRight" size={16} color={p.muted} weight="semibold" />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  outer: { borderWidth: 2, padding: 3, marginBottom: space.l, minHeight: MIN_TARGET },
  inner: { borderWidth: StyleSheet.hairlineWidth, padding: space.l },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginBottom: space.xs },
  kicker: { fontFamily: fonts.title, fontSize: 13, fontWeight: '700', letterSpacing: 1.6 },
  name: { fontSize: 20, fontWeight: '700' },
  figure: { ...soundingText, fontSize: 22, marginTop: space.xs },
  footRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s, marginTop: space.s },
  detail: { fontSize: 14, lineHeight: 19, flexShrink: 1, marginTop: space.xs },
});
