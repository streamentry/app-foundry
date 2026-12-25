import { View } from 'react-native';
import { ACT, shortLength, spokenLength } from '../strings.ts';
import { Chips, PickChip, Steps } from '../ui/controls.tsx';

/** Minutes and seconds, each with its steps, and the usual lengths with one tap. */
export function LengthPicker({
  seconds,
  most,
  presets,
  known = true,
  onChange,
}: {
  seconds: number;
  most: number;
  presets: readonly number[];
  /** False: the number is only the guess that is counted. Any tap makes it a real length. */
  known?: boolean;
  onChange: (seconds: number) => void;
}) {
  const put = (s: number): void => onChange(Math.min(most, Math.max(5, s)));
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, opacity: known ? 1 : 0.6 }}>
        <Steps
          label={ACT.minutes}
          value={`${Math.floor(seconds / 60)} min`}
          spoken={spokenLength(seconds)}
          low={seconds < 65}
          high={seconds + 60 > most}
          onStep={(by) => put(seconds + by * 60)}
        />
        <Steps
          label={ACT.seconds}
          value={`${seconds % 60} s`}
          spoken={spokenLength(seconds)}
          low={seconds <= 5}
          high={seconds >= most}
          onStep={(by) => put(seconds + by * 5)}
        />
      </View>
      <Chips radio>
        {presets.map((p) => (
          <PickChip
            key={p}
            label={shortLength(p)}
            on={known && p === seconds}
            onPress={() => put(p)}
          />
        ))}
      </Chips>
    </View>
  );
}
