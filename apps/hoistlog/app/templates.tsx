import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { restoreStarterTemplates } from '../src/data/repository';
import { useRecords } from '../src/state/AppState';
import { t } from '../src/i18n';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { fonts, MIN_TARGET, space, useHoistTheme } from '../src/ui/theme';

export default function Templates() {
  const { p } = useHoistTheme();
  const { templates, refresh } = useRecords();
  return (
    <Screen footer={<Button label={t.templates.addTemplate} icon="add" onPress={() => router.push('/template-form')} />}>
      <Banner text={t.templates.banner} />
      <Body muted>{t.templates.intro}</Body>
      {templates.length === 0 ? <Body>{t.templates.none}</Body> : (
        <View style={[styles.table, { borderColor: p.rule }]}>
          {templates.map((tpl) => (
            <Pressable
              key={tpl.id}
              accessibilityRole="button"
              accessibilityLabel={t.templates.rowSpoken(tpl.name, t.intervalText(tpl.intervalMonths))}
              accessibilityHint={t.templates.editHint}
              onPress={() => router.push({ pathname: '/template-form', params: { id: tpl.id } })}
              style={({ pressed }) => [styles.row, { borderBottomColor: p.rule, backgroundColor: pressed ? p.well : p.panel }]}
            >
              <Text style={[styles.name, { color: p.ink }]}>{tpl.name}</Text>
              <Text style={[styles.meta, { color: p.muted }]}>{t.intervalText(tpl.intervalMonths)}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <Button kind="quiet" label={t.templates.addStarters} icon="restore" hint={t.templates.addStartersHint} onPress={() => void restoreStarterTemplates().then(refresh)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  table: { borderWidth: 1, borderRadius: 4, overflow: 'hidden', marginVertical: space.m },
  row: { minHeight: MIN_TARGET + 12, padding: space.m, borderBottomWidth: StyleSheet.hairlineWidth, justifyContent: 'center' },
  name: { fontFamily: fonts.body, fontSize: 17, fontWeight: '700' },
  meta: { fontFamily: fonts.body, fontSize: 14 },
});
