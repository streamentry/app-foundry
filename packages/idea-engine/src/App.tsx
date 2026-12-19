import { useState } from 'react';
import { Alert, Text, TextInput, View, useColorScheme } from 'react-native';
import { Icon } from '@foundry/icons';
import { ErrorLine, Field, IconButton, Screen, Tap, uniqueId, useLocalRecords } from '@foundry/mobile-kit';
import { TelemetryConsentToggle, TelemetryProvider, useTelemetryConsent } from '@foundry/telemetry';
import {
  calculate, cleanValues, ensureUnique, findSpec, makeEntry, recordLabel, sortedEntries,
  toBackup, toCSV, todayKey, validateBackup,
  type Entry, type IdeaSpec,
} from './domain.ts';
import { shareText } from './export';
import { flowIcon, recordsHeading } from './icons';
import {
  bodyText, CategoryMark, Chip, DoneToggle, EmptyState, FocusTimer, headingFont, Hero, isToggleable, labelStyle,
  radius, readableError, ReadOnlyRecord, RowActions, SpecField,
} from './parts';
import { visualIdentity, type Palette } from './theme';

function makeDefaults(spec: IdeaSpec): Record<string, string> {
  const today = todayKey();
  const result: Record<string, string> = {};
  for (const field of spec.fields) {
    result[field.key] = field.type === 'date' ? today :
      field.type === 'time' ? '09:00' :
      field.type === 'choice' ? field.options?.[0] ?? '' :
      spec.rule === 'cash' && field.type === 'number' ? '0' : '';
  }
  return result;
}

const privacyMessage = (spec: IdeaSpec, telemetryConfigured: boolean): string => {
  if (/medic|health|vaccin|emergency|smoke|pretrip/.test(spec.slug)) return 'Recordkeeping only. Not medical, regulatory, inspection or emergency certification. Check important details with a qualified professional.';
  if (spec.category === 'Family & caregiving' || spec.category === 'Pets & animals') return 'Not a medical, veterinary, child-safety or caregiver monitoring service.';
  if (spec.category === 'Personal admin & money' || spec.category === 'Small-business admin') return 'Figures are your own estimates, not payroll, accounting, tax or legal advice.';
  // Anonymous usage statistics (default on, off switch in "Your data") exist only in builds that carry
  // telemetry configuration. See docs/TELEMETRY.md.
  return telemetryConfigured ? 'No cloud backup, account or location tracking.' : 'No cloud backup, account, location tracking or analytics.';
};

const calculatorNote = (spec: IdeaSpec): string =>
  spec.rule === 'rounding' ? 'Illustrative only: labor laws and payroll policies vary.' :
  spec.rule === 'cutlist' ? 'Kerf, grain and safety margins are not included.' :
  spec.rule === 'cash' ? 'Denominations are numbers, not a linked register.' :
  'Calculated from your entries only.';

export function IdeaApp({ slug }: { slug: string }) {
  const spec = findSpec(slug);
  if (!spec) return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
    <Text accessibilityRole="alert">Unknown prototype: {slug}</Text>
  </View>;
  return <TelemetryProvider><LoadedIdeaApp key={spec.slug} spec={spec} /></TelemetryProvider>;
}

function SectionHeading({ p, icon, title, count }: { p: Palette; icon: Parameters<typeof Icon>[0]['name']; title: string; count?: number }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
    <Icon name={icon} size={20} weight="semibold" color={p.accent} />
    <Text accessibilityRole="header" style={{ color: p.ink, fontSize: 20, fontWeight: '800', flex: 1 }}>{title}</Text>
    {count !== undefined ? <Text accessibilityLabel={count + ' saved'} style={{ color: p.muted, fontSize: 15, fontWeight: '700',
      fontVariant: ['tabular-nums'] }}>{count}</Text> : null}
  </View>;
}

function LoadedIdeaApp({ spec }: { spec: IdeaSpec }) {
  const visual = visualIdentity(spec);
  const dark = useColorScheme() === 'dark';
  const p = dark ? visual.dark : visual.light;
  const store = useLocalRecords<Entry>('idea.' + spec.slug);
  const telemetry = useTelemetryConsent();
  const [values, setValues] = useState<Record<string, string>>(() => makeDefaults(spec));
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [revealed, setRevealed] = useState<string | null>(null);
  const [showBackup, setShowBackup] = useState(false);
  const [backupText, setBackupText] = useState('');
  const [showForm, setShowForm] = useState(false);
  const all = sortedEntries(spec, store.records);
  const query = search.trim().toLocaleLowerCase();
  const filtered = all.filter((entry) => !query || Object.values(entry.values).some((value) => value.toLocaleLowerCase().includes(query)));
  const cardRadius = radius(visual);
  const locked = busy || store.loading;

  function closeForm() { setEditing(null); setValues(makeDefaults(spec)); setShowForm(false); setError(null); }
  async function save(): Promise<void> {
    if (locked) return;
    setBusy(true); setError(null);
    try {
      const id = editing ?? uniqueId().replace(/[^a-zA-Z0-9_-]/g, '');
      const prior = editing ? store.records.find((r) => r.id === editing) : undefined;
      const made = makeEntry(spec, id, values, prior?.createdAt);
      ensureUnique(spec, made, store.records);
      if (editing) {
        if (!prior) throw new Error('Record no longer exists');
        await store.update(id, () => ({ ...made, done: prior.done, count: prior.count }));
      } else await store.add(made);
      setEditing(null); setValues(makeDefaults(spec)); setShowForm(false);
    } catch (failure) { setError(readableError(failure)); } finally { setBusy(false); }
  }
  function edit(entry: Entry) {
    setValues({ ...makeDefaults(spec), ...entry.values }); setEditing(entry.id); setError(null); setShowForm(true);
  }
  function remove(entry: Entry) {
    Alert.alert('Remove record?', recordLabel(spec, entry) + ' will be deleted from this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => { void store.remove(entry.id).catch((failure: unknown) => setError(readableError(failure))); } },
    ]);
  }
  async function share(ext: 'csv' | 'json') {
    setBusy(true); setError(null);
    try { await shareText(spec.slug, ext, ext === 'csv' ? toCSV(spec, store.records) : toBackup(spec, store.records)); }
    catch (failure) { setError(readableError(failure)); } finally { setBusy(false); }
  }
  function restore() {
    let records: Entry[];
    try { records = validateBackup(spec, JSON.parse(backupText)); } catch (failure) { setError('Backup not restored: ' + readableError(failure)); return; }
    Alert.alert('Replace all local records?', 'This replaces ' + store.records.length + ' records with ' + records.length +
      ' records from a ' + spec.name + ' backup. Export your current JSON backup first.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Replace all', style: 'destructive', onPress: () => {
        void store.change(() => records).then(() => { setBackupText(''); setShowBackup(false); setError(null); })
          .catch((failure: unknown) => setError(readableError(failure)));
      } },
    ]);
  }
  function clear() {
    if (store.records.length === 0) return;
    Alert.alert('Delete all saved records?', 'This cannot be undone. Export a backup first.', [
      { text: 'Keep data', style: 'cancel' },
      { text: 'Delete everything', style: 'destructive', onPress: () => { void store.change(() => []).catch((failure: unknown) => setError(readableError(failure))); } },
    ]);
  }

  let preview = null;
  try {
    if (spec.flow === 'calculator' || spec.flow === 'progress') {
      preview = calculate(spec, { id: 'draft', createdAt: new Date(0).toISOString(), values: cleanValues(spec, values), count: 0, done: false });
    }
  } catch { /* A partially filled form is not a valid calculation. */ }

  return <Screen p={p} inset={visual.density === 'dense' ? 20 : 24} maxWidth={710}>
    <View style={{ gap: 14, paddingTop: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <CategoryMark spec={spec} p={p} visual={visual} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ ...labelStyle, color: p.accent }} numberOfLines={1}>{spec.category.toUpperCase()}</Text>
          <Text style={{ color: p.muted, fontSize: 13 }}>Prototype {spec.id}</Text>
        </View>
        <Chip icon="offline" text="Offline" color={p.muted} background={p.surface} />
      </View>
      <Text accessibilityRole="header" style={{ fontFamily: headingFont(visual), fontWeight: '800',
        fontSize: visual.density === 'dense' ? 33 : 37, lineHeight: visual.density === 'dense' ? 39 : 44, letterSpacing: -0.9, color: p.ink }}>
        {spec.name}
      </Text>
      <Text style={{ ...bodyText, color: p.muted }}>{spec.job}.</Text>
    </View>

    <Hero spec={spec} p={p} visual={visual} entries={store.records} />

    {spec.flow === 'session' ? <FocusTimer p={p} onStopped={(minutes) => { setValues((old) => ({ ...old, minutes })); setShowForm(true); }} /> : null}

    {error || store.error ? <ErrorLine error={error ?? store.error} p={p} /> : null}
    {store.loading ? <Text accessibilityRole="alert" style={{ color: p.muted, ...bodyText }}>Loading…</Text> : null}

    {showForm ? <View style={{ backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, borderRadius: cardRadius, padding: 20, gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text accessibilityRole="header" style={{ color: p.ink, fontSize: 19, fontWeight: '800', flex: 1 }}>{editing ? 'Edit' : spec.cta}</Text>
        <IconButton p={p} kind="plain" icon="close" label={editing ? 'Cancel editing' : 'Close form'} onPress={closeForm} />
      </View>
      {spec.fields.map((field) => <SpecField key={field.key} field={field} p={p}
        value={values[field.key] ?? ''} onChange={(value) => setValues({ ...values, [field.key]: value })} />)}
      {preview ? <View style={{ backgroundColor: p.tint, borderRadius: 14, padding: 16, gap: 4 }}>
        <Text style={{ ...labelStyle, color: p.onTint }}>{preview.label.toUpperCase()}</Text>
        <Text style={{ fontSize: 32, fontWeight: '800', fontVariant: ['tabular-nums'], color: p.onTint }}>{preview.display}</Text>
        <Text style={{ fontSize: 12, color: p.onTint }}>Preview · save to keep</Text>
      </View> : null}
      <Tap p={p} icon="save" label={busy ? 'Saving…' : editing ? 'Save changes' : 'Save'} disabled={locked} onPress={() => { void save(); }} />
    </View> : store.records.length > 0 ? <Tap p={p} icon="add" label={spec.cta} disabled={store.loading} onPress={() => setShowForm(true)} /> : null}

    {spec.flow === 'calculator' ? <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
      <Icon name="info" size={16} color={p.muted} style={{ marginTop: 2 }} />
      <Text style={{ flex: 1, fontSize: 13, color: p.muted, lineHeight: 20 }}>{calculatorNote(spec)}</Text>
    </View> : null}

    <View style={{ gap: 12 }}>
      <SectionHeading p={p} icon={flowIcon(spec.flow)} title={recordsHeading(spec.flow)} count={store.records.length > 0 ? filtered.length : undefined} />
      {store.records.length > 1 ? <Field p={p} icon="search" hideLabel label="Search records" value={search} onChange={setSearch}
        placeholder="Search" maxLength={120} /> : null}
      {store.records.length === 0 && !store.loading && !showForm ? <EmptyState spec={spec} p={p} visual={visual} onAdd={() => setShowForm(true)} /> : null}
      {store.records.length > 0 && filtered.length === 0 ? <Text style={{ ...bodyText, color: p.muted }}>No matches.</Text> : null}
      {filtered.map((entry, index) => <View key={entry.id} style={{
        borderRadius: spec.layout === 'ledger' ? 6 : cardRadius, borderColor: p.border, borderWidth: 1, backgroundColor: p.surface,
        paddingTop: spec.layout === 'ledger' ? 14 : 18, paddingHorizontal: spec.layout === 'ledger' ? 16 : 18, paddingBottom: 6, gap: 6, overflow: 'hidden',
      }}>
        {spec.layout === 'ledger' ? <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <Text style={{ color: p.accent, ...labelStyle }}>No. {String(filtered.length - index).padStart(3, '0')}</Text>
          <Text style={{ color: p.muted, fontSize: 12 }}>{entry.createdAt.slice(0, 10)}</Text>
        </View> : null}
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}>
          {isToggleable(spec) ? <DoneToggle spec={spec} entry={entry} p={p} busy={locked}
            onUpdate={(transform) => store.update(entry.id, transform)} onError={setError} /> : null}
          <ReadOnlyRecord entry={entry} spec={spec} p={p} visual={visual} expanded={revealed === entry.id} />
        </View>
        <RowActions spec={spec} entry={entry} p={p} busy={locked}
          onEdit={edit} onDelete={remove} onUpdate={(transform) => store.update(entry.id, transform)} onError={setError}
          expanded={revealed === entry.id} setExpanded={() => setRevealed((old) => old === entry.id ? null : entry.id)} />
      </View>)}
    </View>

    <View style={{ borderTopWidth: 1, borderColor: p.border, paddingTop: 20, gap: 14 }}>
      <SectionHeading p={p} icon="privacy" title="Your data" />
      <Text style={{ fontSize: 14, lineHeight: 21, color: p.muted }}>{telemetry.available
        ? 'Entries stay on this device. No account. Anonymous usage statistics are on until you turn them off.'
        : 'Saved on this device only. No account, server or tracking.'}</Text>
      <TelemetryConsentToggle p={p} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <View style={{ flexGrow: 1, flexBasis: 96 }}>
          <Tap p={p} kind="quiet" icon="exportTable" label="CSV" accessibilityLabel="Export records as CSV" disabled={locked} onPress={() => { void share('csv'); }} />
        </View>
        <View style={{ flexGrow: 1, flexBasis: 96 }}>
          <Tap p={p} kind="quiet" icon="backup" label="Backup" accessibilityLabel="Share a restorable JSON backup" disabled={locked} onPress={() => { void share('json'); }} />
        </View>
        <View style={{ flexGrow: 1, flexBasis: 96 }}>
          <Tap p={p} kind="quiet" icon={showBackup ? 'close' : 'restore'} label={showBackup ? 'Close' : 'Restore'}
            accessibilityLabel={showBackup ? 'Close restore' : 'Restore from a pasted JSON backup'} onPress={() => setShowBackup((v) => !v)} />
        </View>
      </View>
      {showBackup ? <View style={{ backgroundColor: p.surface, borderColor: p.border, borderWidth: 1, borderRadius: 14, padding: 16, gap: 12 }}>
        <TextInput multiline value={backupText} onChangeText={setBackupText} accessibilityLabel="Backup JSON text"
          placeholder="Paste a .json backup from this app" placeholderTextColor={p.muted}
          maxLength={1500000} textAlignVertical="top"
          style={{ backgroundColor: p.canvas, color: p.ink, borderWidth: 1, borderColor: p.border, borderRadius: 11, fontSize: 14, padding: 13, minHeight: 120 }} />
        <Tap p={p} icon="restore" label="Restore" accessibilityLabel="Validate and restore backup" disabled={locked || !backupText.trim()} onPress={restore} />
        <Text style={{ color: p.muted, fontSize: 12, lineHeight: 18 }}>Replaces all entries after you confirm.</Text>
      </View> : null}
      <Tap p={p} kind="danger" icon="delete" label="Delete all" accessibilityLabel="Delete all local records"
        disabled={locked || store.records.length === 0} onPress={clear} />
    </View>
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 13, lineHeight: 19, color: p.muted }}>{privacyMessage(spec, telemetry.available)}</Text>
      <Text style={{ fontSize: 12, lineHeight: 18, color: p.muted }}>Research prototype. Not a published app.</Text>
    </View>
  </Screen>;
}
