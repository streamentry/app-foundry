import { Pressable, View } from 'react-native';
import { Mark, Say } from './Say.tsx';
import { CORNER, usePalette } from './theme.ts';

/** One kind of reminder, shown as the slip it is: ticked when it may be sent, with the reason it would be. */
export function ReminderTile({
  title,
  when,
  on,
  onChange,
}: {
  title: string;
  when: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`${title}. ${when}`}
      accessibilityState={{ checked: on }}
      onPress={() => onChange(!on)}
      style={({ pressed }) => ({
        flexGrow: 1,
        flexBasis: 150,
        minHeight: 96,
        padding: 12,
        gap: 6,
        borderRadius: CORNER,
        borderWidth: on ? 2 : 1,
        borderStyle: on ? 'solid' : 'dashed',
        borderColor: on ? p.ink : p.faint,
        backgroundColor: pressed ? p.rule : p.stub,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Mark name={on ? 'done' : 'todo'} size={20} tone={on ? 'ink' : 'faint'} />
        <Say style={{ flex: 1, fontWeight: '700' }}>{title}</Say>
      </View>
      <Say kind="small" tone="faint">
        {when}
      </Say>
    </Pressable>
  );
}
