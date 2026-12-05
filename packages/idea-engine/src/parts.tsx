import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { DateField, Field, IconButton, Tap, TimeField } from '@foundry/mobile-kit';
import {
  calculate, daysBetween, increment, leadingDate, recordLabel, summarize, todayKey, toggleDone,
  type Entry, type FieldSpec, type IdeaSpec,
} from './domain.ts';
import { categoryIcon } from './icons';
import type { Palette, VisualIdentity } from './theme';

export function readableError(error: unknown): string {
  return error instanceof Error ? error.message : 'Could not complete this action.';
}
export function headingFont(visual: VisualIdentity): string | undefined {
  return visual.serif ? 'Georgia' : undefined;
}
export function radius(visual: VisualIdentity): number {
  return visual.shape === 'sharp' ? 6 : visual.shape === 'round' ? 26 : 15;
}

export const labelStyle = { fontSize: 11, fontWeight: '800' as const, letterSpacing: 1.35 };
export const bodyText = { fontSize: 16, lineHeight: 24 };

/** The prototype's domain symbol on a tinted tile. */
export function CategoryMark({ spec, p, visual, size = 56 }: { spec: IdeaSpec; p: Palette; visual: VisualIdentity; size?: number }) {
  return <View style={{
    width: size, height: size, borderRadius: visual.shape === 'round' ? size / 2 : visual.shape === 'sharp' ? 8 : 16,
    backgroundColor: p.tint, alignItems: 'center', justifyContent: 'center',
  }}>
    <Icon name={categoryIcon(spec)} size={Math.round(size * 0.5)} weight="medium" color={p.onTint} />
  </View>;
}

/** A small rounded label with a leading symbol. */
export function Chip({ icon, text, color, background }: { icon: IconName; text: string; color: string; background: string }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start',
    backgroundColor: background, borderRadius: 100, paddingHorizontal: 10, paddingVertical: 5 }}>
    <Icon name={icon} size={14} weight="semibold" color={color} />
    <Text style={{ color, fontSize: 12, fontWeight: '800', letterSpacing: 0.3 }}>{text}</Text>
  </View>;
}

export function Hero({ spec, p, visual, entries }: { spec: IdeaSpec; p: Palette; visual: VisualIdentity; entries: readonly Entry[] }) {
  const summary = summarize(spec, entries, todayKey());
  const isLedger = spec.layout === 'ledger';
  const isTiles = spec.layout === 'tiles';
  const isPaper = spec.layout === 'paper';
  const background = isLedger ? p.ink : p.tint;
  const ink = isLedger ? p.canvas : p.onTint;
  const mainSize = summary.main.length > 12 ? 37 : summary.main.length > 7 ? 45 : 61;
  return <View style={{
    padding: isTiles ? 28 : 24, gap: 12, minHeight: isTiles ? 232 : 196,
    borderRadius: radius(visual), backgroundColor: background,
    borderWidth: isPaper ? 1.5 : 0, borderColor: p.accent, borderStyle: isPaper ? 'dashed' : 'solid',
    justifyContent: 'flex-end', overflow: 'hidden',
  }}>
    {spec.layout === 'timeline' ? <View style={{ position: 'absolute', left: 24, top: 0, bottom: 0, width: 2, backgroundColor: ink, opacity: 0.12 }} /> : null}
    <View pointerEvents="none" style={{ position: 'absolute', right: -18, top: -14, opacity: isLedger ? 0.16 : 0.13,
      transform: [{ rotate: isTiles ? '-12deg' : '0deg' }] }}>
      <Icon name={categoryIcon(spec)} size={isTiles ? 168 : 138} weight="light" color={ink} />
    </View>
    <Text adjustsFontSizeToFit minimumFontScale={0.55} numberOfLines={2}
      style={{ fontSize: mainSize, lineHeight: mainSize * 1.09, fontFamily: headingFont(visual),
        fontWeight: '800', color: ink, letterSpacing: -1.2, fontVariant: ['tabular-nums'] }}>
      {summary.main}
    </Text>
    <Text style={{ fontSize: 16, fontWeight: '700', color: ink }}>{summary.label}</Text>
    <Text style={{ ...bodyText, fontSize: 15, color: ink, opacity: 0.86 }}>{summary.secondary}</Text>
  </View>;
}

export function SpecField({ field, value, onChange, p }: { field: FieldSpec; value: string; onChange: (value: string) => void; p: Palette }) {
  if (field.type === 'date') return <DateField p={p} label={field.label} day={value || todayKey()} onChange={onChange} />;
  if (field.type === 'time') return <TimeField p={p} label={field.label} time={value || '09:00'} onChange={onChange} />;
  if (field.type === 'choice') {
    return <View style={{ gap: 8 }} accessibilityRole="radiogroup" accessibilityLabel={field.label}>
      <Text style={{ fontWeight: '700', fontSize: 15, color: p.ink }}>{field.label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {field.options?.map((option) => {
          const selected = value === option;
          return <Pressable key={option} accessibilityRole="radio" accessibilityState={{ selected }}
            onPress={() => onChange(option)}
            style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: 14,
              borderRadius: 100, borderWidth: 1, borderColor: selected ? p.accent : p.border,
              backgroundColor: selected ? p.accent : p.surface, opacity: pressed ? 0.8 : 1 })}>
            {selected ? <Icon name="save" size={15} weight="bold" color={p.onAccent} /> : null}
            <Text style={{ fontSize: 15, fontWeight: '700', color: selected ? p.onAccent : p.ink }}>{option}</Text>
          </Pressable>;
        })}
      </View>
    </View>;
  }
  return <Field p={p} label={field.label + (field.required ? '' : ' (optional)')} value={value}
    onChange={onChange} keyboardType={field.type === 'number' ? 'decimal-pad' : 'default'}
    maxLength={field.type === 'notes' ? 500 : field.type === 'text' ? 160 : 50}
    multiline={field.type === 'notes'} icon={field.type === 'notes' ? 'note' : undefined}
    placeholder={field.type === 'number' ? '0' : field.type === 'notes' ? 'Details…' : field.label} />;
}

export function isToggleable(spec: IdeaSpec): boolean {
  return spec.flow === 'checklist' || spec.flow === 'handoff' || spec.flow === 'flashcard';
}

/** The round check button that leads a checklist, handoff or flashcard row. */
export function DoneToggle({ spec, entry, p, busy, onUpdate, onError }: {
  spec: IdeaSpec; entry: Entry; p: Palette; busy: boolean;
  onUpdate: (edit: (current: Entry) => Entry) => Promise<void>; onError: (message: string) => void;
}) {
  const verb = spec.flow === 'flashcard' ? 'practiced' : 'done';
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: entry.done, disabled: busy }}
    accessibilityLabel={'Mark ' + recordLabel(spec, entry) + ' ' + verb} disabled={busy}
    onPress={() => { onUpdate((current) => toggleDone(current)).catch((error: unknown) => onError(readableError(error))); }}
    style={({ pressed }) => ({ width: 48, height: 48, marginLeft: -8, marginTop: -8, alignItems: 'center', justifyContent: 'center',
      opacity: pressed ? 0.6 : 1, transform: [{ scale: pressed ? 0.9 : 1 }] })}>
    <Icon name={entry.done ? 'done' : 'todo'} size={30} weight="medium" color={entry.done ? p.accent : p.muted} />
  </Pressable>;
}

export function RowActions({ spec, entry, p, busy, onEdit, onDelete, onUpdate, onError, expanded, setExpanded }: {
  spec: IdeaSpec; entry: Entry; p: Palette; busy: boolean;
  onEdit: (entry: Entry) => void; onDelete: (entry: Entry) => void;
  onUpdate: (edit: (current: Entry) => Entry) => Promise<void>; onError: (message: string) => void;
  expanded: boolean; setExpanded: () => void;
}) {
  const hasCount = spec.flow === 'counter';
  const inventory = spec.flow === 'inventory' && Object.hasOwn(entry.values, 'quantity');
  const title = recordLabel(spec, entry);
  async function updateCounter(delta: number) {
    try {
      if (hasCount) await onUpdate((current) => increment(current, delta));
      else await onUpdate((current) => {
        const n = Number(current.values.quantity ?? '0') + delta;
        if (!Number.isFinite(n) || n < 0) throw new RangeError('Quantity cannot be negative');
        return { ...current, values: { ...current.values, quantity: String(n) } };
      });
    } catch (error) { onError(readableError(error)); }
  }
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    {hasCount || inventory ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
      <IconButton p={p} icon="decrement" label={'Decrease ' + title + ' by one'} disabled={busy} onPress={() => { void updateCounter(-1); }} />
      <Text accessibilityLiveRegion="polite" style={{ minWidth: 44, textAlign: 'center', color: p.ink, fontSize: 26,
        fontWeight: '800', fontVariant: ['tabular-nums'] }}>
        {hasCount ? entry.count : entry.values.quantity}
      </Text>
      <IconButton p={p} kind="primary" icon="increment" label={'Increase ' + title + ' by one'} disabled={busy} onPress={() => { void updateCounter(1); }} />
    </View> : <View style={{ flex: 1 }} />}
    {spec.flow === 'flashcard' ? <IconButton p={p} kind="plain" icon={expanded ? 'conceal' : 'reveal'}
      label={(expanded ? 'Hide answer for ' : 'Reveal answer for ') + title} onPress={setExpanded} /> : null}
    <IconButton p={p} kind="plain" icon="edit" label={'Edit ' + title} disabled={busy} onPress={() => onEdit(entry)} />
    <IconButton p={p} kind="plain" icon="delete" label={'Remove ' + title} disabled={busy} onPress={() => onDelete(entry)} />
  </View>;
}

export function ReadOnlyRecord({ entry, spec, p, visual, expanded }: { entry: Entry; spec: IdeaSpec; p: Palette; visual: VisualIdentity; expanded: boolean }) {
  let metric = null;
  try { metric = calculate(spec, entry); } catch { /* Saved values may be from an older version. */ }
  const date = leadingDate(spec, entry);
  const title = recordLabel(spec, entry);
  const away = date ? daysBetween(todayKey(), date) : 0;
  const details = spec.fields.slice(1).filter((f) => Boolean(entry.values[f.key]) && (!date || f.key !== leadingDateKey(spec)));
  return <View style={{ flex: 1, gap: 10 }}>
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ fontSize: spec.layout === 'paper' ? 21 : 18, lineHeight: 25, fontWeight: '800', color: entry.done ? p.muted : p.ink,
          fontFamily: headingFont(visual) }}>{title}</Text>
        {date ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Icon name="calendar" size={14} color={p.muted} />
          <Text style={{ color: p.muted, fontSize: 13 }}>
            {date}{spec.flow === 'timeline' ? ' · ' + (away >= 0 ? 'in ' + away + 'd' : Math.abs(away) + 'd ago') : ''}
          </Text>
        </View> : null}
      </View>
      {metric ? <View style={{ maxWidth: '45%', alignItems: 'flex-end', gap: 2 }}>
        <Text style={{ color: p.accent, fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'] }} numberOfLines={2} adjustsFontSizeToFit>{metric.display}</Text>
        <Text style={{ color: p.muted, fontSize: 11, textAlign: 'right' }}>{metric.label}</Text>
      </View> : null}
    </View>
    {spec.flow === 'flashcard' && !expanded ? <Text style={{ color: p.muted, fontSize: 14, fontStyle: 'italic' }}>Recall it, then reveal.</Text> :
      details.length > 0 ? <View style={{ gap: 6 }}>
        {details.map((f) => <View key={f.key} style={{ flexDirection: 'row', gap: 10, alignItems: 'baseline' }}>
          <Text style={{ width: 104, fontSize: 13, color: p.muted }} numberOfLines={2}>{f.label}</Text>
          <Text style={{ flex: 1, fontSize: 14, lineHeight: 20, color: p.ink }}>{entry.values[f.key]}</Text>
        </View>)}
      </View> : null}
    {entry.done ? <Chip icon="done" text={spec.flow === 'flashcard' ? 'Practiced' : 'Done'} color={p.onTint} background={p.tint} /> : null}
  </View>;
}

function leadingDateKey(spec: IdeaSpec): string | undefined {
  return spec.fields.find((f) => f.type === 'date')?.key;
}

export function FocusTimer({ p, onStopped }: { p: Palette; onStopped: (minutes: string) => void }) {
  const [started, setStarted] = useState<number | null>(null);
  const [clock, setClock] = useState(Date.now());
  useEffect(() => {
    if (started === null) return;
    const tick = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [started]);
  const elapsed = started === null ? 0 : Math.max(0, Math.floor((clock - started) / 1000));
  const min = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const sec = String(elapsed % 60).padStart(2, '0');
  return <View style={{ padding: 18, borderRadius: 18, backgroundColor: p.tint, gap: 10 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Icon name="timer" size={18} weight="semibold" color={p.onTint} />
      <Text style={{ color: p.onTint, ...labelStyle }}>FOCUS TIMER</Text>
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <Text accessibilityLabel={min + ' minutes ' + sec + ' seconds'}
        style={{ color: p.onTint, fontSize: 46, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{min}:{sec}</Text>
      {started === null
        ? <IconButton p={p} kind="primary" size={60} icon="play" label="Start timer" onPress={() => { setClock(Date.now()); setStarted(Date.now()); }} />
        : <IconButton p={p} kind="primary" size={60} icon="stop" label="Stop timer and fill minutes" onPress={() => {
          const minutes = Math.max(0.01, Math.round((Date.now() - started) / 600) / 100);
          onStopped(String(minutes)); setStarted(null);
        }} />}
    </View>
    <Text style={{ color: p.onTint, fontSize: 13, lineHeight: 19 }}>Stop fills the minutes field. Resets if the app closes.</Text>
  </View>;
}

export function EmptyState({ spec, p, visual, onAdd }: { spec: IdeaSpec; p: Palette; visual: VisualIdentity; onAdd: () => void }) {
  return <View style={{ borderRadius: radius(visual), borderWidth: 1, borderStyle: 'dashed', borderColor: p.border,
    paddingVertical: 32, paddingHorizontal: 24, gap: 12, alignItems: 'center' }}>
    <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: p.tint, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="empty" size={32} weight="medium" color={p.onTint} />
    </View>
    <Text style={{ fontSize: 19, fontWeight: '800', color: p.ink, textAlign: 'center' }}>Nothing here yet</Text>
    <Text style={{ ...bodyText, fontSize: 15, color: p.muted, textAlign: 'center' }}>Add one real entry to try it out.</Text>
    <Tap p={p} icon="add" label={spec.cta} onPress={onAdd} />
  </View>;
}
