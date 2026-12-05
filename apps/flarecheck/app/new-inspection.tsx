import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createInspection, getPreference, setPreference } from '../src/data/repository';
import { dateKey } from '../src/domain/dates.ts';
import { makeInspection } from '../src/domain/inspection.ts';
import { newId } from '../src/domain/text.ts';
import type { Site } from '../src/domain/types.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, DateField, Field, SectionLabel } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { useKeyboardVisible } from '../src/ui/useKeyboardVisible';
import { MIN_TARGET, RADIUS, space, useFlareTheme } from '../src/ui/theme';
import { KeyboardFill } from '../src/ui/KeyboardFill';

const INSPECTOR_PREF = 'inspector-name';

function SitePick({ site, on, onPress }: { site: Site; on: boolean; onPress: () => void }) {
  const { p } = useFlareTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={site.name}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={[styles.pick, { backgroundColor: on ? p.accent : p.panel, borderColor: on ? p.accent : p.rule }]}
    >
      <Text style={[styles.pickText, { color: on ? p.onAccent : p.ink }]}>{site.name}</Text>
      {site.address ? <Text style={[styles.pickSub, { color: on ? p.onAccent : p.muted }]}>{site.address}</Text> : null}
    </Pressable>
  );
}

export default function NewInspection() {
  const { p } = useFlareTheme();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const { siteId } = useLocalSearchParams<{ siteId?: string }>();
  const { sites, templates, summaries, refresh } = useRecords();
  const [selected, setSelected] = useState<string | null>(siteId ?? (sites.length === 1 ? sites[0]?.id ?? null : null));
  const [templateId, setTemplateId] = useState<string>(templates[0]?.id ?? '');
  const [inspector, setInspector] = useState('');
  const [date, setDate] = useState<string | null>(dateKey(new Date()));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { getPreference(INSPECTOR_PREF).then((v) => { if (v) setInspector((cur) => cur || v); }).catch(() => undefined); }, []);
  useEffect(() => { if (!templateId && templates[0]) setTemplateId(templates[0].id); }, [templates, templateId]);

  const template = templates.find((t) => t.id === templateId);
  const site = sites.find((s) => s.id === selected);
  const existingDraft = summaries.find((s) => s.site.id === selected)?.draft ?? null;

  const start = async () => {
    setError(null);
    if (!site) { setError('Choose a site first.'); return; }
    if (!template) { setError('Choose a checklist. You can add one from Settings.'); return; }
    if (!date) { setError('Choose the inspection date.'); return; }
    try {
      setSaving(true);
      const inspection = makeInspection({
        id: newId('insp'), siteId: site.id, templateName: template.name, sections: template.sections,
        date, inspector, status: 'draft', finishedOn: null,
      });
      await createInspection(inspection);
      await setPreference(INSPECTOR_PREF, inspection.inspector);
      hapticSuccess();
      await refresh();
      router.replace({ pathname: '/walk/[id]', params: { id: inspection.id } });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This inspection could not be started.');
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <View>
      {error ? <Banner tone="error" text={error} /> : null}
      {existingDraft ? (
        <Banner
          text={`${site?.name ?? 'This site'} already has a draft from ${existingDraft.date}.`}
          action={{ label: 'Resume it', onPress: () => router.replace({ pathname: '/walk/[id]', params: { id: existingDraft.id } }) }}
        />
      ) : null}
      {siteId && site ? <Body>Site: {site.name}</Body> : <SectionLabel>Site</SectionLabel>}
      {!siteId && sites.length === 0 ? <Body muted>Add a site first from the home screen.</Body> : null}
    </View>
  );

  const footer = (
    <View style={styles.formBlock}>
      <SectionLabel>Walk details</SectionLabel>
      {templates.length === 0 ? <Banner text="There are no checklists yet. Add one under Settings, then Checklists." /> : (
        <Choice
          label="Checklist"
          options={templates.map((t) => t.id)}
          value={templateId}
          onChange={setTemplateId}
          labels={Object.fromEntries(templates.map((t) => [t.id, t.name]))}
        />
      )}
      <Field label="Inspector name" help="Printed on the report. Remembered on this phone." value={inspector} onChangeText={setInspector} maxLength={80} autoCapitalize="words" />
      <DateField label="Inspection date" value={date} onChange={setDate} maximumDate={new Date()} />
    </View>
  );

  return (
    <KeyboardFill style={{ flex: 1, backgroundColor: p.canvas }}>
      <View style={{ flex: 1 }}>
        <FlashList
          data={siteId ? [] : sites}
          keyExtractor={(s) => s.id}
          ListHeaderComponent={header}
          ListFooterComponent={footer}
          renderItem={({ item }) => <SitePick site={item} on={item.id === selected} onPress={() => setSelected(item.id)} />}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.l, paddingBottom: space.l }}
        />
      </View>
      <View style={[styles.footerBar, { paddingBottom: (keyboardVisible ? 0 : insets.bottom) + space.m, backgroundColor: p.canvas, borderTopColor: p.rule }]}>
        <Button label="Start walk" disabled={saving} onPress={() => void start()} />
      </View>
    </KeyboardFill>
  );
}

const styles = StyleSheet.create({
  pick: { minHeight: MIN_TARGET + 8, borderWidth: 1, borderRadius: RADIUS, paddingHorizontal: space.l, paddingVertical: space.m, marginBottom: space.s, justifyContent: 'center' },
  pickText: { fontSize: 17, fontWeight: '700' },
  pickSub: { fontSize: 14 },
  formBlock: { marginTop: space.m },
  footerBar: { paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
});
