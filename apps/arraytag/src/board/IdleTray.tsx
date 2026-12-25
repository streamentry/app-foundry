import { View } from 'react-native';
import { router } from 'expo-router';
import type { IconName } from '@foundry/icons';
import { countJob } from '../model/checks.ts';
import type { Job } from '../model/types.ts';
import { count } from '../model/words.ts';
import { Button, IconButton } from '../ui/controls.tsx';
import { T } from '../ui/T.tsx';
import { ZOOMS } from './size.ts';

export type Tool = 'fill' | 'strings' | 'shape';
const TOOLS: readonly { tool: Tool; icon: IconName; label: string }[] = [
  { tool: 'fill', icon: 'barcode', label: 'Fill' },
  { tool: 'strings', icon: 'wiring', label: 'Strings' },
  { tool: 'shape', icon: 'specialist', label: 'Shape' },
];

/** No tool in hand: how far the job is, a closer look, and the tools to pick up. */
export function IdleTray({
  job,
  checks,
  zoom,
  onZoom,
  onTool,
}: {
  readonly job: Job;
  readonly checks: number;
  readonly zoom: number;
  readonly onZoom: (zoom: number) => void;
  readonly onTool: (tool: Tool) => void;
}) {
  const { modules, mapped } = countJob(job);
  const params = { id: job.id };
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <T as="head" accessibilityLabel={`${mapped} of ${count(modules, 'module')} mapped`}>
            {`${mapped}/${modules}`}
          </T>
          <T as="small" tone="soft">
            {checks === 0 ? 'Nothing to check' : count(checks, 'point to check', 'points to check')}
          </T>
        </View>
        <IconButton
          icon="zoomOut"
          label="Smaller"
          disabled={zoom === 0}
          onPress={() => onZoom(zoom - 1)}
        />
        <IconButton
          icon="zoomIn"
          label="Larger"
          disabled={zoom === ZOOMS.length - 1}
          onPress={() => onZoom(zoom + 1)}
        />
        <IconButton
          icon="bolt"
          label="Equipment"
          onPress={() => router.push({ pathname: '/gear', params })}
        />
        <IconButton
          icon="edit"
          label="Edit job"
          onPress={() => router.push({ pathname: '/job-edit', params })}
        />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {TOOLS.map(({ tool, icon, label }) => (
          <Button
            key={tool}
            grow
            look={tool === 'fill' ? 'main' : 'plain'}
            icon={icon}
            label={label}
            onPress={() => onTool(tool)}
          />
        ))}
      </View>
    </>
  );
}
