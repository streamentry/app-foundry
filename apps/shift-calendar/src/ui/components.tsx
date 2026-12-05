import { type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { contrastRatio, type Palette } from '@foundry/design-system';
import { Icon, type IconName } from '@foundry/icons';
import {
  dateKey, monthDays, SHIFT_ABBREVIATIONS, SHIFT_LABELS, type Shift, weekDays,
} from '../domain/roster';
import { fullDate } from '../utils/presentation';

/** One symbol per shift type, always shown beside a word or letter so color is never the only cue. */
export const SHIFT_ICONS: Readonly<Record<Shift['kind'], IconName>> = {
  day: 'sun',
  evening: 'sunset',
  night: 'moon',
  off: 'home',
};

const DANGER_LIGHT = '#AF372E';
const DANGER_DARK = '#FF948A';

export function dangerColor(p: Palette): string {
  return contrastRatio(DANGER_LIGHT, p.surface) >= 4.5 ? DANGER_LIGHT : DANGER_DARK;
}

/** Icon-only 48pt button. The label is required and read by screen readers. */
export function IconAction({
  icon, label, onPress, p, kind = 'plain', disabled = false,
}: {
  icon: IconName; label: string; onPress: () => void; p: Palette;
  kind?: 'plain' | 'outlined' | 'danger'; disabled?: boolean;
}) {
  const color = kind === 'danger' ? dangerColor(p) : p.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconAction,
        kind === 'plain' ? null : { backgroundColor: p.surface, borderWidth: 1, borderColor: kind === 'danger' ? color : p.border },
        { opacity: disabled ? 0.45 : pressed ? 0.7 : 1 },
      ]}
    >
      <Icon name={icon} size={22} color={kind === 'outlined' ? p.ink : color} weight="semibold" />
    </Pressable>
  );
}

/** Domain symbol in a tinted circle: the visual anchor for hero cards and empty states. */
export function SymbolBadge({
  icon, p, size = 44, onInk = false,
}: { icon: IconName; p: Palette; size?: number; onInk?: boolean }) {
  return (
    <View style={{
      width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
      backgroundColor: onInk ? p.canvas : p.tint,
    }}>
      <Icon name={icon} size={Math.round(size * 0.5)} color={onInk ? p.ink : p.onTint} weight="semibold" />
    </View>
  );
}

export function EmptyState({
  icon, line, p, action,
}: { icon: IconName; line: string; p: Palette; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <SymbolBadge icon={icon} p={p} size={56} />
      <Text style={{ color: p.ink, fontSize: 16, fontWeight: '700', textAlign: 'center' }}>{line}</Text>
      {action}
    </View>
  );
}

export function PageHeader({
  eyebrow, title, subtitle, p, right,
}: { eyebrow: string; title: string; subtitle?: string; p: Palette; right?: ReactNode }) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.eyebrow, { color: p.accent }]}>{eyebrow}</Text>
        <Text accessibilityRole="header" style={[styles.headline, { color: p.ink }]}>{title}</Text>
        {subtitle ? <Text style={[styles.subheading, { color: p.muted }]}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function Action({
  label, onPress, p, secondary = false, destructive = false, disabled = false,
  accessibilityHint, accessibilityLabel, icon,
}: {
  label: string; onPress: () => void; p: Palette; secondary?: boolean; destructive?: boolean;
  disabled?: boolean; accessibilityHint?: string; accessibilityLabel?: string; icon?: IconName;
}) {
  const danger = dangerColor(p);
  const color = destructive ? danger : secondary ? p.ink : p.onAccent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        { backgroundColor: secondary || destructive ? p.surface : p.accent, borderColor: destructive ? danger : secondary ? p.border : p.accent, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
      ]}
    >
      {icon ? <Icon name={icon} size={19} color={color} weight="semibold" /> : null}
      <Text style={[styles.actionText, { color }]}>{label}</Text>
    </Pressable>
  );
}

export function Section({
  title, p, right,
}: { title: string; p: Palette; right?: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: p.ink }]}>{title}</Text>
      {right}
    </View>
  );
}

function Badge({ shift, p }: { shift: Shift; p: Palette }) {
  return (
    <View style={[styles.badge, { backgroundColor: shift.kind === 'off' ? p.surface : p.tint, borderColor: p.border }]}>
      <Icon name={SHIFT_ICONS[shift.kind]} size={15} color={shift.kind === 'off' ? p.muted : p.onTint} weight="semibold" />
      <Text style={{ color: shift.kind === 'off' ? p.muted : p.onTint, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 }}>
        {SHIFT_ABBREVIATIONS[shift.kind]}
      </Text>
    </View>
  );
}

export function WeekStrip({
  selected, onSelect, shifts, p,
}: { selected: string; onSelect: (date: string) => void; shifts: readonly Shift[]; p: Palette }) {
  const dates = weekDays(selected);
  const map = new Map(shifts.map((shift) => [shift.date, shift]));
  const today = dateKey(new Date());
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.weekStrip}>
      {dates.map((day) => {
        const highlighted = day === selected;
        const shift = map.get(day);
        const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(new Date(day + 'T12:00:00'));
        return (
          <Pressable
            key={day}
            onPress={() => onSelect(day)}
            accessibilityRole="button"
            accessibilityLabel={fullDate(day) + ', ' + (shift ? SHIFT_LABELS[shift.kind] : 'not scheduled')}
            accessibilityState={{ selected: highlighted }}
            style={[styles.day, { backgroundColor: highlighted ? p.accent : p.surface, borderColor: highlighted ? p.accent : p.border }]}
          >
            <Text style={[styles.dayLabel, { color: highlighted ? p.onAccent : p.muted }]}>{weekday}</Text>
            <Text style={[styles.dayNumber, { color: highlighted ? p.onAccent : p.ink }]}>{Number(day.slice(-2))}</Text>
            {shift ? (
              <Icon name={SHIFT_ICONS[shift.kind]} size={16} color={highlighted ? p.onAccent : shift.kind === 'off' ? p.muted : p.accent} weight="semibold" />
            ) : <View style={styles.marker} />}
            {today === day ? <View style={[styles.todayDot, { borderColor: highlighted ? p.onAccent : p.accent }]} /> : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function MonthGrid({
  selected, onSelect, shifts, p,
}: { selected: string; onSelect: (date: string) => void; shifts: readonly Shift[]; p: Palette }) {
  const { fontScale, width } = useWindowDimensions();
  const cells = monthDays(selected);
  const map = new Map(shifts.map((shift) => [shift.date, shift]));
  const month = selected.slice(0, 7);
  const today = dateKey(new Date());
  const size = Math.max(46, Math.floor((Math.min(width, 760) - 40) / 7), Math.ceil(fontScale * 45));
  const minWidth = 7 * size;
  const weekLabels = ['M','T','W','T','F','S','S'];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ minWidth }}>
      <View style={{ width: minWidth }}>
        <View style={styles.gridRow}>
          {weekLabels.map((label, i) => (
            <Text key={String(i)} style={[styles.columnLabel, { color: p.muted, width: size }]}>{label}</Text>
          ))}
        </View>
        {Array.from({ length: Math.ceil(cells.length / 7) }, (_, week) => (
          <View key={week} style={styles.gridRow}>
            {cells.slice(week * 7, week * 7 + 7).map((day) => {
              const shift = map.get(day);
              const selectedDay = selected === day;
              const isCurrent = day.slice(0, 7) === month;
              return (
                <Pressable
                  key={day}
                  accessibilityRole="button"
                  accessibilityLabel={fullDate(day) + ', ' + (shift ? SHIFT_LABELS[shift.kind] : 'not scheduled')}
                  accessibilityState={{ selected: selectedDay }}
                  onPress={() => onSelect(day)}
                  style={[styles.cell, {
                    width: size, minHeight: Math.max(62, fontScale * 60),
                    backgroundColor: selectedDay ? p.accent : p.surface,
                    borderColor: day === today && !selectedDay ? p.accent : p.border,
                    opacity: isCurrent ? 1 : 0.55,
                  }]}
                >
                  <Text style={{ color: selectedDay ? p.onAccent : p.ink, fontWeight: '700', fontSize: 13 }}>{Number(day.slice(-2))}</Text>
                  {shift ? (
                    <>
                      <Icon name={SHIFT_ICONS[shift.kind]} size={14} color={selectedDay ? p.onAccent : shift.kind === 'off' ? p.muted : p.accent} weight="semibold" />
                      <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: '800', color: selectedDay ? p.onAccent : shift.kind === 'off' ? p.muted : p.accent }}>
                        {SHIFT_ABBREVIATIONS[shift.kind]}
                      </Text>
                    </>
                  ) : <Text style={{ fontSize: 10, color: p.muted }}>·</Text>}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

export function ShiftCard({
  date, shift, onPress, p,
}: { date: string; shift?: Shift; onPress: () => void; p: Palette }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={fullDate(date) + '. ' + (shift ? SHIFT_LABELS[shift.kind] : 'No shift planned') + '. Edit schedule.'}
      style={({ pressed }) => [styles.shiftCard, { borderColor: p.border, backgroundColor: p.surface, opacity: pressed ? 0.8 : 1 }]}
    >
      <View style={[styles.verticalRail, { backgroundColor: shift?.kind === 'off' ? p.border : p.accent }]} />
      <View style={{ flex: 1, gap: 7 }}>
        <Text style={[styles.cardEyebrow, { color: p.muted }]}>{fullDate(date)}</Text>
        <Text style={[styles.cardTitle, { color: p.ink }]}>{shift ? SHIFT_LABELS[shift.kind] : 'No shift planned'}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name={shift?.kind === 'off' ? 'home' : shift ? 'clock' : 'add'} size={16} color={p.muted} />
          <Text style={{ color: p.muted, fontSize: 15, lineHeight: 22 }}>{shift?.kind === 'off' ? 'Rest day' : shift?.start && shift.end ? shift.start + ' — ' + shift.end : 'Add a shift'}</Text>
        </View>
        {shift?.note ? <Text style={{ color: p.muted, fontSize: 14 }} numberOfLines={2}>{shift.note}</Text> : null}
      </View>
      {shift ? <Badge shift={shift} p={p} /> : null}
      <Icon name="chevronRight" size={18} color={p.accent} weight="semibold" />
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  safe: { flex: 1 },
  page: { padding: 20, paddingBottom: 64, width: '100%', maxWidth: 760, alignSelf: 'center', gap: 20 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 12 },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1.6, marginBottom: 8 },
  headline: { fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -1 },
  subheading: { fontSize: 15, lineHeight: 22, marginTop: 6 },
  action: { borderWidth: 1, borderRadius: 9, paddingHorizontal: 16, paddingVertical: 13, minHeight: 48, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  iconAction: { width: 48, height: 48, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: 12, paddingVertical: 8 },
  actionText: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  sectionTitle: { fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  badge: { minWidth: 44, height: 34, borderWidth: 1, borderRadius: 8, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7 },
  weekStrip: { flexDirection: 'row', gap: 7, paddingVertical: 4 },
  day: { borderWidth: 1, borderRadius: 10, minWidth: 48, minHeight: 80, alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 5 },
  dayLabel: { fontSize: 11, fontWeight: '700' },
  dayNumber: { fontSize: 19, fontWeight: '800', fontVariant: ['tabular-nums'] },
  marker: { width: 14, height: 16 },
  todayDot: { position: 'absolute', top: 3, right: 3, width: 8, height: 8, borderWidth: 1.5, borderRadius: 4 },
  gridRow: { flexDirection: 'row', gap: 0, alignItems: 'stretch' },
  columnLabel: { textAlign: 'center', fontSize: 11, fontWeight: '800', paddingVertical: 9 },
  cell: { borderWidth: 0.5, alignItems: 'center', justifyContent: 'center', gap: 3 },
  shiftCard: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 10, overflow: 'hidden', minHeight: 110, gap: 14, paddingRight: 17 },
  verticalRail: { width: 5, alignSelf: 'stretch' },
  cardEyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
  cardTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
});
