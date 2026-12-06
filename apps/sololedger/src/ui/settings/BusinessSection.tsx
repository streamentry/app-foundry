import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { saveSettings } from '../../data/repository';
import { parseSettingsForm, type Settings } from '../../domain/index.ts';
import { Body, Button, Row, SectionLabel } from '../components';
import { Field } from '../fields';
import { CurrencyPick, MonthPick } from '../FirstRun';
import { hapticSuccess } from '../haptics';
import { Icon } from '@foundry/icons';
import { useLedgerTheme } from '../theme';

type Run = (task: () => Promise<string | null>) => Promise<void>;

/** Business name, currency and the quarter start month. Currency locks with the first entry, the start month with the first closed quarter. */
export function BusinessSection({ settings, currencyLocked, monthLocked, run, busy, refresh }: {
  settings: Settings; currencyLocked: boolean; monthLocked: boolean; run: Run; busy: boolean; refresh: () => Promise<void>;
}) {
  const [form, setForm] = useState({ businessName: settings.businessName, currency: settings.currency, fiscalStartMonth: settings.fiscalStartMonth });
  // Re-seed after Restore or Delete all so Save never writes stale values over the new settings.
  useEffect(() => {
    setForm({ businessName: settings.businessName, currency: settings.currency, fiscalStartMonth: settings.fiscalStartMonth });
  }, [settings.businessName, settings.currency, settings.fiscalStartMonth]);
  const save = () => void run(async () => {
    await saveSettings(parseSettingsForm({ ...settings, ...form }, settings.setupDone));
    hapticSuccess();
    await refresh();
    return 'Saved.';
  });
  return (
    <>
      <SectionLabel icon="business">Your ledger</SectionLabel>
      <Field label="Business name" icon="business" value={form.businessName} onChangeText={(businessName) => setForm((f) => ({ ...f, businessName }))} maxLength={80} autoCapitalize="words" />
      {currencyLocked
        ? <Body muted>{`Currency ${settings.currency}. Locked once you have entries, so totals never mix currencies.`}</Body>
        : <CurrencyPick value={form.currency} onChange={(currency) => setForm((f) => ({ ...f, currency }))} />}
      <MonthPick value={form.fiscalStartMonth} locked={monthLocked} onChange={(fiscalStartMonth) => setForm((f) => ({ ...f, fiscalStartMonth }))} />
      <Button icon="save" label="Save" accessibilityLabel="Save ledger details" onPress={save} disabled={busy} />
    </>
  );
}

/** Links to the lists the owner keeps. */
export function ListsSection({ rateCount, categoryCount }: { rateCount: number; categoryCount: number }) {
  const { p } = useLedgerTheme();
  const chevron = <Icon name="chevronRight" size={18} color={p.muted} />;
  return (
    <>
      <SectionLabel icon="tag">Your lists</SectionLabel>
      <Row icon="tag" title="Tax rates" subtitle={`${rateCount} saved. You set these.`} trailing={chevron} onPress={() => router.push('/rates')} />
      <Row icon="list" title="Categories" subtitle={`${categoryCount} saved`} trailing={chevron} onPress={() => router.push('/categories')} />
    </>
  );
}
