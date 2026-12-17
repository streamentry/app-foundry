import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { canEditAppealDate, canEditSteps, dateLabel, deadlineInfo, type Bill } from '../../domain/index.ts';
import { IconButton, SectionLabel } from '../components';
import { DeadlineChip } from '../status';
import { MIN_TARGET, space, useLedgerTheme } from '../theme';

interface Props {
  readonly bill: Bill;
  readonly today: string;
  readonly busy: boolean;
  readonly onToggle: (stepId: string) => void;
  readonly onRemove: (stepId: string) => void;
}

/** The appeal-by date (you set this) and the editable checklist. */
export function AppealSection({ bill, today, busy, onToggle, onRemove }: Props) {
  const { p } = useLedgerTheme();
  const dateEditable = canEditAppealDate(bill.state);
  const stepsEditable = canEditSteps(bill.state);
  const info = bill.appealBy ? deadlineInfo(bill.appealBy, today) : null;
  const open = (pathname: '/appeal-form' | '/step-form', extra?: Record<string, string>) => router.push({ pathname, params: { billId: bill.id, ...extra } });
  return (
    <>
      <SectionLabel
        icon="list"
        right={stepsEditable ? <IconButton icon="add" label="Add checklist step" onPress={() => open('/step-form')} /> : undefined}
      >
        Appeal checklist
      </SectionLabel>
      <View style={styles.dateRow}>
        <Icon name="calendar" size={22} color={p.accent} />
        <View style={styles.flex}>
          <Text style={[styles.title, { color: p.ink }]}>{bill.appealBy ? `Appeal by ${dateLabel(bill.appealBy)}` : 'No appeal-by date'}</Text>
          <Text style={[styles.sub, { color: p.muted }]}>You set this</Text>
        </View>
        {info ? <DeadlineChip info={info} what="Appeal by" /> : null}
        {dateEditable ? <IconButton icon="edit" label="Set appeal-by date" onPress={() => open('/appeal-form')} /> : null}
      </View>
      {bill.steps.map((s) => (
        <View key={s.id} style={[styles.step, { borderBottomColor: p.rule }]}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel={s.title}
            accessibilityState={{ checked: s.done, disabled: !stepsEditable || busy }}
            disabled={!stepsEditable || busy}
            onPress={() => onToggle(s.id)}
            style={styles.stepMain}
          >
            <Icon name={s.done ? 'ok' : 'todo'} size={24} color={s.done ? p.settled : p.muted} />
            <Text style={[styles.stepText, { color: s.done ? p.muted : p.ink, textDecorationLine: s.done ? 'line-through' : 'none' }]}>{s.title}</Text>
          </Pressable>
          {stepsEditable ? (
            <>
              <IconButton icon="edit" label={`Rename step ${s.title}`} well={false} onPress={() => open('/step-form', { stepId: s.id })} />
              <IconButton icon="delete" tone="danger" label={`Delete step ${s.title}`} well={false} onPress={() => onRemove(s.id)} />
            </>
          ) : null}
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  dateRow: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.m },
  flex: { flex: 1 },
  title: { fontSize: 17, fontWeight: '600' },
  sub: { fontSize: 14 },
  step: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  stepMain: { flex: 1, minHeight: Math.max(MIN_TARGET, 56), flexDirection: 'row', alignItems: 'center', gap: space.m },
  stepText: { flex: 1, fontSize: 17, lineHeight: 23 },
});
