import { useState } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { LENGTHS, skip, SKIP_REASONS, stageOf, type SkipReason } from '../src/core/hire.ts';
import { FAULT_WORDS, SKIP_WORDS } from '../src/core/words.ts';
import { ChipRow, MainButton, PickChip } from '../src/pieces/Buttons.tsx';
import { Field } from '../src/pieces/Field.tsx';
import { Gone } from '../src/pieces/Gone.tsx';
import { useLatch } from '../src/pieces/leave.ts';
import { Page, Part } from '../src/pieces/Page.tsx';
import { Say } from '../src/pieces/Say.tsx';
import { work } from '../src/shelf/act.ts';
import { useShelf } from '../src/shelf/store.ts';

/** Why there will be no second picture of this view. The reason goes into the report. */
export default function SkipPage() {
  const params = useLocalSearchParams<{ id: string; view: string }>();
  const hire = useShelf().hires.find((h) => h.id === params.id);
  const view = hire?.views.find((v) => v.id === params.view);
  const [reason, setReason] = useState<SkipReason | null>(view?.skip?.reason ?? null);
  const [note, setNote] = useState(view?.skip?.note ?? '');
  const [wrong, setWrong] = useState(false);
  const once = useLatch();
  if (hire === undefined || view === undefined || stageOf(hire) !== 'away') return <Gone />;
  const save = (): void => {
    if (reason === null || (reason === 'other' && note.trim() === '')) return setWrong(true);
    if (once(() => work(hire.id, (h) => skip(h, view.id, reason, note)))) router.back();
  };
  return (
    <Page foot={<MainButton label="Skip view" icon="skip" onPress={save} />}>
      <Stack.Screen options={{ title: 'Skip view' }} />
      <Part
        title={view.name}
        note="The reason is printed in the report. You can still take the picture later."
      >
        <ChipRow label="Reason">
          {SKIP_REASONS.map((r) => (
            <PickChip
              key={r}
              label={SKIP_WORDS[r]}
              picked={reason === r}
              onPress={() => {
                setWrong(false);
                setReason(r);
              }}
            />
          ))}
        </ChipRow>
        <Field
          label="Note"
          icon="note"
          value={note}
          maxLength={LENGTHS.mark}
          multiline
          onChange={setNote}
        />
        {wrong ? (
          <Say tone="alert" accessibilityRole="alert">
            {reason === null ? 'Choose a reason.' : FAULT_WORDS['no-reason']}
          </Say>
        ) : null}
      </Part>
    </Page>
  );
}
