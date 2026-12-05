import { Pressable, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { countItems } from '../src/domain/checklist.ts';
import { useRecords } from '../src/state/AppState';
import { Body, Button, Screen, Title } from '../src/ui/components';
import { MIN_TARGET, RADIUS, space, useFlareTheme } from '../src/ui/theme';

export default function Checklists() {
  const { p } = useFlareTheme();
  const { templates } = useRecords();
  return (
    <Screen footer={<Button label="New checklist" onPress={() => router.push({ pathname: '/checklist/[id]', params: { id: 'new' } })} />}>
      <Title title="Checklists" note="Your own sections and items. Finished inspections keep a copy of the checklist as it was, so edits here never change past records." />
      {templates.length === 0 ? <Body muted>No checklists yet. Add one to start an inspection.</Body> : null}
      {templates.map((t) => {
        const items = countItems(t.sections);
        return (
          <Pressable
            key={t.id}
            accessibilityRole="button"
            accessibilityLabel={`${t.name}. ${t.sections.length} sections, ${items} items.`}
            accessibilityHint="Edit this checklist"
            onPress={() => router.push({ pathname: '/checklist/[id]', params: { id: t.id } })}
            style={[styles.row, { backgroundColor: p.panel, borderColor: p.rule }]}
          >
            <Text style={[styles.name, { color: p.ink }]}>{t.name}</Text>
            <Text style={[styles.meta, { color: p.muted }]}>{t.sections.length} sections · {items} items</Text>
          </Pressable>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 8, borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS, padding: space.l, marginBottom: space.s },
  name: { fontSize: 18, fontWeight: '700' },
  meta: { fontSize: 15, marginTop: 2 },
});
