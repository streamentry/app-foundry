import { useState } from 'react';
import { Switch, View, Text, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { createChangeOrder, saveChangeOrder } from '../src/data/repository';
import {
  editDraft, formatCoNumber, formatQuantity, formatRatePercent, newId, parseChangeOrderFields, previewLineTotal, previewTotals,
  REASON_LABELS, REASONS, deviceDecimalSeparator, formatMinorForEdit, type ChangeOrder, type ChangeOrderFields, type LineFields, type Project,
} from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, Field, Screen, SectionLabel } from '../src/ui/components';
import { money } from '../src/ui/format';
import { hapticSelection, hapticSuccess } from '../src/ui/haptics';
import { LineEditor } from '../src/ui/LineEditor';
import { fonts, MIN_TARGET, space, useSlipTheme } from '../src/ui/theme';

const SEP = deviceDecimalSeparator();

const blankLine = (): LineFields => ({ key: newId('ln'), description: '', qty: '1', unit: '', price: '' });

function fieldsFrom(co: ChangeOrder | undefined, defaultTaxBps: number): ChangeOrderFields {
  if (!co) {
    return { title: '', description: '', reason: 'clientRequest', isCredit: false, timeDays: '0', taxPercent: defaultTaxBps ? formatRatePercent(defaultTaxBps, SEP) : '', lines: [blankLine()] };
  }
  return {
    title: co.title, description: co.description, reason: co.reason, isCredit: co.isCredit, timeDays: String(co.timeImpactDays),
    taxPercent: co.taxBps ? formatRatePercent(co.taxBps, SEP) : '',
    lines: co.lines.map((l) => ({ key: l.id, description: l.description, qty: formatQuantity(l.qtyHundredths, SEP), unit: l.unit, price: formatMinorForEdit(l.unitPriceMinor, SEP) })),
  };
}

function Totals({ fields, project, revisedMinor }: { fields: ChangeOrderFields; project: Project; revisedMinor: number }) {
  const { p } = useSlipTheme();
  const t = previewTotals(fields, SEP);
  const c = project.currency;
  return (
    <View style={[styles.totals, { borderColor: p.ink, backgroundColor: p.panel }]} accessible accessibilityLabel={t ? `Change order total ${money(t.signed, c)}` : 'Total appears once every line is complete'}>
      <Text style={[styles.totalsText, { color: p.ink }]}>
        {t ? `${fields.isCredit ? 'Credit' : 'Total'} ${money(t.signed, c)}` : 'Total appears once every line is complete'}
      </Text>
      {t ? <Text style={[styles.totalsSub, { color: p.muted }]}>{`Subtotal ${money(t.subtotal, c)} + tax ${money(t.tax, c)}. Revised contract sum if approved: ${money(revisedMinor + t.signed, c)}.`}</Text> : null}
    </View>
  );
}

function TermsSection({ fields, set }: { fields: ChangeOrderFields; set: (patch: Partial<ChangeOrderFields>) => void }) {
  const { p } = useSlipTheme();
  return (
    <>
      <SectionLabel>Terms</SectionLabel>
      <View style={styles.switchRow}>
        <Text style={[styles.switchLabel, { color: p.ink }]}>Credit (reduces the contract sum)</Text>
        <Switch
          accessibilityLabel="Credit, reduces the contract sum"
          value={fields.isCredit}
          onValueChange={(isCredit) => { hapticSelection(); set({ isCredit }); }}
          trackColor={{ true: p.accent, false: p.rule }}
        />
      </View>
      <Field label="Time impact (days)" value={fields.timeDays} onChangeText={(timeDays) => set({ timeDays })} keyboardType="number-pad" maxLength={4} help="Whole days added to the schedule. Use 0 for none." />
      <Field label="Tax rate (%)" value={fields.taxPercent} onChangeText={(taxPercent) => set({ taxPercent })} keyboardType="decimal-pad" maxLength={6} help="Optional. Applied once to the subtotal and rounded half up to the cent." />
    </>
  );
}

function LinesSection({ fields, set, currency }: { fields: ChangeOrderFields; set: (patch: Partial<ChangeOrderFields>) => void; currency: string }) {
  return (
    <>
      {fields.lines.map((l, i) => {
        const total = previewLineTotal(l, SEP);
        return (
          <LineEditor
            key={l.key}
            index={i}
            line={l}
            total={total === null ? null : money(total, currency)}
            onChange={(next) => set({ lines: fields.lines.map((x, j) => (j === i ? next : x)) })}
            onRemove={() => set({ lines: fields.lines.filter((_, j) => j !== i) })}
          />
        );
      })}
      <Button kind="quiet" label="Add a line" onPress={() => set({ lines: [...fields.lines, blankLine()] })} />
    </>
  );
}

async function persist(existing: ChangeOrder | undefined, projectId: string, fields: ChangeOrderFields, today: string): Promise<void> {
  const input = parseChangeOrderFields(fields, SEP);
  if (existing) await saveChangeOrder(editDraft(existing, input));
  else await createChangeOrder(projectId, { id: newId('co'), ...input }, today);
}

export default function ChangeOrderForm() {
  const { id, projectId } = useLocalSearchParams<{ id?: string; projectId?: string }>();
  const { projects, changeOrders, summaries, settings, today, refresh } = useRecords();
  const { p } = useSlipTheme();
  const existing = id ? changeOrders.find((c) => c.id === id) : undefined;
  const project = projects.find((x) => x.id === (existing?.projectId ?? projectId));
  const [fields, setFields] = useState<ChangeOrderFields>(() => fieldsFrom(existing, settings.defaultTaxBps));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<ChangeOrderFields>) => setFields((f) => ({ ...f, ...patch }));

  if (!project) return <Screen><Body>This project no longer exists.</Body></Screen>;
  if (existing && existing.status !== 'draft') {
    return <Screen><Body>Only a draft can be edited. Write a new change order to correct this one.</Body></Screen>;
  }

  const save = async () => {
    setError(null);
    try {
      setSaving(true);
      await persist(existing, project.id, fields, today);
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This change order could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const number = existing ? existing.number : project.nextNumber;
  return (
    <Screen footer={<Button label={existing ? 'Save draft' : `Save as ${formatCoNumber(number)}`} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Text accessibilityRole="header" style={[styles.number, { color: p.ink }]}>{formatCoNumber(number)}</Text>
      <Body muted>{`${project.name}. The number is ${existing ? 'fixed' : 'assigned when you save'} and is never reused, even if you delete the draft.`}</Body>
      <Field label="Title" value={fields.title} onChangeText={(title) => set({ title })} placeholder="e.g. Add two outlets in pantry" maxLength={100} autoFocus={!existing} />
      <Field label="Description of the change" value={fields.description} onChangeText={(description) => set({ description })} placeholder="What changed and why" multiline maxLength={1000} />
      <Choice label="Reason" options={REASONS} value={fields.reason} onChange={(reason) => set({ reason })} labels={REASON_LABELS} />

      <SectionLabel>Line items</SectionLabel>
      <LinesSection fields={fields} set={set} currency={project.currency} />
      <TermsSection fields={fields} set={set} />
      <Totals fields={fields} project={project} revisedMinor={summaries.find((x) => x.project.id === project.id)?.revisedMinor ?? project.originalMinor} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  number: { fontFamily: fonts.mono, fontSize: 30, fontWeight: '800', marginBottom: space.s },
  switchRow: { minHeight: MIN_TARGET + 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m, marginBottom: space.l },
  switchLabel: { flex: 1, fontFamily: fonts.body, fontSize: 16, fontWeight: '600' },
  totals: { borderWidth: 2, borderRadius: 2, padding: space.m },
  totalsText: { fontFamily: fonts.mono, fontSize: 20, fontWeight: '800' },
  totalsSub: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, marginTop: space.xs },
});
