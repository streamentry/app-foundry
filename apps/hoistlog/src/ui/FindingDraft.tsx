import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { makeFinding, newId, PRIORITIES, type Priority } from '../domain';
import { localizeError, t } from '../i18n';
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
    return e instanceof Error ? localizeError(e.message, t) : t.finding.draftNotValid;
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
      <SectionLabel>{t.finding.newFindings}</SectionLabel>
      {drafts.map((d) => (
        <View key={d.key} style={[styles.draft, { borderColor: p.rule, backgroundColor: p.panel }]}>
          <View style={styles.draftText} accessible accessibilityLabel={t.finding.draftSpoken(t.priorities[d.priority], d.redTagged, d.description)}>
            <Text style={[styles.meta, { color: p.finding }]}>{[t.priorities[d.priority].toUpperCase(), d.redTagged ? t.finding.redTaggedWords : ''].filter(Boolean).join(' · ')}</Text>
            <Text style={[styles.desc, { color: p.ink }]}>{d.description}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t.finding.removeFinding(d.description)}
            onPress={() => onChange(drafts.filter((x) => x.key !== d.key))} style={styles.remove}>
            <Text style={[styles.removeText, { color: p.overdue }]}>{t.finding.removeAction}</Text>
          </Pressable>
        </View>
      ))}
      <Field label={t.finding.fieldFinding} value={description} onChangeText={(text) => { setDescription(text); setError(null); }}
        placeholder={t.finding.draftPlaceholder} error={error} multiline maxLength={500} />
      <Choice label={t.finding.fieldPriority} options={PRIORITIES} labels={t.priorities} value={priority} onChange={setPriority} />
      <ToggleRow label={t.finding.redTaggedToggle} value={redTagged} onChange={setRedTagged}
        help={t.finding.redTaggedHelp} />
      <Button kind="quiet" label={t.finding.addThisFinding} icon="add" onPress={add} />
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
