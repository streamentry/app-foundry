import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { makeFinding, newId, PRIORITIES, PRIORITY_LABELS, type Priority } from '../domain';
import { Button, Field, Choice, SectionLabel } from './components';
import { ToggleRow } from './controls';
import { fonts, MIN_TARGET, space, useHoistTheme } from './theme';

export interface FindingDraft {
  readonly key: string;
  readonly description: string;
  readonly priority: Priority;
  readonly redTagged: boolean;
}

/** Validates one draft with placeholder ids so errors show while typing, not only on save. */
export function checkDraft(draft: Omit<FindingDraft, 'key'>): string | null {
  try {
    makeFinding({
      id: 'draft', buildingId: 'draft', unitId: 'draft', visitId: null, description: draft.description, priority: draft.priority,
      redTagged: draft.redTagged, openedOn: '2000-01-01', closedOn: null, resolution: '',
    });
    return null;
  } catch (e: unknown) {
    return e instanceof Error ? e.message : 'This finding is not valid.';
  }
}

/** Adds findings to a visit in place: description, priority and an optional red-tag note. */
export function FindingDrafts({ drafts, onChange }: { drafts: readonly FindingDraft[]; onChange: (next: readonly FindingDraft[]) => void }) {
  const { p } = useHoistTheme();
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('med');
  const [redTagged, setRedTagged] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    const problem = checkDraft({ description, priority, redTagged });
    if (problem) { setError(problem); return; }
    onChange([...drafts, { key: newId('draft'), description: description.trim(), priority, redTagged }]);
    setDescription('');
    setRedTagged(false);
    setError(null);
  };

  return (
    <View>
      <SectionLabel>New findings</SectionLabel>
      {drafts.map((d) => (
        <View key={d.key} style={[styles.draft, { borderColor: p.rule, backgroundColor: p.panel }]}>
          <View style={styles.draftText} accessible accessibilityLabel={`${PRIORITY_LABELS[d.priority]} priority finding${d.redTagged ? ', red-tagged or out of service as recorded' : ''}. ${d.description}`}>
            <Text style={[styles.meta, { color: p.finding }]}>{PRIORITY_LABELS[d.priority].toUpperCase()}{d.redTagged ? ' · RED-TAGGED / OUT OF SERVICE (AS RECORDED)' : ''}</Text>
            <Text style={[styles.desc, { color: p.ink }]}>{d.description}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Remove finding: ${d.description}`}
            onPress={() => onChange(drafts.filter((x) => x.key !== d.key))} style={styles.remove}>
            <Text style={[styles.removeText, { color: p.overdue }]}>Remove</Text>
          </Pressable>
        </View>
      ))}
      <Field label="Finding" value={description} onChangeText={(t) => { setDescription(t); setError(null); }}
        placeholder="What you found" error={error} multiline maxLength={500} />
      <Choice label="Priority" options={PRIORITIES} labels={PRIORITY_LABELS} value={priority} onChange={setPriority} />
      <ToggleRow label="Red-tagged / out of service" value={redTagged} onChange={setRedTagged}
        help="Recorded as you describe it. HoistLog does not decide whether a unit is safe." />
      <Button kind="quiet" label="Add this finding" onPress={add} />
    </View>
  );
}

const styles = StyleSheet.create({
  draft: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 4, padding: space.m, marginBottom: space.s, gap: space.s },
  draftText: { flex: 1 },
  meta: { fontFamily: fonts.display, fontSize: 13, fontWeight: '800', letterSpacing: 0.8 },
  desc: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22 },
  remove: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'center' },
  removeText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '700' },
});
