import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { padDigit } from '../domain/door.ts';
import { count } from '../domain/words.ts';
import { tick } from '../haptics.ts';
import { IconButton, StampButton } from './controls.tsx';
import { Mark, Say } from './Say.tsx';
import { CORNER, MARGIN, usePalette, useStillness } from './theme.ts';

const ROWS: readonly (readonly (number | 'erase' | 'clear')[])[] = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
  ['clear', 0, 'erase'],
];

/** Typing a count: digits only, 0 to 9,999, so there is nothing to get wrong. */
export function NumberPad({
  title,
  start,
  onSet,
  onClose,
}: {
  title: string;
  start: number;
  onSet: (value: number) => void;
  onClose: () => void;
}) {
  const p = usePalette();
  const still = useStillness();
  const { bottom } = useSafeAreaInsets();
  const [entry, setEntry] = useState({ value: start, fresh: true });

  const press = (key: number | 'erase' | 'clear'): void => {
    tick();
    setEntry((e) => {
      if (key === 'clear') return { value: 0, fresh: true };
      if (key === 'erase') return { value: Math.trunc(e.value / 10), fresh: false };
      return { value: padDigit(e.value, key, e.fresh), fresh: false };
    });
  };

  return (
    <Modal
      transparent
      visible
      animationType={still ? 'none' : 'slide'}
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          onPress={onClose}
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            start: 0,
            end: 0,
            backgroundColor: 'rgba(0,0,0,0.45)',
          }}
        />
        <View
          accessibilityViewIsModal
          style={{
            alignSelf: 'center',
            width: '100%',
            maxWidth: 480,
            maxHeight: '92%',
            backgroundColor: p.paper,
          }}
        >
          <ScrollView
            contentContainerStyle={{ padding: MARGIN, paddingBottom: bottom + MARGIN, gap: 10 }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Say kind="name" accessibilityRole="header" style={{ flex: 1 }}>
                {title}
              </Say>
              <IconButton icon="close" label="Close without changing" onPress={onClose} />
            </View>
            <View
              accessible
              accessibilityLiveRegion="polite"
              accessibilityLabel={`${title}: ${entry.value}`}
            >
              <Say kind="stencil" style={{ fontSize: 48, textAlign: 'center' }}>
                {count(entry.value)}
              </Say>
            </View>
            {/* A number pad reads the same way in every language. */}
            <View style={{ gap: 8, direction: 'ltr' }}>
              {ROWS.map((row) => (
                <View key={row.join()} style={{ flexDirection: 'row', gap: 8 }}>
                  {row.map((key) => (
                    <Pressable
                      key={key}
                      accessibilityRole="button"
                      accessibilityLabel={
                        key === 'erase'
                          ? 'Delete last digit'
                          : key === 'clear'
                            ? 'Set to zero'
                            : String(key)
                      }
                      onPress={() => press(key)}
                      style={({ pressed }) => ({
                        flex: 1,
                        minHeight: 60,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: CORNER,
                        borderWidth: 1,
                        borderColor: p.faint,
                        backgroundColor: pressed ? p.rule : p.stub,
                      })}
                    >
                      {typeof key === 'number' ? (
                        <Say kind="stencil" style={{ fontSize: 26 }}>
                          {key}
                        </Say>
                      ) : (
                        <Mark name={key === 'erase' ? 'erase' : 'clearEntry'} size={24} />
                      )}
                    </Pressable>
                  ))}
                </View>
              ))}
            </View>
            <StampButton label="Set count" icon="check" onPress={() => onSet(entry.value)} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
