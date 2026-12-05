import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { restoreStarterTemplates } from '../src/data/repository';
import { intervalText } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { fonts, MIN_TARGET, space, useHoistTheme } from '../src/ui/theme';

export default function Templates() {
  const { p } = useHoistTheme();
  const { templates, refresh } = useRecords();
  return (
    <Screen footer={<Button label="Add a template" onPress={() => router.push('/template-form')} />}>
      <Banner text="Starter names and intervals are editable starting points. Confirm every interval against your jurisdiction and your maintenance control program." />
      <Body muted>Templates are the task names you pick from when adding tasks to a unit. Changing one does not change tasks already on units.</Body>
      {templates.length === 0 ? <Body>No templates yet.</Body> : (
        <View style={[styles.table, { borderColor: p.rule }]}>
          {templates.map((t) => (
            <Pressable
              key={t.id}
              accessibilityRole="button"
              accessibilityLabel={`${t.name}. ${intervalText(t.intervalMonths)}.`}
              accessibilityHint="Edit this template"
              onPress={() => router.push({ pathname: '/template-form', params: { id: t.id } })}
              style={({ pressed }) => [styles.row, { borderBottomColor: p.rule, backgroundColor: pressed ? p.well : p.panel }]}
            >
              <Text style={[styles.name, { color: p.ink }]}>{t.name}</Text>
              <Text style={[styles.meta, { color: p.muted }]}>{intervalText(t.intervalMonths)}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <Button kind="quiet" label="Add missing starter templates" hint="Adds back any of the six starter names you deleted" onPress={() => void restoreStarterTemplates().then(refresh)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  table: { borderWidth: 1, borderRadius: 4, overflow: 'hidden', marginVertical: space.m },
  row: { minHeight: MIN_TARGET + 12, padding: space.m, borderBottomWidth: StyleSheet.hairlineWidth, justifyContent: 'center' },
  name: { fontFamily: fonts.body, fontSize: 17, fontWeight: '700' },
  meta: { fontFamily: fonts.body, fontSize: 14 },
});
