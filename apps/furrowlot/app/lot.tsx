import { ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dayOf } from '../src/domain/dates.ts';
import { lotLabel, lotOf, pickNet } from '../src/domain/lots.ts';
import { formatLength, formatWeight } from '../src/domain/weight.ts';
import { go } from '../src/nav.ts';
import { useFarm } from '../src/store.ts';
import { ColumnHead, Empty, Hint, Line, MainAction, Mark, Sheet } from '../src/ui/kit.tsx';
import { sides, usePaint } from '../src/ui/theme.ts';
import { Stamp, Text } from '../src/ui/type.tsx';
import { useToday } from '../src/useToday.ts';
import { KINDS, clockWords, dayInSentence, dayWords, plural } from '../src/words.ts';

/** One lot: where it came from, what was weighed, where each part went and what is left. */
export default function LotScreen() {
  const p = usePaint();
  const inset = useSafeAreaInsets();
  const today = useToday();
  const { crop: cropId = '', day = '' } = useLocalSearchParams<{ crop?: string; day?: string }>();
  const { farm, settings } = useFarm();
  const unit = settings.weight;
  const lot = lotOf(farm, cropId, day);
  const crop = farm.crops.find((c) => c.id === cropId);

  if (!lot || !crop) {
    return (
      <Empty
        icon="tag"
        title="This lot is empty"
        hint="Its crates were deleted or moved to another lot."
      />
    );
  }
  const code = lotLabel(crop.code, lot.day, today);
  const sentShare = lot.netG > 0 ? lot.sentG / lot.netG : 0;
  const heaviest = Math.max(
    1,
    ...lot.bedIds.map((id) =>
      lot.picks.reduce((sum, x) => (x.bedId === id ? sum + pickNet(x) : sum), 0),
    ),
  );
  const picks = [...lot.picks].sort((a, b) => a.at - b.at);
  const sent = [...lot.dispatches].sort((a, b) => a.at - b.at);

  return (
    <View style={{ flex: 1, backgroundColor: p.paper }}>
      <ScrollView
        contentContainerStyle={{ ...sides(inset), paddingTop: 8, paddingBottom: 24, gap: 20 }}
      >
        <View style={{ gap: 6 }}>
          <Stamp
            size={44}
            color={p.ink}
            numberOfLines={1}
            adjustsFontSizeToFit
            accessibilityLabel={`Lot ${code.split('').join(' ')}`}
          >
            {code}
          </Stamp>
          <Text
            style={{ color: p.faded, fontSize: 17 }}
          >{`${crop.name} · harvested ${dayInSentence(lot.day, today)}`}</Text>
        </View>

        <View
          accessible
          accessibilityLabel={`${formatWeight(lot.netG, unit)} weighed, ${formatWeight(lot.sentG, unit)} sent, ${formatWeight(lot.leftG, unit)} left`}
          style={{ gap: 8 }}
        >
          <View
            style={{
              flexDirection: 'row',
              height: 18,
              borderRadius: 3,
              overflow: 'hidden',
              borderWidth: 1.5,
              borderColor: p.soil,
              backgroundColor: p.tagWash,
            }}
          >
            <View style={{ width: `${Math.round(sentShare * 100)}%`, backgroundColor: p.leaf }} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <Stamp size={24} color={p.ink}>
              {formatWeight(lot.netG, unit)}
            </Stamp>
            {lot.leftG > 0 ? (
              <Mark tone="tag" icon="clock">{`${formatWeight(lot.leftG, unit)} left`}</Mark>
            ) : (
              <Mark tone="leaf" icon="done">
                All sent
              </Mark>
            )}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <ColumnHead>{lot.bedIds.length === 1 ? 'From this bed' : 'From these beds'}</ColumnHead>
          {lot.bedIds.map((id) => {
            const bed = farm.beds.find((b) => b.id === id);
            const grams = lot.picks.reduce(
              (sum, x) => (x.bedId === id ? sum + pickNet(x) : sum),
              0,
            );
            return (
              <View
                key={id}
                accessible
                accessibilityLabel={`${bed?.name ?? 'Unknown bed'}, ${formatWeight(grams, unit)}`}
                style={{ gap: 4 }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <Text style={{ color: p.ink, fontSize: 17, fontWeight: '600', flexShrink: 1 }}>
                    {bed?.name ?? 'Unknown bed'}
                  </Text>
                  <Stamp size={16} color={p.ink}>
                    {formatWeight(grams, unit)}
                  </Stamp>
                </View>
                {/* A plain bar: this bed's share of the lot. The furrowed strip is kept for yield per length. */}
                <View
                  style={{
                    height: 10,
                    width: `${Math.max(3, Math.round((grams / heaviest) * 100))}%`,
                    backgroundColor: p.leaf,
                    borderRadius: 2,
                  }}
                />
                {bed ? (
                  <Text style={{ color: p.faded, fontSize: 13 }}>
                    {`${formatLength(bed.lengthCm, settings.length)} bed`}
                  </Text>
                ) : null}
              </View>
            );
          })}
        </View>

        <View style={{ gap: 6 }}>
          <ColumnHead>{plural(picks.length, 'crate entry', 'crate entries')}</ColumnHead>
          <Sheet>
            {picks.map((x, i) => {
              const bed = farm.beds.find((b) => b.id === x.bedId)?.name ?? 'Unknown bed';
              const net = formatWeight(pickNet(x), unit);
              return (
                <Line
                  key={x.id}
                  icon="scale"
                  title={bed}
                  note={`${clockWords(x.at)} · ${x.containerId === null ? 'loose' : plural(x.count, 'container')}`}
                  end={
                    <Stamp size={17} color={p.ink}>
                      {net}
                    </Stamp>
                  }
                  onPress={() => go({ pathname: '/weigh', params: { id: x.id } })}
                  spoken={`${bed}, ${net}, correct this crate`}
                  last={i === picks.length - 1}
                />
              );
            })}
          </Sheet>
        </View>

        <View style={{ gap: 6 }}>
          <ColumnHead>Went to</ColumnHead>
          {sent.length === 0 ? (
            <Hint icon="truck">Nowhere yet. Send says where it went.</Hint>
          ) : (
            <Sheet>
              {sent.map((d, i) => {
                const outlet = farm.outlets.find((o) => o.id === d.outletId);
                const kind = outlet ? KINDS[outlet.kind] : null;
                const grams = formatWeight(d.grams, unit);
                return (
                  <Line
                    key={d.id}
                    icon={kind?.icon ?? 'truck'}
                    title={outlet?.name ?? 'Unknown'}
                    note={`${kind?.label ?? ''} · ${dayWords(dayOf(d.at), today)}`}
                    end={
                      <Stamp size={17} color={p.ink}>
                        {grams}
                      </Stamp>
                    }
                    onPress={() =>
                      go({
                        pathname: '/send',
                        params: { crop: lot.cropId, day: lot.day, id: d.id },
                      })
                    }
                    spoken={`${outlet?.name ?? 'Unknown'}, ${grams}, correct this entry`}
                    last={i === sent.length - 1}
                  />
                );
              })}
            </Sheet>
          )}
        </View>
      </ScrollView>
      <View
        style={{
          ...sides(inset),
          paddingTop: 10,
          paddingBottom: inset.bottom + 10,
          borderTopWidth: 1,
          borderColor: p.rule,
          backgroundColor: p.paper,
        }}
      >
        <MainAction
          label="Send"
          icon="truck"
          spoken={`Send part of lot ${code}`}
          onPress={() => go({ pathname: '/send', params: { crop: lot.cropId, day: lot.day } })}
          disabled={lot.leftG <= 0}
        />
      </View>
    </View>
  );
}
