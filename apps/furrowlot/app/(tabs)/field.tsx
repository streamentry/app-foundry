import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { seasonOf } from '../../src/domain/dates.ts';
import { seasonsOf } from '../../src/domain/season.ts';
import { fieldStrips } from '../../src/domain/yield.ts';
import { formatLength, formatPerLength, formatWeight } from '../../src/domain/weight.ts';
import { go } from '../../src/nav.ts';
import { useFarm } from '../../src/store.ts';
import { BedStrip } from '../../src/ui/BedStrip.tsx';
import { Empty, IconButton, QuietAction, TagRow } from '../../src/ui/kit.tsx';
import { sides, usePaint } from '../../src/ui/theme.ts';
import { Glyph, Stamp, Text, Title } from '../../src/ui/type.tsx';
import { useToday } from '../../src/useToday.ts';

/** The field from above: every bed a strip, as long as it is on the ground, as green as it has yielded. */
export default function FieldScreen() {
  const p = usePaint();
  const inset = useSafeAreaInsets();
  const today = useToday();
  const { farm, settings } = useFarm();
  const current = seasonOf(today);
  const seasons = seasonsOf(farm, current);
  const [chosen, setChosen] = useState<number>(current);
  const season = seasons.includes(chosen) ? chosen : current;
  const strips = fieldStrips(farm, season);
  const { weight, length } = settings;

  return (
    <ScrollView
      style={{ backgroundColor: p.paper }}
      contentContainerStyle={{
        paddingTop: inset.top + 8,
        paddingBottom: 28,
        ...sides(inset),
        gap: 16,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Title color={p.ink}>Field</Title>
          <Text
            style={{ color: p.faded, fontSize: 15 }}
          >{`Green is ${weight} per ${length}, against your best bed.`}</Text>
        </View>
        <IconButton
          icon="add"
          label="Add bed"
          onPress={() => go({ pathname: '/entry', params: { kind: 'bed' } })}
        />
      </View>
      {seasons.length > 1 ? (
        <TagRow
          name="Season"
          value={season}
          onChange={setChosen}
          choices={seasons.map((s) => ({ value: s, label: String(s) }))}
        />
      ) : null}
      {strips.length === 0 ? (
        <Empty
          icon="area"
          title="No beds drawn yet"
          hint="Add a bed with its length. It appears here to scale."
        >
          <QuietAction
            label="Add bed"
            icon="add"
            onPress={() => go({ pathname: '/entry', params: { kind: 'bed' } })}
          />
        </Empty>
      ) : (
        <View style={{ gap: 4 }}>
          {strips.map((s) => {
            const bed = farm.beds.find((b) => b.id === s.bedId);
            if (!bed) return null;
            const per = formatPerLength(s.grams, bed.lengthCm, weight, length);
            const top = s.byCrop[0]
              ? farm.crops.find((c) => c.id === s.byCrop[0]?.cropId)?.name
              : undefined;
            return (
              <Pressable
                key={s.bedId}
                onPress={() =>
                  go({ pathname: '/bed', params: { id: s.bedId, season: String(season) } })
                }
                accessibilityRole="button"
                accessibilityLabel={`${bed.name}, ${formatLength(bed.lengthCm, length)}, ${s.grams > 0 ? `${formatWeight(s.grams, weight)} this season, ${per}` : 'nothing picked this season'}`}
                style={({ pressed }) => ({
                  gap: 5,
                  paddingVertical: 10,
                  borderBottomWidth: 1,
                  borderColor: p.rule,
                  backgroundColor: pressed ? p.press : 'transparent',
                })}
              >
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                  <Text
                    numberOfLines={1}
                    style={{ flexShrink: 1, color: p.ink, fontSize: 18, fontWeight: '700' }}
                  >
                    {bed.name}
                  </Text>
                  <Text style={{ color: p.faded, fontSize: 14 }}>
                    {formatLength(bed.lengthCm, length)}
                  </Text>
                  <View style={{ flex: 1 }} />
                  {s.grams > 0 ? (
                    <Stamp size={16} color={p.ink}>
                      {per}
                    </Stamp>
                  ) : (
                    <Text style={{ color: p.faded, fontSize: 14 }}>not picked</Text>
                  )}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <BedStrip length={s.length} fill={s.fill} />
                  </View>
                  <Glyph name="chevronRight" size={14} color={p.faded} />
                </View>
                {s.grams > 0 ? (
                  <Text
                    numberOfLines={1}
                    style={{ color: p.faded, fontSize: 14 }}
                  >{`${formatWeight(s.grams, weight)}${top ? ` · mostly ${top}` : ''}`}</Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}
