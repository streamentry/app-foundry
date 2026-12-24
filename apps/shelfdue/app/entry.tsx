import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { act } from '../src/act.ts';
import { priceText, readPrice } from '../src/domain/money.ts';
import {
  MAX_LEAD,
  MAX_NAME,
  deleteProduct,
  deleteSection,
  nextOrder,
  saveProduct,
  saveSection,
  walkOrder,
} from '../src/domain/shop.ts';
import { finalDays } from '../src/domain/walk.ts';
import { saved } from '../src/haptics.ts';
import { newId } from '../src/ids.ts';
import { back, go, once } from '../src/nav.ts';
import { markAdded, useShop } from '../src/store.ts';
import {
  Choices,
  Field,
  GroupHead,
  Label,
  MainAction,
  QuietAction,
  Screen,
  Stepper,
  SwitchLine,
} from '../src/ui/kit.tsx';
import { usePaint } from '../src/ui/theme.ts';
import { Text } from '../src/ui/type.tsx';

/** Common shelf lives: fresh bread, milk, yoghurt, cheese, snacks, tins. */
const LEADS: readonly number[] = [1, 3, 7, 14, 30, 60, 90];

/** One form for the two things a shop is set up from: a section of shelving and a product filed under it. */
export default function EntryScreen() {
  const p = usePaint();
  const navigation = useNavigation();
  const { shop, settings, added } = useShop();
  const {
    kind = 'product',
    id,
    name: asked = '',
    pick,
  } = useLocalSearchParams<{ kind?: string; id?: string; name?: string; pick?: string }>();
  const isSection = kind === 'section';
  const section = isSection ? shop.sections.find((s) => s.id === id) : undefined;
  const product = isSection ? undefined : shop.products.find((x) => x.id === id);
  const existing = section ?? product;
  const liveSections = walkOrder(shop).filter((s) => !s.retired || s.id === product?.sectionId);
  const { decimals, symbol } = settings.currency;

  const [name, setName] = useState(existing?.name ?? asked.slice(0, MAX_NAME));
  const [retired, setRetired] = useState(existing?.retired ?? false);
  const [sectionId, setSectionId] = useState<string | null>(
    product?.sectionId ?? (liveSections.length === 1 ? liveSections[0]!.id : null),
  );
  const [lead, setLead] = useState(product?.leadDays ?? 7);
  const [price, setPrice] = useState(priceText(product?.priceMinor ?? null, decimals));

  useEffect(() => {
    navigation.setOptions({
      title: `${existing ? 'Edit' : 'New'} ${isSection ? 'section' : 'product'}`,
    });
  }, [navigation, existing, isSection]);
  // A section made a moment ago from this form is the one the product goes under.
  useEffect(() => {
    if (isSection || added?.kind !== 'section') return;
    setSectionId(added.id);
    markAdded(null);
  }, [added, isSection]);

  const priceMinor = readPrice(price, decimals);
  const inUse = isSection
    ? shop.products.some((x) => x.sectionId === id)
    : shop.batches.some((b) => b.productId === id);

  const save = (): void =>
    once(() => {
      const newOne = existing?.id ?? newId();
      const done = isSection
        ? act((s) =>
            saveSection(s, {
              id: newOne,
              name,
              order: section?.order ?? nextOrder(s),
              retired,
              createdAt: section?.createdAt ?? Date.now(),
            }),
          )
        : act((s) =>
            saveProduct(s, {
              id: newOne,
              name,
              sectionId: sectionId ?? '',
              leadDays: lead,
              priceMinor: priceMinor ?? null,
              retired,
              createdAt: product?.createdAt ?? Date.now(),
            }),
          );
      if (!done) return;
      saved();
      // Only the form that asked for a new one selects it; one made from Shop setup is not picked anywhere.
      if (!existing && pick === '1')
        markAdded({ kind: isSection ? 'section' : 'product', id: newOne });
      back();
    });

  const remove = (): void =>
    Alert.alert(`Delete ${existing?.name ?? ''}?`, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          once(() => {
            const done = act((s) =>
              isSection ? deleteSection(s, id ?? '') : deleteProduct(s, id ?? ''),
            );
            if (done) back();
          }),
      },
    ]);

  return (
    <Screen gap={18}>
      <Field
        label="Name"
        placeholder={isSection ? 'Dairy cooler' : 'Whole milk 1 L'}
        value={name}
        onChangeText={setName}
        maxLength={MAX_NAME}
        autoFocus={!existing}
        autoCapitalize="sentences"
        returnKeyType="done"
      />

      {isSection ? null : (
        <>
          <View style={{ gap: 8 }}>
            <GroupHead>Section</GroupHead>
            {liveSections.length > 0 ? (
              <Choices
                name="Section"
                choices={liveSections.map((s) => ({ value: s.id, label: s.name }))}
                value={sectionId}
                onChange={setSectionId}
              />
            ) : null}
            <QuietAction
              label="New section"
              icon="add"
              onPress={() => go({ pathname: '/entry', params: { kind: 'section', pick: '1' } })}
            />
          </View>

          <View style={{ gap: 8 }}>
            <GroupHead>First markdown, days before the date</GroupHead>
            <Choices
              name="Days before the date"
              choices={LEADS.map((d) => ({ value: d, label: String(d), spoken: `${d} days` }))}
              value={LEADS.includes(lead) ? lead : null}
              onChange={setLead}
            />
            <Stepper
              label="Days before the date"
              value={lead}
              onChange={setLead}
              min={1}
              max={MAX_LEAD}
            />
            <Text style={{ color: p.faded, fontSize: 14 }}>
              {finalDays(lead) >= lead
                ? 'One markdown step, on the last day or the day before.'
                : `Final markdown from ${finalDays(lead)} ${finalDays(lead) === 1 ? 'day' : 'days'} before. Pulled the day after the date.`}
            </Text>
          </View>

          <Field
            label={symbol ? `Unit price (${symbol})` : 'Unit price'}
            placeholder="None"
            value={price}
            onChangeText={setPrice}
            keyboardType={decimals === 2 ? 'decimal-pad' : 'number-pad'}
            hint={
              priceMinor === undefined
                ? decimals === 2
                  ? 'Type an amount such as 1.20, or leave it empty.'
                  : 'Type a whole amount such as 120, or leave it empty.'
                : 'Optional. Used to value what is pulled. New batches take it.'
            }
          />
        </>
      )}

      {existing ? (
        <Label style={{ paddingVertical: 2 }}>
          <SwitchLine
            icon="archive"
            title="Retired"
            note={isSection ? 'Hidden when filing a product' : 'Hidden when adding a batch'}
            value={retired}
            onChange={setRetired}
            last
          />
        </Label>
      ) : null}

      <MainAction
        label="Save"
        icon="save"
        onPress={save}
        disabled={
          name.trim() === '' || (!isSection && (sectionId === null || priceMinor === undefined))
        }
      />
      {existing && !inUse ? (
        <QuietAction label="Delete" icon="delete" color={p.pull} onPress={remove} />
      ) : null}
    </Screen>
  );
}
