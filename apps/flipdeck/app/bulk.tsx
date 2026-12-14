import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Icon } from '@foundry/icons';
import { dayKey } from '../src/dates';
import { makeCard, parseBulk } from '../src/domain';
import { dropExisting } from '../src/paste';
import { hapticSuccess } from '../src/haptics';
import { addCards, getDecks } from '../src/store';
import { useTone } from '../src/theme';
import { Button, COLUMN, Section } from '../src/ui';

const newId = (i: number) => 'c-' + Date.now().toString(36) + i.toString(36) + Math.random().toString(36).slice(2, 6);

export default function BulkScreen() {
  const t = useTone();
  const router = useRouter();
  const { deck } = useLocalSearchParams<{ deck?: string }>();
  const [text, setText] = useState('');
  const parsed = useMemo(() => parseBulk(text), [text]);
  const fresh = useMemo(() => dropExisting(parsed.pairs, getDecks().find((d) => d.id === deck)), [parsed, deck]);

  const add = () => {
    if (!deck || fresh.pairs.length === 0) return;
    const today = dayKey(new Date());
    addCards(deck, fresh.pairs.map(([f, b], i) => makeCard(newId(i), f, b, today)));
    hapticSuccess();
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ ...COLUMN, padding: 20, gap: 20 }} keyboardShouldPersistTaps="handled">
        <Section t={t} title="One card per line: front - back">
          <View style={{ backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, paddingHorizontal: 16, paddingVertical: 8 }}>
            <TextInput value={text} onChangeText={setText} multiline autoFocus accessibilityLabel="Cards, one per line"
              placeholder={'hola - hello\nadiós - goodbye'} placeholderTextColor={t.muted}
              style={{ minHeight: 200, color: t.ink, fontSize: 18, lineHeight: 26, textAlignVertical: 'top' }} />
          </View>
        </Section>
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name={fresh.pairs.length ? 'done' : 'info'} size={18} color={fresh.pairs.length ? t.good : t.muted} />
          <Text style={{ color: t.muted, fontSize: 15, flex: 1 }}>
            {fresh.pairs.length} {fresh.pairs.length === 1 ? 'card' : 'cards'} ready{fresh.duplicates ? ` · ${fresh.duplicates} already in deck` : ''}{parsed.skipped ? ` · ${parsed.skipped} ${parsed.skipped === 1 ? 'line' : 'lines'} skipped` : ''}
          </Text>
        </View>
        <Button t={t} icon="add" label={`Add ${fresh.pairs.length || ''}`.trim()} disabled={fresh.pairs.length === 0} onPress={add} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
