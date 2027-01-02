import { type ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import type { TaskStatus } from '../domain';
import { t } from '../i18n';
import { hapticSelection } from './haptics';
import { fonts, MIN_TARGET, space, statusColor, useHoistTheme } from './theme';

/** Symbol for each status. Decorative: the word next to it still says the status. */
const STATUS_ICON: Readonly<Record<TaskStatus, IconName>> = {
  overdue: 'overdue',
  dueMonth: 'soon',
  ok: 'ok',
  noDate: 'calendar',
};

/** Status in words with a solid indicator bar and a symbol; colour is never the only signal. */
export function StatusTag({ status }: { status: TaskStatus }) {
  const { p } = useHoistTheme();
  const c = statusColor(p, status);
  return (
    <View style={[styles.tag, { borderColor: c }]}>
      <View style={[styles.tagBar, { backgroundColor: c }]} />
      <View style={styles.tagIcon}>
        <Icon name={STATUS_ICON[status]} size={14} color={c} weight="semibold" />
      </View>
      <Text style={[styles.tagText, { color: c }]}>{t.status[status]}</Text>
    </View>
  );
}

export function ToggleRow({ label, value, onChange, help, disabled = false }: {
  label: string; value: boolean; onChange: (v: boolean) => void; help?: string; disabled?: boolean;
}) {
  const { p } = useHoistTheme();
  return (
    <View style={styles.fieldGap}>
      <View style={[styles.row, { borderColor: p.rule }]}>
        <Text style={[styles.rowText, { color: p.ink }]}>{label}</Text>
        <Switch
          accessibilityLabel={label}
          value={value}
          onValueChange={(next) => { hapticSelection(); onChange(next); }}
          disabled={disabled}
          trackColor={{ true: p.accent, false: p.rule }}
        />
      </View>
      {help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

/** Multi-select row. The state is spoken as checked/unchecked and also written as a word. */
export function CheckRow({ label, detail, checked, onToggle, checkedWord = t.common.done, uncheckedWord = t.common.notDone, disabled = false, accessibilityNote }: {
  label: string; detail?: string; checked: boolean; onToggle: () => void;
  /** Words beside the box. Pass null to rely on the box alone. */
  checkedWord?: string | null; uncheckedWord?: string | null;
  /** A row that cannot be chosen, such as a task already on the unit. */
  disabled?: boolean;
  /** Extra words for screen readers, such as why a row is disabled. */
  accessibilityNote?: string;
}) {
  const { p } = useHoistTheme();
  const word = checked ? checkedWord : uncheckedWord;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={[label, detail, accessibilityNote].filter(Boolean).join('. ')}
      disabled={disabled}
      onPress={() => { hapticSelection(); onToggle(); }}
      style={[styles.pick, { borderColor: checked ? p.accent : p.rule, backgroundColor: checked ? p.well : p.panel }]}
    >
      <View style={[styles.box, { borderColor: checked ? p.accent : disabled ? p.rule : p.muted, backgroundColor: checked ? p.accent : 'transparent' }]}>
        {checked ? <Icon name="check" size={18} color={p.onAccent} weight="bold" /> : null}
      </View>
      <View style={styles.pickText}>
        <Text style={[styles.pickLabel, { color: p.ink }]}>{label}</Text>
        {detail ? <Text style={[styles.pickDetail, { color: p.muted }]}>{detail}</Text> : null}
      </View>
      {word ? <Text style={[styles.pickState, { color: checked ? p.accent : p.muted }]}>{word}</Text> : null}
    </Pressable>
  );
}

/** Single-select row for long lists of buildings or units. */
export function RadioRow({ label, detail, selected, onSelect }: { label: string; detail?: string; selected: boolean; onSelect: () => void }) {
  const { p } = useHoistTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={detail ? `${label}. ${detail}` : label}
      onPress={() => { if (!selected) hapticSelection(); onSelect(); }}
      style={[styles.pick, { borderColor: selected ? p.accent : p.rule, backgroundColor: selected ? p.well : p.panel }]}
    >
      <View style={[styles.radio, { borderColor: selected ? p.accent : p.muted }]}>
        {selected ? <View style={[styles.radioDot, { backgroundColor: p.accent }]} /> : null}
      </View>
      <View style={styles.pickText}>
        <Text style={[styles.pickLabel, { color: p.ink }]}>{label}</Text>
        {detail ? <Text style={[styles.pickDetail, { color: p.muted }]}>{detail}</Text> : null}
      </View>
      {selected ? <Text style={[styles.pickState, { color: p.accent }]}>{t.common.selected}</Text> : null}
    </Pressable>
  );
}

export function EmptyPanel({ title, children }: { title: string; children: ReactNode }) {
  const { p } = useHoistTheme();
  return (
    <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
      <Text accessibilityRole="header" style={[styles.emptyTitle, { color: p.ink }]}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 2, overflow: 'hidden', alignSelf: 'flex-start' },
  tagBar: { width: 5, alignSelf: 'stretch' },
  tagIcon: { justifyContent: 'center', paddingStart: 7 },
  tagText: { fontFamily: fonts.display, fontSize: 13, fontWeight: '800', letterSpacing: 1.2, paddingHorizontal: 7, paddingVertical: 3 },
  fieldGap: { marginBottom: space.l },
  row: { minHeight: MIN_TARGET + 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, gap: space.m },
  rowText: { flex: 1, fontFamily: fonts.body, fontSize: 17 },
  help: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: space.xs },
  pick: { minHeight: MIN_TARGET + 8, flexDirection: 'row', alignItems: 'center', gap: space.m, borderWidth: 1, borderRadius: 4, padding: space.m, marginBottom: space.s },
  box: { width: 26, height: 26, borderWidth: 2, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  radio: { width: 26, height: 26, borderWidth: 2, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 12, height: 12, borderRadius: 6 },
  pickText: { flex: 1 },
  pickLabel: { fontFamily: fonts.body, fontSize: 16, fontWeight: '700', lineHeight: 21 },
  pickDetail: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19 },
  pickState: { fontFamily: fonts.display, fontSize: 12, fontWeight: '800', letterSpacing: 1.1 },
  empty: { borderWidth: 1, borderRadius: 4, padding: space.xl, marginBottom: space.l },
  emptyTitle: { fontFamily: fonts.body, fontSize: 22, lineHeight: 28, fontWeight: '800', marginBottom: space.s },
});
