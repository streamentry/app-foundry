import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Icon } from '@foundry/icons';
import { dayKey } from '../src/dates';
import { FieldError, MAX_CARDS, editCard, makeCard } from '../src/domain';
import { t as S } from '../src/i18n';
import { hapticSuccess } from '../src/haptics';
import { addCards, getDecks, removeCard, totalCards, updateCard } from '../src/store';
import { cardFont, useTone } from '../src/theme';
import { Button, COLUMN, Section } from '../src/ui';

const newId = () => 'c-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export default function CardScreen() {
  const t = useTone();
  const router = useRouter();
  const { deck, id } = useLocalSearchParams<{ deck?: string; id?: string }>();
  const existing = useMemo(() => (id ? getDecks().flatMap((d) => d.cards).find((c) => c.id === id) : undefined), [id]);
  const [front, setFront] = useState(existing?.front ?? '');
  const [back, setBack] = useState(existing?.back ?? '');
  const [added, setAdded] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const fail = (e: unknown) => setError(e instanceof FieldError ? S.fieldError(e.code, e.max) : S.saveCardFailed);
  const save = () => {
    try {
      if (existing) { const next = editCard(existing, front, back); updateCard(existing.id, () => next); hapticSuccess(); router.back(); return; }
      if (!deck) return;
      if (totalCards() >= MAX_CARDS) { setError(S.cardLimit(MAX_CARDS)); return; }
      addCards(deck, [makeCard(newId(), front, back, dayKey(new Date()))]);
      hapticSuccess();
      setFront(''); setBack(''); setError(null); setAdded((n) => n + 1);
    } catch (e) { fail(e); }
  };
  const remove = () => {
    if (!existing) return;
    Alert.alert(S.deleteCardTitle, S.deleteCardBody, [
      { text: S.keep, style: 'cancel' },
      { text: S.delete, style: 'destructive', onPress: () => { removeCard(existing.id); router.back(); } },
    ]);
  };
  const field = (label: string, placeholder: string, value: string, set: (v: string) => void, auto: boolean) => (
    <Section t={t} title={label}>
      <View style={{ backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, paddingHorizontal: 16, paddingVertical: 8 }}>
        <TextInput value={value} onChangeText={(v) => { set(v); setError(null); }} multiline maxLength={500} autoFocus={auto} accessibilityLabel={label}
          placeholder={placeholder} placeholderTextColor={t.muted}
          style={{ minHeight: 92, color: t.ink, fontSize: 22, lineHeight: 30, fontFamily: cardFont, textAlignVertical: 'top' }} />
      </View>
    </Section>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: existing ? S.editCardTitle : S.newCardTitle }} />
      <ScrollView contentContainerStyle={{ ...COLUMN, padding: 20, gap: 20 }} keyboardShouldPersistTaps="handled">
        {field(S.front, S.frontPlaceholder, front, setFront, !existing)}
        {field(S.back_, S.backPlaceholder, back, setBack, false)}
        {added > 0 && !existing ? (
          <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Icon name="done" size={18} color={t.good} />
            <Text style={{ color: t.good, fontSize: 15, fontWeight: '700' }}>{S.added(added)}</Text>
          </View>
        ) : null}
        {error ? (
          <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Icon name="warning" size={18} color={t.again} />
            <Text style={{ color: t.again, fontSize: 15, fontWeight: '600', flex: 1 }}>{error}</Text>
          </View>
        ) : null}
        <Button t={t} icon="save" label={existing ? S.save : S.addCard} onPress={save} />
        {existing ? <Button t={t} icon="delete" label={S.deleteCard} quiet onPress={remove} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
