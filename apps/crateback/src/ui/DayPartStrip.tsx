import { Pressable, View } from 'react-native';
import { DAY_PARTS, partOf } from '../domain/settings.ts';
import { Say } from './Say.tsx';
import { CORNER, TOUCH, useLargeText, usePalette } from './theme.ts';

/** When in the day a reminder may come: four parts of one strip, each with its hour. */
export function DayPartStrip({
  hour,
  onChange,
}: {
  hour: number | null;
  onChange: (hour: number | null) => void;
}) {
  const p = usePalette();
  const large = useLargeText();
  const chosen = partOf(hour);
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Time of day"
      style={{
        flexDirection: large ? 'column' : 'row',
        borderWidth: 1,
        borderColor: p.faint,
        borderRadius: CORNER,
        overflow: 'hidden',
      }}
    >
      {DAY_PARTS.map((part) => {
        const on = part.hour === chosen;
        // A backup may hold an hour between two parts. The one in use is shown.
        const at = on ? hour : part.hour;
        const clock = at === null ? 'as opened' : `${String(at).padStart(2, '0')}:00`;
        return (
          <Pressable
            key={part.name}
            accessibilityRole="radio"
            accessibilityLabel={
              part.hour === null ? 'The hour I usually open the app' : `${part.name}, ${clock}`
            }
            accessibilityState={{ checked: on }}
            onPress={() => onChange(part.hour)}
            style={({ pressed }) => ({
              flexGrow: 1,
              flexBasis: large ? 'auto' : 0,
              minHeight: TOUCH + 8,
              paddingVertical: 8,
              paddingHorizontal: 4,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? p.action : pressed ? p.rule : p.stub,
            })}
          >
            <Say kind="small" tone={on ? 'paper' : 'ink'} style={{ fontWeight: '700' }}>
              {part.name}
            </Say>
            <Say kind="small" tone={on ? 'paper' : 'faint'}>
              {clock}
            </Say>
          </Pressable>
        );
      })}
    </View>
  );
}
