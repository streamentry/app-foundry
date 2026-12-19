import { useState } from 'react';
import { AccessibilityInfo, Alert, Linking, Platform, Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';
import Constants from 'expo-constants';
import { Icon, type IconName } from '@foundry/icons';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deletedMessage } from '../src/announce';
import { amountText, CURRENCIES, currencyOf, parseAmount, toCsv } from '../src/domain';
import { hapticSelection } from '../src/haptics';
import { LINKS } from '../src/links';
import { clearAll, updateSettings, useStore } from '../src/store';
import { useTone, type Tone } from '../src/theme';
import { Chip, COLUMN, Section } from '../src/ui';
import { UndoBar } from '../src/UndoBar';

function Row({ t, icon, label, onPress, tone }: { t: Tone; icon: IconName; label: string; onPress: () => void; tone?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => ({ minHeight: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: pressed ? t.okTint : 'transparent' })}>
      <Icon name={icon} size={20} color={tone ?? t.accent} />
      <Text style={{ flex: 1, color: tone ?? t.ink, fontSize: 17 }}>{label}</Text>
      <Icon name="chevronRight" size={16} color={t.muted} />
    </Pressable>
  );
}

export default function SettingsScreen() {
  const t = useTone();
  const { expenses, settings } = useStore();
  const cur = currencyOf(settings.currency);
  const locked = expenses.length > 0;
  const [budget, setBudget] = useState(settings.budget ? amountText(settings.budget, cur) : '');
  const [budgetError, setBudgetError] = useState(false);
  const version = Constants.expoConfig?.version ?? '';
  const box = { backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, overflow: 'hidden' as const };
  const rule = <View style={{ height: 1, backgroundColor: t.line }} />;

  const saveBudget = () => {
    if (!budget.trim()) { updateSettings({ budget: 0 }); setBudgetError(false); return; }
    const m = parseAmount(budget, cur);
    if (m === null) { setBudgetError(true); return; }
    setBudgetError(false);
    updateSettings({ budget: m });
    setBudget(amountText(m, cur));
  };
  const share = () => { void Share.share({ message: toCsv(expenses, cur) }); };
  const confirmClear = () => {
    Alert.alert('Delete all expenses?', `${expenses.length} ${expenses.length === 1 ? 'expense is' : 'expenses are'} deleted. You can undo it for 10 seconds.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete all', style: 'destructive', onPress: () => {
        const n = expenses.length;
        clearAll();
        if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(deletedMessage(n));
      } },
    ]);
  };

  return (
    <View style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={{ ...COLUMN, padding: 16, paddingBottom: 96, gap: 24 }} keyboardShouldPersistTaps="handled">
      <Section t={t} title="Monthly budget">
        <View style={{ ...box, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ color: t.muted, fontSize: 20 }}>{cur.symbol}</Text>
          <TextInput value={budget} onChangeText={(v) => { setBudget(v); setBudgetError(false); }} onEndEditing={saveBudget} onSubmitEditing={saveBudget}
            placeholder="No budget" placeholderTextColor={t.muted} keyboardType={cur.decimals ? 'decimal-pad' : 'number-pad'} maxLength={14} returnKeyType="done" accessibilityLabel="Monthly budget"
            style={{ flex: 1, minHeight: 52, color: t.ink, fontSize: 20 }} />
        </View>
        {budgetError ? <Text accessibilityLiveRegion="polite" style={{ color: t.warn, fontSize: 14, fontWeight: '600' }}>Enter an amount like {cur.decimals ? '1500.00' : '150000'}.</Text> : null}
      </Section>
      <Section t={t} title="Currency">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {CURRENCIES.map((c) => (
            <Chip key={c.code} t={t} label={c.code} selected={c.code === settings.currency}
              onPress={() => { if (locked) { Alert.alert('Currency is locked', 'Your saved expenses use this currency. Export them, then delete all expenses to switch.'); return; } hapticSelection(); updateSettings({ currency: c.code, budget: 0 }); setBudget(''); }} />
          ))}
        </View>
        {locked ? <Text style={{ color: t.muted, fontSize: 14 }}>Locked while you have expenses, so amounts never change meaning.</Text> : null}
      </Section>
      <Section t={t} title="Your data">
        <View style={box}>
          <Row t={t} icon="exportTable" label="Export CSV" onPress={share} />
          {rule}
          <Row t={t} icon="delete" label="Delete all expenses" tone={t.warn} onPress={confirmClear} />
        </View>
      </Section>
      <Section t={t} title="About">
        <View style={box}>
          <View style={{ paddingHorizontal: 16 }}>
            <TelemetryConsentToggle p={{ ink: t.ink, muted: t.muted, accent: t.accent, border: t.line, surface: t.card }} />
          </View>
          {rule}
          <Row t={t} icon="privacy" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
          {rule}
          <Row t={t} icon="info" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
        </View>
      </Section>
      <Text style={{ color: t.muted, fontSize: 13, textAlign: 'center' }}>Spendbook {version} · No ads, no account. Expenses stay on this device. Anonymous usage statistics are on until you turn them off in Settings.</Text>
    </ScrollView>
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: 24 }}>
      <View style={{ ...COLUMN }}><UndoBar t={t} /></View>
    </View>
    </View>
  );
}
