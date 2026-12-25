import { useState } from 'react';
import { Platform, Pressable, View, useColorScheme } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Icon } from '@foundry/icons';
import { TOUCH, useInk } from './look.ts';
import { Say } from './Say.tsx';

/** A date or a time. It shows the value and opens the picker of the system. */
export function WhenField({
  mode,
  label,
  words,
  value,
  h24 = false,
  onPick,
}: {
  mode: 'date' | 'time';
  label: string;
  words: string;
  value: Date;
  h24?: boolean;
  onPick: (value: Date) => void;
}) {
  const ink = useInk();
  const scheme = useColorScheme();
  const [open, setOpen] = useState(false);
  const ios = Platform.OS === 'ios';
  return (
    <View style={{ gap: 6 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${words}`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => ({
          minHeight: TOUCH + 8,
          paddingHorizontal: 12,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: ink.pencil,
          backgroundColor: pressed ? ink.line : ink.sheet,
        })}
      >
        <Icon name={mode === 'date' ? 'calendar' : 'clock'} size={18} color={ink.pencil} />
        <View style={{ flex: 1 }}>
          <Say as="small" shade="pencil">
            {label}
          </Say>
          <Say as="key">{words}</Say>
        </View>
        <Icon name={open ? 'chevronUp' : 'chevronDown'} size={16} color={ink.pencil} />
      </Pressable>
      {open ? (
        <DateTimePicker
          mode={mode}
          value={value}
          is24Hour={h24}
          display={ios ? (mode === 'date' ? 'inline' : 'spinner') : 'default'}
          themeVariant={scheme === 'dark' ? 'dark' : 'light'}
          accentColor={ink.cue}
          onValueChange={(_, picked) => {
            // Android shows a dialog that is gone after the choice.
            if (!ios) setOpen(false);
            onPick(picked);
          }}
          onDismiss={() => setOpen(false)}
        />
      ) : null}
    </View>
  );
}
