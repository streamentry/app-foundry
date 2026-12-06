import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { dateKey, MASK_MON_FRI, newId, toggleWeekday, weekOrder, type Site } from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { confirmDestructive, errorText } from '../src/ui/confirm';
import { Button, Field, WeekdayToggles } from '../src/ui/controls';
import { hapticSuccess } from '../src/ui/haptics';
import { Banner, Screen } from '../src/ui/layout';
import { TimeField } from '../src/ui/pickers';

interface Form {
  readonly name: string; readonly address: string; readonly contactName: string; readonly contactPhone: string;
  readonly contactEmail: string; readonly weekdays: number; readonly windowStart: number | null; readonly windowEnd: number | null;
}

const fromSite = (s: Site | undefined): Form => ({
  name: s?.name ?? '', address: s?.address ?? '', contactName: s?.contactName ?? '', contactPhone: s?.contactPhone ?? '',
  contactEmail: s?.contactEmail ?? '', weekdays: s?.weekdays ?? MASK_MON_FRI, windowStart: s?.windowStart ?? null, windowEnd: s?.windowEnd ?? null,
});

export default function SiteForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { sites, visits, prefs, actions } = useRecords();
  const existing = id ? sites.find((s) => s.id === id) : undefined;
  const [form, setForm] = useState<Form>(() => fromSite(existing));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));

  const save = async () => {
    setError(null);
    setSaving(true);
    try {
      await actions.saveSite({ id: existing?.id ?? newId('s'), ...form, startDate: existing?.startDate ?? dateKey(Date.now()) });
      hapticSuccess();
      router.back();
    } catch (e: unknown) {
      setError(errorText(e, 'This site could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!existing) return;
    const count = visits.filter((v) => v.siteId === existing.id).length;
    const ok = await confirmDestructive(
      `Delete ${existing.name}?`,
      `This also deletes its checklist and ${count} ${count === 1 ? 'visit' : 'visits'}. This cannot be undone. Save a backup first if you may need them.`,
      'Delete site',
    );
    if (!ok) return;
    try {
      await actions.deleteSite(existing.id);
      router.dismissTo('/');
    } catch (e: unknown) {
      setError(errorText(e, 'This site could not be deleted.'));
    }
  };

  return (
    <Screen footer={<Button label={existing ? 'Save site' : 'Add site'} icon="save" onPress={() => void save()} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Site name" value={form.name} onChangeText={(name) => set({ name })} placeholder="e.g. Harbor Dental" maxLength={80} autoFocus={!existing} />
      <Field label="Address" value={form.address} onChangeText={(address) => set({ address })} placeholder="Optional" maxLength={200} />
      <Field label="Contact name" value={form.contactName} onChangeText={(contactName) => set({ contactName })} placeholder="Property manager" maxLength={80} />
      <Field label="Phone" value={form.contactPhone} onChangeText={(contactPhone) => set({ contactPhone })} keyboardType="phone-pad" maxLength={30} />
      <Field label="Email" value={form.contactEmail} onChangeText={(contactEmail) => set({ contactEmail })} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} maxLength={120} />
      <WeekdayToggles mask={form.weekdays} order={weekOrder(prefs.weekStart)} onToggle={(d) => set({ weekdays: toggleWeekday(form.weekdays, d) })} />
      <TimeField label="Window starts" value={form.windowStart} optional onChange={(windowStart) => set({ windowStart, windowEnd: windowStart === null ? null : form.windowEnd ?? (windowStart + 120) % 1440 })} />
      <TimeField label="Window ends" value={form.windowEnd} optional onChange={(windowEnd) => set({ windowEnd, windowStart: windowEnd === null ? null : form.windowStart ?? (windowEnd + 1320) % 1440 })} />
      {existing ? <Button kind="danger" label="Delete site" icon="delete" accessibilityLabel={`Delete ${existing.name} and its history`} onPress={() => void remove()} /> : null}
    </Screen>
  );
}
