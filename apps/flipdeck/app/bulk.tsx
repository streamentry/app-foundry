import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Icon } from '@foundry/icons';
import { dayKey } from '../src/dates';
import { makeCard, parseBulk } from '../src/domain';
import { isRTL, t as S } from '../src/i18n';
import { dropExisting } from '../src/paste';
import { hapticSuccess } from '../src/haptics';
import { addCards, getDecks } from '../src/store';
import { cardFont, useTone, type Tone } from '../src/theme';
import { Button, COLUMN, Section } from '../src/ui';

const newId = (i: number) => 'c-' + Date.now().toString(36) + i.toString(36) + Math.random().toString(36).slice(2, 6);
/** Enough rows to check that the split between front and back is right, without pushing the Add button far down. */
const PREVIEW_ROWS = 4;

/** The first parsed cards as they will be saved, so a wrong separator shows before anything is added. */
function Preview({ t, pairs }: { t: Tone; pairs: readonly (readonly [string, string])[] }) {
  const rows = pairs.slice(0, PREVIEW_ROWS);
  const more = pairs.length - rows.length;
  return (
    <Section t={t} title={S.previewTitle}>
      <View style={{ backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
        {rows.map(([front, back], i) => (
          <View key={i} accessible accessibilityLabel={`${front}. ${back}`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderColor: t.line }}>
            <Icon name="card" size={18} color={t.accent} />
            <Text numberOfLines={1} style={{ flex: 1, color: t.ink, fontSize: 17, fontFamily: cardFont }}>{front}</Text>
            <Icon name={isRTL ? 'chevronLeft' : 'chevronRight'} size={14} color={t.muted} />
            <Text numberOfLines={1} style={{ flex: 1, color: t.muted, fontSize: 15 }}>{back}</Text>
          </View>
        ))}
        {more > 0 ? (
          <Text style={{ color: t.muted, fontSize: 14, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderColor: t.line }}>{S.previewMore(more)}</Text>
        ) : null}
      </View>
    </Section>
  );
}

export default function BulkScreen() {
  const t = useTone();
  const router = useRouter();
  const { deck } = useLocalSearchParams<{ deck?: string }>();
  const [text, setText] = useState('');
  const parsed = useMemo(() => parseBulk(text), [text]);
  const fresh = useMemo(() => dropExisting(parsed.pairs, getDecks().find((d) => d.id === deck)), [parsed, deck]);
  const ready = fresh.pairs.length;

  const add = () => {
    if (!deck || ready === 0) return;
    const today = dayKey(new Date());
    addCards(deck, fresh.pairs.map(([f, b], i) => makeCard(newId(i), f, b, today)));
    hapticSuccess();
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ ...COLUMN, padding: 20, gap: 20 }} keyboardShouldPersistTaps="handled">
        <Section t={t} title={S.pasteHeader}>
          <View style={{ backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, paddingHorizontal: 16, paddingVertical: 8 }}>
            <TextInput value={text} onChangeText={setText} multiline autoFocus accessibilityLabel={S.pasteSpoken}
              placeholder={S.pastePlaceholder} placeholderTextColor={t.muted}
              style={{ minHeight: 200, color: t.ink, fontSize: 18, lineHeight: 26, textAlignVertical: 'top' }} />
          </View>
        </Section>
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name={ready ? 'done' : 'info'} size={18} color={ready ? t.good : t.muted} />
          <Text style={{ color: t.muted, fontSize: 15, flex: 1 }}>{S.pasteStatus(ready, fresh.duplicates, parsed.skipped)}</Text>
        </View>
        {ready > 0 ? <Preview t={t} pairs={fresh.pairs} /> : null}
        <Button t={t} icon="add" label={S.addN(ready)} disabled={ready === 0} onPress={add} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
