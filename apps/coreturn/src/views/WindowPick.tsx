import { View } from 'react-native';
import { useState } from 'react';
import { LONGEST_WINDOW } from '../logic/shop.ts';
import { Entry } from '../ui/Entry.tsx';
import { PickRow } from '../ui/Press.tsx';

const USUAL_WINDOWS = [14, 30, 45, 60, 90];
const OTHER = -1;

/** How long a supplier takes a core back: a usual number of days, another one, or not known. */
export function WindowPick({
  days,
  onPick,
}: {
  days: number | null;
  onPick: (days: number | null) => void;
}) {
  const [other, setOther] = useState(days !== null && !USUAL_WINDOWS.includes(days));
  return (
    <View style={{ gap: 10 }}>
      <PickRow<number | null>
        label="Return window in days"
        options={[
          { value: null, label: 'No window' },
          ...USUAL_WINDOWS.map((n) => ({ value: n, label: `${n} days` })),
          { value: OTHER, label: 'Other' },
        ]}
        chosen={other ? OTHER : days}
        onPick={(value) => {
          setOther(value === OTHER);
          // Zero is refused on saving, so an empty field cannot pass for "No window".
          onPick(value === OTHER ? 0 : value);
        }}
      />
      {other ? (
        <Entry
          label={`Days, up to ${LONGEST_WINDOW}`}
          icon="calendar"
          value={days === null || days === 0 ? '' : String(days)}
          onChange={(text) => {
            const digits = text.replace(/\D/g, '');
            onPick(Number(digits));
          }}
          keyboardType="number-pad"
          maxLength={3}
        />
      ) : null}
    </View>
  );
}
