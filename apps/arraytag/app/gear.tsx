import { router, useLocalSearchParams } from 'expo-router';
import { useJob } from '../src/keep/roofs.ts';
import { GEAR } from '../src/model/words.ts';
import { Button, Line } from '../src/ui/controls.tsx';
import { Gone } from '../src/ui/Gone.tsx';
import { Nothing, Page } from '../src/ui/Page.tsx';

export default function GearList() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const job = useJob(id);
  if (job === undefined) return <Gone />;
  const add = (
    <Button
      look="main"
      icon="add"
      label="Add equipment"
      onPress={() => router.push({ pathname: '/gear-edit', params: { id } })}
    />
  );
  return (
    <Page>
      {job.gear.length === 0 ? (
        <Nothing icon="bolt" line="No inverter or battery noted">
          {add}
        </Nothing>
      ) : (
        <>
          {job.gear.map((g) => (
            <Line
              key={g.id}
              icon="bolt"
              title={[g.make, g.model].filter((t) => t !== '').join(' ') || GEAR[g.kind]}
              detail={[GEAR[g.kind], g.serial].filter((t) => t !== '').join(' · ')}
              onPress={() => router.push({ pathname: '/gear-edit', params: { id, gear: g.id } })}
            />
          ))}
          {add}
        </>
      )}
    </Page>
  );
}
