import { useState } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { addView, LENGTHS, stageOf } from '../src/core/hire.ts';
import { sameName, USUAL_VIEWS, VIEW_ICONS, type ViewSeed } from '../src/core/views.ts';
import { ChipRow, MainButton, PickChip } from '../src/pieces/Buttons.tsx';
import { Field } from '../src/pieces/Field.tsx';
import { Gone } from '../src/pieces/Gone.tsx';
import { useLatch } from '../src/pieces/leave.ts';
import { Column, Page } from '../src/pieces/Page.tsx';
import { newId, work } from '../src/shelf/act.ts';
import { useShelf } from '../src/shelf/store.ts';

const IDEAS: readonly ViewSeed[] = [
  { name: 'Serial plate', kind: 'other' },
  { name: 'Tyres', kind: 'other' },
  { name: 'Tracks', kind: 'other' },
  { name: 'Bucket', kind: 'other' },
  { name: 'Attachments', kind: 'other' },
  { name: 'Glass', kind: 'other' },
  { name: 'Cable', kind: 'other' },
  { name: 'Keys', kind: 'other' },
  { name: 'Load floor', kind: 'other' },
];

/** One more view for this walk-round, at the end of the lap. */
export default function ExtraPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const hire = useShelf().hires.find((h) => h.id === id);
  const [name, setName] = useState('');
  const once = useLatch();
  if (hire === undefined || stageOf(hire) !== 'collecting') return <Gone />;
  const save = (seed: ViewSeed): void => {
    const saved = once(() => work(id, (h) => addView(h, { ...seed, id: newId() }, Date.now())));
    if (saved) router.back();
  };
  const ideas = [...USUAL_VIEWS, ...IDEAS].filter(
    (s) => !hire.views.some((v) => sameName(v.name, s.name)),
  );
  return (
    <Page
      foot={
        <MainButton label="Add view" icon="add" onPress={() => save({ name, kind: 'other' })} />
      }
    >
      <Stack.Screen options={{ title: 'Add view' }} />
      <Column gap={16}>
        <Field
          label="Name of the view"
          icon="camera"
          placeholder="Bucket teeth"
          value={name}
          maxLength={LENGTHS.name}
          autoCapitalize="sentences"
          autoFocus
          onChange={setName}
        />
        <ChipRow label="Ideas">
          {ideas.map((seed) => (
            <PickChip
              key={seed.name}
              label={seed.name}
              icon={VIEW_ICONS[seed.kind]}
              role="button"
              picked={false}
              onPress={() => save(seed)}
            />
          ))}
        </ChipRow>
      </Column>
    </Page>
  );
}
