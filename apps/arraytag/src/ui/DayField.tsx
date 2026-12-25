import { useState } from 'react';
import { Platform, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { at, dayOf, sayDay } from '../model/days.ts';
import type { Day } from '../model/types.ts';
import { Line } from './controls.tsx';
import { Icon } from '@foundry/icons';
import { useColors } from './look.ts';

/** A day, chosen with the system's own calendar. Days to come cannot be chosen: a map is of what was done. */
export function DayField({
  label,
  day,
  onChange,
}: {
  readonly label: string;
  readonly day: Day;
  readonly onChange: (day: Day) => void;
}) {
  const p = useColors();
  const [open, setOpen] = useState(false);
  const value = new Date(at(day, 12));
  const ask = (): void => {
    if (Platform.OS === 'ios') return setOpen(!open);
    DateTimePickerAndroid.open({
      value,
      maximumDate: new Date(),
      onChange: (e, date) => {
        if (e.type === 'set' && date !== undefined) onChange(dayOf(date));
      },
    });
  };
  return (
    <View>
      <Line
        icon="calendar"
        title={sayDay(day)}
        detail={label}
        onPress={ask}
        end={<Icon name={open ? 'chevronUp' : 'chevronDown'} size={18} color={p.soft} />}
      />
      {open ? (
        <DateTimePicker
          mode="date"
          display="inline"
          value={value}
          maximumDate={new Date()}
          accentColor={p.chalk}
          onChange={(_, date) => {
            if (date !== undefined) onChange(dayOf(date));
          }}
        />
      ) : null}
    </View>
  );
}
