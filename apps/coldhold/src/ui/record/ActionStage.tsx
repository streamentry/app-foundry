import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Icon } from '@foundry/icons';
import type { ActionOption } from '../../domain/corrective.ts';
import { READING_STATUS_KEYS } from '../../domain/readings.ts';
import type { HoldUnit } from '../../domain/units.ts';
import { t } from '../../i18n';
import { Banner, Button, Card, IconButton, SectionLabel, StatusChip } from '../components';
import { limitsText } from '../describe.ts';
import { hapticSelection } from '../haptics.ts';
import { showTemp } from '../numbers.ts';
import { Group } from '../rows';
import { fonts, space, tabular, useHoldTheme } from '../theme.ts';
import type { RecordForm } from './useRecordForm.ts';
import { Text, TextInput } from '../Text';

function ActionRow({ action, on, index, onPress }: { action: ActionOption; on: boolean; index: number; onPress: () => void }) {
  const { p } = useHoldTheme();
  return (
    <Pressable
      testID={`action-${index}`}
      accessibilityRole="radio"
      accessibilityLabel={action.label}
      accessibilityState={{ checked: on, selected: on }}
      onPress={() => { if (!on) hapticSelection(); onPress(); }}
      style={({ pressed }) => [styles.row, { backgroundColor: on ? p.coldSoft : pressed ? p.well : 'transparent' }]}
    >
      <Icon name={on ? 'done' : 'todo'} size={24} color={on ? p.accent : p.muted} />
      <Text style={[styles.label, { color: p.ink, fontWeight: on ? '700' : '500' }]}>{action.label}</Text>
    </Pressable>
  );
}

/** The note is the last row of the card, so its label can never be mistaken for the one of the initials below it. */
function NoteRow({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const { p } = useHoldTheme();
  return (
    <View style={styles.row}>
      <Icon name="note" size={22} color={p.muted} />
      <TextInput
        testID="note"
        accessibilityLabel={t('out.noteLabel')}
        accessibilityHint={t('out.notePlaceholder')}
        placeholder={t('out.noteLabel')}
        placeholderTextColor={p.muted}
        value={value}
        onChangeText={onChange}
        multiline
        submitBehavior="blurAndSubmit"
        returnKeyType="done"
        maxLength={300}
        style={[styles.note, { color: p.ink }]}
      />
    </View>
  );
}

/** Second stage, only for a reading outside the limits: what was done about it. It cannot be skipped. */
export function ActionStage({ unit, form, onEdit }: { unit: HoldUnit; form: RecordForm; onEdit: () => void }) {
  const { p } = useHoldTheme();
  const { tenths, status, scale, actions, actionId } = form;
  if (tenths === null || status === null) return null;
  return (
    <View>
      <Card style={[styles.summary, { borderColor: p.out }]}>
        <View style={styles.words}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.value, tabular, { color: p.out }]}>{showTemp(tenths, scale)}</Text>
          <View style={styles.meta}>
            <StatusChip status="out" word={t(READING_STATUS_KEYS[status])} />
            <Text style={[styles.limits, { color: p.ink }]}>{limitsText(unit, scale)}</Text>
          </View>
        </View>
        <IconButton testID="edit-temperature" icon="edit" tone="danger" label={t('record.editTemp')} onPress={onEdit} />
      </Card>
      <SectionLabel>{t('out.title')}</SectionLabel>
      {actions.length === 0 ? (
        <>
          <Banner tone="error" text={t('out.noActions')} />
          <Button icon="edit" kind="quiet" label={t('nav.actions')} onPress={() => { router.dismiss(); router.push('/actions'); }} />
        </>
      ) : (
        <Group>
          {actions.map((a, i) => <ActionRow key={a.id} action={a} index={i} on={a.id === actionId} onPress={() => form.setActionId(a.id)} />)}
          <NoteRow value={form.note} onChange={form.setNote} />
        </Group>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: 0 },
  words: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.m, rowGap: space.xs },
  value: { fontFamily: fonts.figure, fontSize: 38, lineHeight: 46, fontWeight: '700' },
  meta: { gap: 2, alignItems: 'flex-start' },
  limits: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: space.l, paddingVertical: space.xs },
  note: { flex: 1, minHeight: 40, paddingTop: 9, paddingBottom: 9, fontFamily: fonts.body, fontSize: 17, textAlignVertical: 'center' },
  label: { flex: 1, fontFamily: fonts.body, fontSize: 17, lineHeight: 23 },
});
