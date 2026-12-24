import { useState } from 'react';
import { View } from 'react-native';
import { act } from '../src/act.ts';
import { showMoney } from '../src/domain/money.ts';
import { moveSection, walkOrder } from '../src/domain/shop.ts';
import { go } from '../src/nav.ts';
import { useShop } from '../src/store.ts';
import { AisleHead, Field, IconButton, Label, Line, QuietAction, Screen } from '../src/ui/kit.tsx';
import { usePaint } from '../src/ui/theme.ts';
import { Glyph, Text, Word } from '../src/ui/type.tsx';

/** Products listed before the owner is asked to narrow them by typing. */
const SHOWN = 40;

/** The shop as the walk sees it: sections in walking order, and the products filed under them. */
export default function SetupScreen() {
  const p = usePaint();
  const { shop, settings } = useShop();
  const [query, setQuery] = useState('');
  const sections = walkOrder(shop);
  const live = sections.filter((s) => !s.retired);
  const retiredSections = sections.filter((s) => s.retired);
  const q = query.trim().toLocaleLowerCase();
  const products = [...shop.products]
    .filter((x) => !q || x.name.toLocaleLowerCase().includes(q))
    .sort((a, b) => Number(a.retired) - Number(b.retired) || a.name.localeCompare(b.name));
  const nameOf = (id: string): string => shop.sections.find((s) => s.id === id)?.name ?? '';

  return (
    <Screen gap={18}>
      <View style={{ gap: 8 }}>
        <AisleHead name="Sections, in walking order" count={String(live.length)} />
        {live.length === 0 ? (
          <Text style={{ color: p.faded, fontSize: 15 }}>
            A section is one stop on your round: a cooler, an aisle, the counter.
          </Text>
        ) : (
          <Label style={{ paddingVertical: 2, paddingRight: 4 }}>
            {live.map((s, i) => {
              const n = shop.products.filter((x) => x.sectionId === s.id && !x.retired).length;
              return (
                <View
                  key={s.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderBottomWidth: i === live.length - 1 ? 0 : 1,
                    borderBottomColor: p.rule,
                  }}
                >
                  <Word size={18} color={p.faded} style={{ width: 26 }}>
                    {String(i + 1)}
                  </Word>
                  <View style={{ flex: 1 }}>
                    <Line
                      icon="pin"
                      title={s.name}
                      note={n === 1 ? '1 product' : `${n} products`}
                      onPress={() =>
                        go({ pathname: '/entry', params: { kind: 'section', id: s.id } })
                      }
                      trailing={<Glyph name="edit" size={16} color={p.faded} />}
                      last
                    />
                  </View>
                  <IconButton
                    icon="chevronUp"
                    label={`Move ${s.name} earlier on the walk`}
                    onPress={() => act((shop_) => moveSection(shop_, s.id, -1))}
                    disabled={i === 0}
                  />
                  <IconButton
                    icon="chevronDown"
                    label={`Move ${s.name} later on the walk`}
                    onPress={() => act((shop_) => moveSection(shop_, s.id, 1))}
                    disabled={i === live.length - 1}
                  />
                </View>
              );
            })}
          </Label>
        )}
        <QuietAction
          label="New section"
          icon="add"
          onPress={() => go({ pathname: '/entry', params: { kind: 'section' } })}
        />
      </View>

      <View style={{ gap: 8 }}>
        <AisleHead name="Products" count={String(shop.products.filter((x) => !x.retired).length)} />
        {shop.products.length > 8 ? (
          <Field
            label="Find"
            placeholder="Type a few letters"
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
          />
        ) : null}
        {products.length > 0 ? (
          <Label style={{ paddingVertical: 2 }}>
            {products.slice(0, SHOWN).map((x, i, all) => (
              <Line
                key={x.id}
                icon={x.retired ? 'archive' : 'tag'}
                color={x.retired ? p.faded : undefined}
                title={x.name}
                note={[
                  x.retired ? 'Retired' : nameOf(x.sectionId),
                  `${x.leadDays} d`,
                  x.priceMinor === null ? '' : showMoney(x.priceMinor, settings.currency),
                ]
                  .filter(Boolean)
                  .join(' · ')}
                onPress={() => go({ pathname: '/entry', params: { kind: 'product', id: x.id } })}
                last={i === all.length - 1}
              />
            ))}
          </Label>
        ) : (
          <Text style={{ color: p.faded, fontSize: 15 }}>
            {shop.products.length === 0
              ? 'Each product has its own number of days for the first markdown.'
              : 'No product has that in its name.'}
          </Text>
        )}
        {products.length > SHOWN ? (
          <Text style={{ color: p.faded, fontSize: 14 }}>
            {`${products.length - SHOWN} more. Type to narrow.`}
          </Text>
        ) : null}
        <QuietAction
          label="New product"
          icon="add"
          disabled={live.length === 0}
          onPress={() => go({ pathname: '/entry', params: { kind: 'product' } })}
        />
        {live.length === 0 ? (
          <Text style={{ color: p.faded, fontSize: 14 }}>Add a section first.</Text>
        ) : null}
      </View>

      {retiredSections.length > 0 ? (
        <View style={{ gap: 8 }}>
          <AisleHead name="Retired sections" />
          <Label style={{ paddingVertical: 2 }}>
            {retiredSections.map((s, i) => (
              <Line
                key={s.id}
                icon="archive"
                color={p.faded}
                title={s.name}
                onPress={() => go({ pathname: '/entry', params: { kind: 'section', id: s.id } })}
                last={i === retiredSections.length - 1}
              />
            ))}
          </Label>
        </View>
      ) : null}
    </Screen>
  );
}
