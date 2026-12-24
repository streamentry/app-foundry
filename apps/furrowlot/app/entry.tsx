import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { act } from '../src/act.ts';
import {
  MAX_NAME,
  bedUsed,
  containerUsed,
  cropUsed,
  outletUsed,
  removeBed,
  removeContainer,
  removeCrop,
  removeOutlet,
  saveBed,
  saveContainer,
  saveCrop,
  saveOutlet,
  suggestCode,
} from '../src/domain/farm.ts';
import { OUTLET_KINDS, type Farm, type OutletKind } from '../src/domain/types.ts';
import {
  AMBIGUOUS,
  ambiguousNumber,
  keptLength,
  keptWeight,
  lengthText,
  weightText,
} from '../src/domain/weight.ts';
import { saved } from '../src/haptics.ts';
import { newId } from '../src/ids.ts';
import { back } from '../src/nav.ts';
import { markAdded, useFarm } from '../src/store.ts';
import { useToday } from '../src/useToday.ts';
import { ColumnHead, Field, IconButton, MainAction, TagRow } from '../src/ui/kit.tsx';
import { sides, usePaint } from '../src/ui/theme.ts';
import { Text } from '../src/ui/type.tsx';
import { KINDS } from '../src/words.ts';

type Kind = 'bed' | 'crop' | 'container' | 'outlet';
const WORDS: Readonly<Record<Kind, { one: string; placeholder: string }>> = {
  bed: { one: 'bed', placeholder: 'North 3' },
  crop: { one: 'crop', placeholder: 'Carrots' },
  container: { one: 'container', placeholder: 'Green crate' },
  outlet: { one: 'destination', placeholder: 'Saturday market' },
};
const isKind = (v: unknown): v is Kind =>
  v === 'bed' || v === 'crop' || v === 'container' || v === 'outlet';

/** One form for the four short lists: a name, and the one more thing each needs. */
export default function EntryScreen() {
  const p = usePaint();
  const inset = useSafeAreaInsets();
  const params = useLocalSearchParams<{ kind?: string; id?: string }>();
  const kind: Kind = isKind(params.kind) ? params.kind : 'bed';
  const { farm, settings } = useFarm();
  const today = useToday();
  const bed = kind === 'bed' ? farm.beds.find((x) => x.id === params.id) : undefined;
  const crop = kind === 'crop' ? farm.crops.find((x) => x.id === params.id) : undefined;
  const container =
    kind === 'container' ? farm.containers.find((x) => x.id === params.id) : undefined;
  const outlet = kind === 'outlet' ? farm.outlets.find((x) => x.id === params.id) : undefined;
  const existing = bed ?? crop ?? container ?? outlet;

  // The fields are given their first text once and then left to the keyboard: writing the text back on each key
  // drops fast typing on iOS.
  const [name, setName] = useState(existing?.name ?? '');
  const [length, setLength] = useState(bed ? lengthText(bed.lengthCm, settings.length) : '');
  const [code, setCode] = useState(crop?.code ?? '');
  const [codeTyped, setCodeTyped] = useState(Boolean(crop));
  // The field is rebuilt to show each new suggestion. Once someone types in it, it must stay the same field, or
  // the keyboard closes after one letter.
  const [codeField, setCodeField] = useState<string | null>(crop ? 'saved' : null);
  const [tare, setTare] = useState(container ? weightText(container.tareG, settings.weight) : '');
  const [outletKind, setOutletKind] = useState<OutletKind>(outlet?.kind ?? 'market');

  /** A code already written on crates does not change. */
  const codeFixed = crop !== undefined && cropUsed(farm, crop.id);
  const taken = farm.crops.filter((c) => c.id !== crop?.id).map((c) => c.code);
  const shownCode = codeTyped ? code : name.trim() === '' ? '' : suggestCode(name, taken);
  const base = {
    id: existing?.id ?? newId(),
    name,
    // Correcting a deleted item does not bring it back; Restore in Farm setup does.
    retired: existing?.retired ?? false,
    createdAt: existing?.createdAt ?? Date.now(),
  };

  const change = (f: Farm): Farm => {
    if (kind === 'bed') {
      // Untouched text keeps the stored length, so a bed opened in feet is not saved a centimetre off.
      const lengthCm = keptLength(length, settings.length, bed?.lengthCm ?? null);
      if (lengthCm === null)
        throw new RangeError(ambiguousNumber(length) ? AMBIGUOUS : 'Give the bed a length.');
      return saveBed(f, { ...base, lengthCm }, today);
    }
    if (kind === 'crop') return saveCrop(f, { ...base, code: shownCode.toUpperCase() });
    if (kind === 'container') {
      const tareG = keptWeight(tare, settings.weight, container?.tareG ?? null);
      if (tareG === null)
        throw new RangeError(
          ambiguousNumber(tare) ? AMBIGUOUS : 'Give the empty weight of the container.',
        );
      return saveContainer(f, { ...base, tareG });
    }
    return saveOutlet(f, { ...base, kind: outletKind }, today);
  };
  const save = (): void => {
    if (!act(change)) return;
    saved();
    // The screen below (Weigh or Send) selects what was just added.
    if (!existing) markAdded({ kind, id: base.id });
    back();
  };
  const used = existing
    ? { bed: bedUsed, crop: cropUsed, container: containerUsed, outlet: outletUsed }[kind](
        farm,
        existing.id,
      )
    : false;
  const remove = (): void => {
    if (!existing) return;
    const drop = {
      bed: removeBed,
      crop: removeCrop,
      container: removeContainer,
      outlet: removeOutlet,
    }[kind];
    Alert.alert(
      `Delete ${existing.name}?`,
      used
        ? 'It stays in the records it is part of. It is no longer offered for new entries.'
        : 'It is not in any record yet.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            if (act((f) => drop(f, existing.id))) back();
          },
        },
      ],
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
      style={{ flex: 1, backgroundColor: p.paper }}
    >
      <Stack.Screen
        options={{
          title: existing ? `Edit ${WORDS[kind].one}` : `New ${WORDS[kind].one}`,
          headerRight:
            existing && !existing.retired
              ? () => (
                  <IconButton
                    icon="delete"
                    label={`Delete ${WORDS[kind].one}`}
                    color={p.cull}
                    onPress={remove}
                  />
                )
              : undefined,
        }}
      />
      <ScrollView
        contentContainerStyle={{ ...sides(inset), paddingTop: 12, paddingBottom: 24, gap: 18 }}
        keyboardShouldPersistTaps="handled"
      >
        <Field
          label="Name"
          defaultValue={name}
          onChangeText={setName}
          placeholder={WORDS[kind].placeholder}
          maxLength={MAX_NAME}
          autoFocus={!existing}
          autoCapitalize="sentences"
          returnKeyType="done"
        />
        {kind === 'bed' ? (
          <Field
            label="Length"
            unit={settings.length}
            defaultValue={length}
            onChangeText={setLength}
            placeholder={settings.length === 'm' ? '30' : '100'}
            keyboardType="decimal-pad"
          />
        ) : null}
        {bed && used ? (
          <Text style={{ color: p.faded, fontSize: 14 }}>
            A new length counts for this season. Earlier seasons keep theirs.
          </Text>
        ) : null}
        {existing?.retired ? (
          <Text style={{ color: p.faded, fontSize: 14 }}>
            Deleted. It stays in old records; restore it in Farm setup.
          </Text>
        ) : null}
        {kind === 'crop' ? (
          <View style={{ gap: 6 }}>
            <Field
              key={codeField ?? `suggested-${shownCode}`}
              label="Code on the crate"
              defaultValue={shownCode}
              onChangeText={(t) => {
                if (codeField === null) setCodeField(`suggested-${shownCode}`);
                setCodeTyped(true);
                setCode(t.toUpperCase());
              }}
              placeholder="CAR"
              maxLength={3}
              autoCapitalize="characters"
              autoCorrect={false}
              editable={!codeFixed}
            />
            <Text style={{ color: p.faded, fontSize: 14 }}>
              {codeFixed
                ? 'Crates already carry this code, so it stays.'
                : 'Three letters or digits. Lots read like CAR-0715.'}
            </Text>
          </View>
        ) : null}
        {kind === 'container' ? (
          <Field
            label="Weight when empty"
            unit={settings.weight}
            defaultValue={tare}
            onChangeText={setTare}
            placeholder={settings.weight === 'kg' ? '1.8' : '4'}
            keyboardType="decimal-pad"
          />
        ) : null}
        {kind === 'outlet' ? (
          <View style={{ gap: 6 }}>
            <ColumnHead>Kind</ColumnHead>
            <TagRow
              name="Kind of destination"
              value={outletKind}
              onChange={setOutletKind}
              choices={OUTLET_KINDS.map((k) => ({
                value: k,
                label: KINDS[k].label,
                icon: KINDS[k].icon,
              }))}
            />
            {outlet && used ? (
              <Text style={{ color: p.faded, fontSize: 14 }}>
                A new kind counts for this season. Earlier seasons keep theirs.
              </Text>
            ) : null}
          </View>
        ) : null}
        <MainAction label="Save" icon="check" spoken={`Save ${WORDS[kind].one}`} onPress={save} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
