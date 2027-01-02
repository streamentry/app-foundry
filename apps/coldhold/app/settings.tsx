import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { TelemetryConsentToggle, useTelemetryConsent } from '@foundry/telemetry';
import { anyReminder } from '../src/domain/reminderSettings.ts';
import { TEMP_SCALES } from '../src/domain/temperature.ts';
import { MAX_INITIALS_INPUT } from '../src/domain/text.ts';
import { isRTL, language, languageChoice, t } from '../src/i18n';
import { LANGUAGES } from '../src/i18n/languages.ts';
import { LINKS } from '../src/links.ts';
import { shareReadingsCSV } from '../src/services/files.ts';
import { useHold } from '../src/state/AppState';
import { Banner, SectionLabel } from '../src/ui/components';
import { Choice } from '../src/ui/forms';
import { ControlRow, Group, GroupBody, Row } from '../src/ui/rows';
import { Screen } from '../src/ui/Screen';
import { useRecordFiles } from '../src/ui/settings/useRecordFiles.ts';
import { useCount } from '../src/ui/useCount.ts';
import { fonts, MIN_TARGET, space, useHoldTheme } from '../src/ui/theme.ts';
import { useRunner, type Run } from '../src/ui/useRunner.ts';
import { Text, TextInput } from '../src/ui/Text';

/** A value typed in place and saved when the field is left. */
function InlineInput({ label, saved, save, run, maxLength, caps = false, testID }: {
  label: string; saved: string; save: (v: string) => Promise<void>; run: Run; maxLength: number; caps?: boolean; testID: string;
}) {
  const { p } = useHoldTheme();
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null && draft.trim() !== saved) void run(async () => { await save(draft); return null; });
    setDraft(null);
  };
  return (
    <TextInput testID={testID} accessibilityLabel={label} value={draft ?? saved} onChangeText={setDraft} onBlur={commit} onSubmitEditing={commit} maxLength={maxLength}
      placeholder="–" placeholderTextColor={p.muted} autoCapitalize={caps ? 'characters' : 'words'} autoCorrect={false} returnKeyType="done" style={[styles.input, { color: p.ink }]} />
  );
}

function KitchenSection({ run }: { run: Run }) {
  const { scale, setScale, initials, setInitials, kitchen, setKitchen, reminders } = useHold();
  return (
    <>
      <Group>
        <ControlRow icon="feed" label={t('field.kitchen')}><InlineInput testID="set-kitchen" label={t('field.kitchen')} saved={kitchen} save={setKitchen} run={run} maxLength={60} /></ControlRow>
        <ControlRow icon="person" label={t('field.initials')}><InlineInput testID="set-initials" label={t('field.initials')} saved={initials} save={setInitials} run={run} maxLength={MAX_INITIALS_INPUT} caps /></ControlRow>
        <ControlRow icon="thermometer" label={t('settings.scale')}>
          <View><Choice testID="scale" showLabel={false} label={t('settings.scale')} value={scale} onChange={(s) => void setScale(s)} options={TEMP_SCALES.map((value) => ({ value, label: `°${value}` }))} /></View>
        </ControlRow>
      </Group>
      <Group>
        <Row testID="open-reminders" icon="bell" label={t('nav.reminders')} value={t(anyReminder(reminders) ? 'common.on' : 'common.off')} onPress={() => router.push('/reminders')} />
        <Row testID="open-actions" icon="wrench" label={t('nav.actions')} onPress={() => router.push('/actions')} />
        <Row testID="open-language" icon="language" label={t('nav.language')} value={languageChoice ? LANGUAGES[languageChoice] : t('language.device')} onPress={() => router.push('/language')} />
      </Group>
    </>
  );
}

export default function Settings() {
  const { p } = useHoldTheme();
  const { busy, message, setMessage, run } = useRunner();
  const count = useCount();
  const files = useRecordFiles(run);
  const { available } = useTelemetryConsent();
  return (
    <Screen testID="settings">
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <KitchenSection run={run} />
      <SectionLabel>{t('settings.records')}</SectionLabel>
      <Group caption={t('records.note')}>
        <Row testID="export-all" icon="exportTable" label={t('report.csv')} chevron={false} disabled={busy} onPress={() => void run(async () => { await shareReadingsCSV(null); count('log_shared'); return null; })} />
        <Row testID="backup" icon="archive" label={t('settings.backup')} chevron={false} disabled={busy} onPress={files.backup} />
        <Row testID="restore" icon="restore" label={t('settings.restore')} chevron={false} disabled={busy} onPress={files.restore} />
        <Row testID="delete-all" icon="delete" danger label={t('settings.deleteAll')} chevron={false} disabled={busy} onPress={files.deleteAll} />
      </Group>
      <SectionLabel>{t('settings.about')}</SectionLabel>
      <Group caption={t('settings.aboutBody')}>
        {available ? <GroupBody><TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.panel }} locale={language} /></GroupBody> : null}
        <Row icon="privacy" label={t('settings.privacy')} onPress={() => void Linking.openURL(LINKS.privacy)} />
        <Row icon="info" label={t('settings.support')} onPress={() => void Linking.openURL(LINKS.support)} />
      </Group>
      <Text testID="version" style={[styles.version, { color: p.muted }]}>{`ColdHold ${Constants.expoConfig?.version ?? ''}`}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: { flexGrow: 1, flexShrink: 1, minWidth: 110, minHeight: MIN_TARGET, textAlign: isRTL ? 'left' : 'right', fontFamily: fonts.body, fontSize: 17, fontWeight: '600', paddingVertical: 0 },
  version: { fontFamily: fonts.body, fontSize: 14, marginTop: space.s, textAlign: 'center' },
});
