import type { ComponentType } from 'react';
import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import type { Job } from '../core/job.ts';
import { useShop } from '../shop/store.ts';
import { WORKSHEET } from '../words.ts';
import { EmptyRoll } from './EmptyRoll.tsx';
import { Block, Sheet } from './Sheet.tsx';

/** For pages about one job. `live` follows every change; an editor keeps the job as it was when the page opened. */
export function withJob(Page: ComponentType<{ job: Job }>, live = true): ComponentType {
  return function JobPage() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const current = useShop().jobs.find((j) => j.id === id);
    const [first] = useState(current);
    const job = live ? current : first;
    if (job) return <Page job={job} />;
    return (
      <Sheet>
        <Block last>
          <EmptyRoll icon="empty" words={WORKSHEET.gone} />
        </Block>
      </Sheet>
    );
  };
}
