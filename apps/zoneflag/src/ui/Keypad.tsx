import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { Icon } from '@foundry/icons';
import type { Station } from '../yard/types.ts';
import { Cloth, Hurt } from './Flag.tsx';
import { EDGE, useLook } from './look.ts';

export type Key = {
  readonly station: Station;
  readonly heads: number;
  readonly hurt: number;
};
const KEY = 58;
const GAP = 8;

const sayKey = ({ station, heads, hurt }: Key): string =>
  [
    `Station ${station.no}`,
    station.name,
    heads === 0 ? 'no flags' : heads === 1 ? '1 flag' : `${heads} flags`,
    station.walkedOn === null ? 'never walked' : '',
    hurt === 0 ? '' : hurt === 1 ? '1 open problem' : `${hurt} open problems`,
  ]
    .filter((w) => w !== '')
    .join(', ');

/** The controller, as a row of keys. A pressed key leaves only that station standing on the picture. */
export function Keypad({
  keys,
  pressed,
  onPress,
  onAdd,
}: {
  keys: readonly Key[];
  pressed: string | null;
  onPress: (station: string) => void;
  /** Left out when every number is taken. */
  onAdd?: () => void;
}) {
  const look = useLook();
  const strip = useRef<ScrollViewInstance>(null);
  const place = keys.findIndex((k) => k.station.id === pressed);
  useEffect(() => {
    if (place >= 0) strip.current?.scrollTo({ x: Math.max(0, (place - 2) * (KEY + GAP)) });
  }, [place]);
  const key = (on: boolean, dashed: boolean) => ({
    width: KEY,
    height: KEY,
    borderRadius: 12,
    borderWidth: on ? 3 : 1.5,
    borderStyle: dashed ? ('dashed' as const) : ('solid' as const),
    borderColor: on ? look.press : look.rim,
    backgroundColor: look.ground,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  });
  return (
    <ScrollView
      ref={strip}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: GAP, paddingHorizontal: EDGE, paddingVertical: 4 }}
    >
      {keys.map((k) => {
        const on = k.station.id === pressed;
        return (
          <Pressable
            key={k.station.id}
            onPress={() => onPress(k.station.id)}
            accessibilityRole="togglebutton"
            accessibilityLabel={sayKey(k)}
            accessibilityState={{ selected: on }}
            style={({ pressed: down }) => [
              key(on, k.station.walkedOn === null),
              down ? { opacity: 0.6 } : null,
            ]}
          >
            <Cloth no={k.station.no} size={38} />
            {k.hurt > 0 ? (
              <View style={{ position: 'absolute', top: 2, end: 2 }}>
                <Hurt />
              </View>
            ) : null}
          </Pressable>
        );
      })}
      {onAdd === undefined ? null : (
        <Pressable
          onPress={onAdd}
          accessibilityRole="button"
          accessibilityLabel="Add station"
          style={({ pressed: down }) => [key(false, false), down ? { opacity: 0.6 } : null]}
        >
          <Icon name="add" size={24} color={look.press} weight="semibold" />
        </Pressable>
      )}
    </ScrollView>
  );
}
