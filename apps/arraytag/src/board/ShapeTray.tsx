import { View } from 'react-native';
import { router } from 'expo-router';
import { change } from '../keep/change.ts';
import { sizeFace, wiredBeyond } from '../model/job.ts';
import { MOST, type Face, type Job } from '../model/types.ts';
import { sureOfSize } from '../ui/ask.ts';
import { IconButton, Stepper } from '../ui/controls.tsx';
import { T } from '../ui/T.tsx';

/** Rows, columns, and the places where no module goes. */
export function ShapeTray({ job, face }: { readonly job: Job; readonly face: Face }) {
  const size = (rows: number, cols: number): void => {
    sureOfSize(wiredBeyond(job, face.id, rows, cols), () =>
      change(job.id, (j, now) => sizeFace(j, face.id, rows, cols, now)),
    );
  };
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <T as="head">{face.name}</T>
          <T as="small" tone="soft">
            Tap a place to remove the module or put it back.
          </T>
        </View>
        <IconButton
          icon="edit"
          label={`Edit face ${face.name}`}
          onPress={() =>
            router.push({ pathname: '/face-edit', params: { id: job.id, face: face.id } })
          }
        />
      </View>
      <Stepper
        label="Rows"
        value={face.rows}
        least={1}
        most={MOST.rows}
        onChange={(n) => size(n, face.cols)}
      />
      <Stepper
        label="Columns"
        value={face.cols}
        least={1}
        most={MOST.cols}
        onChange={(n) => size(face.rows, n)}
      />
    </View>
  );
}
