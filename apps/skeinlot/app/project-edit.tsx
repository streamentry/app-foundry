import { useState } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { LIMITS } from '../src/domain/check.ts';
import { dayOf } from '../src/domain/days.ts';
import { heldForNeed, removeProject, saveProject } from '../src/domain/stash.ts';
import type { Project } from '../src/domain/types.ts';
import { change, newId } from '../src/state/act.ts';
import { useKept } from '../src/state/keep.ts';
import { ALERT, DO, PROJECT } from '../src/strings.ts';
import { Band } from '../src/ui/Band.tsx';
import { confirm } from '../src/ui/confirm.ts';
import { Field } from '../src/ui/Field.tsx';
import { Gone } from '../src/ui/Gone.tsx';
import { Aside, Page } from '../src/ui/Page.tsx';
import { MainButton, SoftButton } from '../src/ui/press.tsx';
import { useLeaveGuard } from '../src/ui/useLeaveGuard.ts';
import { useOnce } from '../src/ui/useOnce.ts';

export default function ProjectEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { stash } = useKept();
  // As it was on arrival: saving or deleting must not turn this page into "not here any more" while it slides away.
  const [project] = useState(() => stash.projects.find((p) => p.id === id));
  const [name, setName] = useState(project?.name ?? '');
  const [freshId] = useState(newId);
  const once = useOnce();
  const leave = useLeaveGuard(name !== (project?.name ?? ''));
  if (id !== undefined && !project) return <Gone />;

  const store = (): void => {
    const next: Project = project
      ? { ...project, name: name.trim() }
      : {
          id: freshId,
          name: name.trim(),
          status: 'planned',
          touchedOn: dayOf(new Date()),
          createdAt: Date.now(),
        };
    if (!once(() => change((s) => saveProject(s, next)))) return;
    leave();
    if (project) router.back();
    else router.replace({ pathname: '/project', params: { id: next.id } });
  };
  const drop = (): void => {
    if (!project) return;
    const held = stash.needs
      .filter((n) => n.projectId === project.id)
      .reduce((sum, n) => sum + heldForNeed(stash, n.id), 0);
    confirm(ALERT.deleteProject(project.name, held), DO.deleteProject, () => {
      if (!once(() => change((s) => removeProject(s, project.id)))) return;
      leave();
      router.dismissTo({ pathname: '/', params: { view: 'projects' } });
    });
  };
  return (
    <Page
      foot={
        <MainButton
          label={DO.saveProject}
          icon="save"
          onPress={store}
          disabled={name.trim() === ''}
        />
      }
    >
      <Stack.Screen options={{ title: project ? PROJECT.editTitle : PROJECT.newTitle }} />
      <Band>
        <Field
          label={PROJECT.name}
          placeholder={PROJECT.nameHint}
          value={name}
          hint={name.trim() === '' ? PROJECT.nameMissing : null}
          onChangeText={setName}
          maxLength={LIMITS.name}
          autoFocus={!project}
          autoCapitalize="sentences"
          returnKeyType="done"
        />
      </Band>
      {project ? (
        <Aside>
          <SoftButton tone="short" label={DO.deleteProject} icon="delete" onPress={drop} />
        </Aside>
      ) : null}
    </Page>
  );
}
