import { useMemo } from 'react';
import { View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { needsOf } from '../src/domain/shelf.ts';
import { finishProject, heldForNeed, isOpen, saveProject } from '../src/domain/stash.ts';
import { isSampleId } from '../src/domain/sample.ts';
import type { ProjectStatus } from '../src/domain/types.ts';
import { acceptNudges, declineNudges } from '../src/services/nudger.ts';
import { change } from '../src/state/act.ts';
import { isDemo, useKept } from '../src/state/keep.ts';
import { ALERT, DO, PROJECT, SPOKEN, STATUS } from '../src/strings.ts';
import { Band } from '../src/ui/Band.tsx';
import { Blank } from '../src/ui/Blank.tsx';
import { choose, confirm } from '../src/ui/confirm.ts';
import { Gone } from '../src/ui/Gone.tsx';
import { Aside, Page } from '../src/ui/Page.tsx';
import { Choice, IconButton, MainButton, SoftButton } from '../src/ui/press.tsx';
import { useOnceAtATime } from '../src/ui/useOnce.ts';
import { Words } from '../src/ui/Words.tsx';
import { NeedBand } from '../src/views/NeedBand.tsx';

const STATUSES: readonly ProjectStatus[] = ['planned', 'making', 'done', 'dropped'];

export default function ProjectPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { stash, memory } = useKept();
  const track = useTrack();
  const once = useOnceAtATime();
  const project = stash.projects.find((p) => p.id === id);
  const needs = useMemo(() => needsOf(stash, id), [stash, id]);
  if (!project) return <Gone />;

  const open = isOpen(project);
  const held = needs.reduce((sum, n) => sum + heldForNeed(stash, n.need.id), 0);
  // Only the first yarn that can be held gets the filled button.
  const first = needs.find((n) => ['one-lot', 'switch', 'mix'].includes(n.plan.kind))?.need.id;
  const offerNudges = held > 0 && memory.answer === null && !isSampleId(id) && !isDemo;

  const about = { projectId: project.id };
  const turn = (status: ProjectStatus): void => {
    if (status === project.status) return;
    const set = (): boolean =>
      once(() => change((s) => saveProject(s, { ...project, status }), about));
    if (status === 'dropped') return confirm(ALERT.drop(held), ALERT.dropYes, set);
    if (status !== 'done') return void set();
    const finish = (how: 'used' | 'back') => (): void => {
      if (once(() => change((s) => finishProject(s, project.id, how), about)))
        track('feature_used', { feature: 'project_finished' });
    };
    // Only the owner knows whether held yarn went into the project or is still in the bin.
    if (held === 0) confirm(ALERT.finish, ALERT.finishYes, finish('back'), false);
    else
      choose(ALERT.finishHeld(held), [
        { text: ALERT.workedIn, go: finish('used') },
        { text: ALERT.putBack, go: finish('back') },
      ]);
  };
  const addNeed = (): void =>
    router.push({ pathname: '/need-edit', params: { projectId: project.id } });
  const noYarns = stash.yarns.length === 0;
  return (
    <Page>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton
              icon="edit"
              label={SPOKEN.editProject}
              onPress={() => router.push({ pathname: '/project-edit', params: { id: project.id } })}
            />
          ),
        }}
      />
      <Aside>
        <Words set="title" accessibilityRole="header">
          {project.name}
        </Words>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={PROJECT.status}
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}
        >
          {STATUSES.map((s) => (
            <Choice
              key={s}
              label={STATUS[s]}
              chosen={s === project.status}
              onPress={() => turn(s)}
            />
          ))}
        </View>
      </Aside>
      {offerNudges ? (
        <Band>
          <Words>{PROJECT.nudge}</Words>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <SoftButton label={DO.allowNudges} icon="bell" onPress={() => void acceptNudges()} />
            <SoftButton label={DO.noNudges} icon="close" tone="soft" onPress={declineNudges} />
          </View>
        </Band>
      ) : null}
      {needs.map((n) => (
        <NeedBand key={n.need.id} row={n} open={open} main={n.need.id === first} />
      ))}
      {needs.length === 0 && open ? (
        <Blank words={noYarns ? PROJECT.noYarns : PROJECT.noNeeds}>
          <MainButton
            label={noYarns ? DO.addYarn : DO.addNeed}
            icon="add"
            onPress={noYarns ? () => router.push('/yarn-edit') : addNeed}
          />
        </Blank>
      ) : null}
      {needs.length > 0 && open ? (
        <Aside>
          <SoftButton label={DO.addNeed} spoken={SPOKEN.addNeed} icon="add" onPress={addNeed} />
        </Aside>
      ) : null}
    </Page>
  );
}
