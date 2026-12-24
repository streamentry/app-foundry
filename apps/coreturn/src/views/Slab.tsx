import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@foundry/icons';
import type { BoardSums } from '../logic/board.ts';
import { sayMoney, type Coin } from '../logic/money.ts';
import { BINS, type Bin } from '../logic/shop.ts';
import { sayCores, STEP_WORDS } from '../logic/words.ts';
import { HazardBar } from '../ui/HazardBar.tsx';
import { IconButton } from '../ui/Press.tsx';
import { usePaint, useSides, useTallText } from '../ui/style.ts';
import { Txt } from '../ui/Txt.tsx';

export const BIN_ICONS: Readonly<Record<Bin, IconName>> = {
  job: 'wrench',
  van: 'truck',
  credit: 'receipt',
};

/** The dark slab: money out, how much of it is at risk, and the three bins that hang from its lower edge. */
export function Slab({
  sums,
  coin,
  bin,
  onBin,
}: {
  sums: BoardSums;
  coin: Coin;
  bin: Bin;
  onBin: (bin: Bin) => void;
}) {
  const paint = usePaint();
  const sides = useSides();
  const { top } = useSafeAreaInsets();
  const out = sayMoney(sums.out, coin);
  const risk = sayMoney(sums.risk, coin);
  return (
    <View>
      <View
        style={[
          sides,
          { paddingTop: top + 4, paddingBottom: 16, gap: 8, backgroundColor: paint.slab },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Txt tone="slabdim" style={{ flex: 1 }} accessibilityRole="header">
            Still out on cores
          </Txt>
          <IconButton
            icon="storefront"
            label="Suppliers"
            tone="onslab"
            onPress={() => router.navigate('/suppliers')}
          />
          <IconButton
            icon="archive"
            label="Closed cores"
            tone="onslab"
            onPress={() => router.navigate('/closed')}
          />
          <IconButton
            icon="settings"
            label="Settings"
            tone="onslab"
            onPress={() => router.navigate('/settings')}
          />
        </View>
        <Txt kind="sum" tone="hazard" numberOfLines={1} adjustsFontSizeToFit>
          {out}
        </Txt>
        <HazardBar risk={sums.risk} out={sums.out} spoken={`${out} out, ${risk} of it at risk`} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon
            name={sums.riskCount > 0 ? 'warning' : 'check'}
            size={18}
            weight="semibold"
            color={sums.riskCount > 0 ? paint.hazard : paint.onslab}
          />
          <Txt tone="onslab" style={{ flex: 1 }}>
            {sums.riskCount === 0
              ? 'Nothing at risk'
              : `${risk} at risk, ${sayCores(sums.riskCount)}${sums.overCount > 0 ? `, ${sums.overCount} over` : ''}`}
          </Txt>
        </View>
      </View>
      <Bins sums={sums} coin={coin} bin={bin} onBin={onBin} />
    </View>
  );
}

function Bins({
  sums,
  coin,
  bin,
  onBin,
}: {
  sums: BoardSums;
  coin: Coin;
  bin: Bin;
  onBin: (bin: Bin) => void;
}) {
  const paint = usePaint();
  const sides = useSides();
  const tall = useTallText();
  return (
    <View
      accessibilityRole="tablist"
      style={[sides, { flexDirection: tall ? 'column' : 'row', gap: 6 }]}
    >
      {BINS.map((name) => {
        const on = name === bin;
        const { count, sum } = sums.bins[name];
        return (
          <Pressable
            key={name}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${STEP_WORDS[name]}, ${sayCores(count)}, ${sayMoney(sum, coin)}`}
            onPress={() => onBin(name)}
            style={({ pressed }) => ({
              flex: tall ? undefined : 1,
              minHeight: 92,
              padding: 10,
              gap: 1,
              borderTopWidth: 6,
              borderTopColor: on ? paint.hazard : paint.slab,
              borderBottomStartRadius: 8,
              borderBottomEndRadius: 8,
              borderWidth: 1.5,
              borderColor: on ? paint.ink : paint.line,
              backgroundColor: on ? paint.tag : paint.floor,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name={BIN_ICONS[name]} size={18} weight="semibold" color={paint.ink} />
              <Txt kind="figure">{count}</Txt>
            </View>
            <Txt kind="small" style={{ fontWeight: on ? '700' : '400' }}>
              {STEP_WORDS[name]}
            </Txt>
            <Txt kind="small" tone="dim" numberOfLines={1} adjustsFontSizeToFit>
              {sayMoney(sum, coin)}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
