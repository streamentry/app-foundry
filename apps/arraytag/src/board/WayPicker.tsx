import { View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import type { Pattern, Way } from '../model/types.ts';
import { PATTERN } from '../model/words.ts';
import { IconButton, Option, Options } from '../ui/controls.tsx';
import { useColors } from '../ui/look.ts';

const SIGN: Readonly<Record<Pattern, IconName>> = {
  rows: 'walkRows',
  snake: 'walkSnake',
  columns: 'walkColumns',
};

/** How the installer walks over the face. */
export function WayPicker({
  way,
  onChange,
}: {
  readonly way: Way;
  readonly onChange: (way: Way) => void;
}) {
  const p = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Options label="Order of the places">
        {(['rows', 'snake', 'columns'] as const).map((pattern) => (
          <Option
            key={pattern}
            label=""
            spoken={PATTERN[pattern]}
            chosen={way.pattern === pattern}
            lead={<Icon name={SIGN[pattern]} size={22} color={p.ink} />}
            onPress={() => onChange({ ...way, pattern })}
          />
        ))}
      </Options>
      <IconButton
        icon={way.right ? 'toRight' : 'toLeft'}
        label={way.right ? 'Going right. Turn left' : 'Going left. Turn right'}
        onPress={() => onChange({ ...way, right: !way.right })}
      />
      <IconButton
        icon={way.down ? 'toBottom' : 'toTop'}
        label={way.down ? 'Going down. Turn up' : 'Going up. Turn down'}
        onPress={() => onChange({ ...way, down: !way.down })}
      />
    </View>
  );
}
