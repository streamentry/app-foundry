import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { saveChangeOrder } from '../src/data/repository';
import {
  approveChangeOrder, formatCoNumber, METHOD_LABELS, METHODS, rejectChangeOrder, signedTotal, voidChangeOrder,
  type ApprovalMethod, type ChangeOrder,
} from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, DateField, Field, Screen } from '../src/ui/components';
import { money } from '../src/ui/format';
import { hapticSuccess } from '../src/ui/haptics';

type Mode = 'approve' | 'reject' | 'void';

const COPY: Record<Mode, { button: string; confirm: string; destructive: boolean }> = {
  approve: { button: 'Record approval', confirm: 'Record approval', destructive: false },
  reject: { button: 'Record rejection', confirm: 'Record rejection', destructive: false },
  void: { button: 'Void change order', confirm: 'Void', destructive: true },
};

const ask = (title: string, message: string, confirm: string, destructive: boolean) => new Promise<boolean>((resolve) => Alert.alert(
  title, message,
  [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: confirm, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) }],
  { cancelable: true, onDismiss: () => resolve(false) },
));

interface Form { readonly name: string; readonly date: string; readonly method: ApprovalMethod; readonly note: string }

function DecisionFields({ mode, form, set }: { mode: Mode; form: Form; set: (patch: Partial<Form>) => void }) {
  return (
    <>
      {mode === 'approve' ? (
        <>
          <Banner text="Approval record, not an electronic signature. This notes who agreed, when and how, as you tell it." />
          <Field label="Approver name" value={form.name} onChangeText={(name) => set({ name })} placeholder="Who approved it" maxLength={80} autoFocus />
          <DateField label="Approved on" value={form.date} onChange={(date) => set({ date })} />
          <Choice label="Method" options={METHODS} value={form.method} onChange={(method) => set({ method })} labels={METHOD_LABELS} />
          <Field label="Note" value={form.note} onChangeText={(note) => set({ note })} placeholder="Optional, e.g. agreed on site, texted OK" multiline maxLength={500} />
        </>
      ) : null}
      {mode === 'reject' ? (
        <>
          <DateField label="Rejected on" value={form.date} onChange={(date) => set({ date })} />
          <Field label="Note" value={form.note} onChangeText={(note) => set({ note })} placeholder="Optional, e.g. client will price it elsewhere" multiline maxLength={500} />
        </>
      ) : null}
      {mode === 'void' ? (
        <>
          <DateField label="Voided on" value={form.date} onChange={(date) => set({ date })} />
          <Field label="Reason for voiding (required)" value={form.note} onChangeText={(note) => set({ note })} placeholder="Why this slip no longer stands" multiline maxLength={500} autoFocus />
        </>
      ) : null}
    </>
  );
}

function build(mode: Mode, co: ChangeOrder, f: Form): ChangeOrder {
  if (mode === 'approve') return approveChangeOrder(co, { approverName: f.name, approvedOn: f.date, method: f.method, note: f.note });
  if (mode === 'reject') return rejectChangeOrder(co, f.date, f.note);
  return voidChangeOrder(co, f.date, f.note);
}

function confirmMessage(mode: Mode, co: ChangeOrder, revised: number, currency: string): string {
  const label = formatCoNumber(co.number);
  const delta = signedTotal(co);
  if (mode === 'approve') return `${label} becomes APPROVED and the revised contract sum goes from ${money(revised, currency)} to ${money(revised + delta, currency)}. Approved slips cannot be edited.`;
  if (mode === 'reject') return `${label} becomes REJECTED. It stays on the ledger and does not change the contract sum.`;
  const was = co.status === 'approved' ? ` and the revised contract sum goes from ${money(revised, currency)} to ${money(revised - delta, currency)}` : '';
  return `${label} becomes VOID${was}. The number stays on the ledger and can never be reused. This cannot be undone.`;
}

export default function Decision() {
  const { id, mode: modeParam } = useLocalSearchParams<{ id: string; mode: Mode }>();
  const mode: Mode = modeParam === 'reject' || modeParam === 'void' ? modeParam : 'approve';
  const { changeOrders, projects, summaries, today, refresh } = useRecords();
  const co = changeOrders.find((c) => c.id === id);
  const project = projects.find((p) => p.id === co?.projectId);
  const [form, setForm] = useState<Form>({ name: '', date: today, method: 'inPerson', note: '' });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!co || !project) return <Screen><Body>This change order no longer exists.</Body></Screen>;
  const c = project.currency;
  const revised = summaries.find((s) => s.project.id === project.id)?.revisedMinor ?? project.originalMinor;
  const label = formatCoNumber(co.number);

  const submit = async () => {
    setError(null);
    try {
      const next = build(mode, co, form);
      if (!(await ask(`${COPY[mode].confirm} for ${label}?`, confirmMessage(mode, co, revised, c), COPY[mode].confirm, COPY[mode].destructive))) return;
      setSaving(true);
      await saveChangeOrder(next);
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button kind={COPY[mode].destructive ? 'danger' : 'primary'} label={COPY[mode].button} onPress={submit} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{`${label}, ${co.title}`}</Body>
      <DecisionFields mode={mode} form={form} set={(patch) => setForm((f) => ({ ...f, ...patch }))} />
    </Screen>
  );
}
