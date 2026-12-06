import { Pressable, StyleSheet, Text, View } from 'react-native';
import { newId, ROOM_STARTERS, SURFACE_LABELS, UNIT_LABELS, type OpeningFields, type RoomFields, type Surface, type UnitSystem } from '../domain/index.ts';
import type { IconName } from '@foundry/icons';
import { IconButton, SectionLabel } from './components';
import { hapticSelection } from './haptics';
import { Field, Stepper, ToggleRow } from './inputs';
import { fonts, MIN_TARGET, space, useBidTheme } from './theme';

type Patch = (patch: Partial<RoomFields>) => void;

const SURFACE_ICONS: Readonly<Record<Surface, IconName>> = { walls: 'home', ceiling: 'crafts', trim: 'list', doors: 'door', windows: 'photo' };

/** Starter names as chips. They only fill the name field, which stays editable. */
export function StarterChips({ name, onPick }: { name: string; onPick: (n: string) => void }) {
  const { p } = useBidTheme();
  return (
    <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Room name starters">
      {ROOM_STARTERS.map((s) => {
        const on = s === name;
        return (
          <Pressable key={s} accessibilityRole="radio" accessibilityLabel={s} accessibilityState={{ checked: on }}
            onPress={() => { if (!on) hapticSelection(); onPick(s); }}
            style={[styles.chip, { borderColor: on ? p.accent : p.rule, backgroundColor: on ? p.accent : p.panel }]}>
            <Text style={[styles.chipText, { color: on ? p.onAccent : p.ink }]}>{s}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** One toggle per surface, each with a coats stepper; trim, doors and windows add their own measure. */
export function SurfaceFields({ f, set, unit, laborMode }: { f: RoomFields; set: Patch; unit: UnitSystem; laborMode: boolean }) {
  const { p } = useBidTheme();
  const u = UNIT_LABELS[unit];
  const surface = (s: Surface, on: boolean, coats: number) => set({ surfaces: { ...f.surfaces, [s]: { on, coats } } });
  const extras: Readonly<Record<Surface, React.ReactNode>> = {
    walls: null,
    ceiling: null,
    trim: (
      <>
        <ToggleRow label="Use room perimeter" icon="swap" value={f.usePerimeter} onChange={(usePerimeter) => set({ usePerimeter })} />
        {f.usePerimeter ? null : (
          <Field label={`Trim length, ${u.length}`} value={f.trimLength} onChangeText={(trimLength) => set({ trimLength })} keyboardType="decimal-pad" maxLength={9} />
        )}
      </>
    ),
    doors: <Field label="Number of doors" value={f.doors} onChangeText={(doors) => set({ doors })} keyboardType="number-pad" maxLength={3} />,
    windows: <Field label="Number of windows" value={f.windows} onChangeText={(windows) => set({ windows })} keyboardType="number-pad" maxLength={3} />,
  };
  return (
    <>
      <SectionLabel>Surfaces</SectionLabel>
      {(Object.keys(SURFACE_LABELS) as Surface[]).map((s) => {
        const cur = f.surfaces[s];
        return (
          <ToggleRow key={s} label={SURFACE_LABELS[s]} icon={SURFACE_ICONS[s]} value={cur.on} onChange={(on) => surface(s, on, cur.coats)}>
            <View style={styles.coats}>
              <Text style={[styles.coatsLabel, { color: p.ink }]}>Coats</Text>
              <Stepper label={`${SURFACE_LABELS[s]} coats`} value={cur.coats} min={1} max={4} onChange={(coats) => surface(s, true, coats)} />
            </View>
            {laborMode ? null : extras[s]}
          </ToggleRow>
        );
      })}
    </>
  );
}

/** Openings (doors, windows) deducted from the wall area: a label, a count and the area of one. */
export function OpeningFieldsList({ f, set, unit }: { f: RoomFields; set: Patch; unit: UnitSystem }) {
  const { p } = useBidTheme();
  const u = UNIT_LABELS[unit];
  const update = (key: string, patch: Partial<OpeningFields>) => set({ openings: f.openings.map((o) => (o.key === key ? { ...o, ...patch } : o)) });
  return (
    <>
      <SectionLabel right={<IconButton icon="add" label="Add opening" onPress={() => set({ openings: [...f.openings, { key: newId('op'), label: '', count: '1', area: '' }] })} />}>
        Openings
      </SectionLabel>
      {f.openings.map((o, i) => (
        <View key={o.key} style={[styles.opening, { backgroundColor: p.panel, borderColor: p.rule }]}>
          <View style={styles.openingHead}>
            <View style={styles.flex}>
              <Field label={`Opening ${i + 1}`} value={o.label} onChangeText={(label) => update(o.key, { label })} placeholder="Door, window" maxLength={80} />
            </View>
            <IconButton icon="delete" tone="danger" label={`Remove opening ${i + 1}`} onPress={() => set({ openings: f.openings.filter((x) => x.key !== o.key) })} />
          </View>
          <View style={styles.pair}>
            <View style={styles.flex}><Field label="Count" value={o.count} onChangeText={(count) => update(o.key, { count })} keyboardType="number-pad" maxLength={3} /></View>
            <View style={styles.flex}><Field label={`Area each, ${u.area}`} value={o.area} onChangeText={(area) => update(o.key, { area })} keyboardType="decimal-pad" maxLength={9} /></View>
          </View>
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.l },
  chip: { minHeight: MIN_TARGET, justifyContent: 'center', paddingHorizontal: space.m, borderWidth: 1, borderRadius: 999 },
  chipText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600' },
  coats: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.m },
  coatsLabel: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600' },
  opening: { borderWidth: 1, borderRadius: 14, padding: space.m, marginBottom: space.s },
  openingHead: { flexDirection: 'row', alignItems: 'flex-end', gap: space.s },
  pair: { flexDirection: 'row', gap: space.m },
});
