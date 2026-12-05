import { router } from 'expo-router';
import { PROCESS_LABELS, PROCESSES, type Dataset, type Draft } from '../domain';
import { Body, Button } from './components';
import { Choice, DateField, Field, Picker, type PickItem } from './inputs';

export type SetDraft = <K extends keyof Draft>(key: K, value: Draft[K]) => void;

/** Welders, most recently used first is not needed: the list is filterable and sorted by stamp. */
function welderItems(data: Dataset): PickItem[] {
  return data.welders.map((w) => ({ id: w.id, title: w.stamp, subtitle: w.name }));
}

export function ProjectAndJoint({ data, draft, set }: { data: Dataset; draft: Draft; set: SetDraft }) {
  if (data.projects.length === 0) {
    return (
      <>
        <Body>Tickets belong to a project. Add one first, then come back to log this inspection.</Body>
        <Button label="Add a project" onPress={() => router.push('/project-form')} />
      </>
    );
  }
  return (
    <>
      <Picker label="Project" value={draft.projectId} onChange={(id) => set('projectId', id)} emptyText="Choose a project"
        items={data.projects.map((p) => ({ id: p.id, title: p.name }))} />
      <Field label="Joint ID" value={draft.jointId} onChangeText={(v) => set('jointId', v)} placeholder="e.g. FW-112" maxLength={60}
        autoCapitalize="characters" autoCorrect={false} />
    </>
  );
}

export function WelderAndProcess({ data, draft, set, onWelder }: {
  data: Dataset; draft: Draft; set: SetDraft; onWelder: (id: string) => void;
}) {
  const qualified = data.qualifications.some((q) => q.welderId === draft.welderId && q.process === draft.process);
  const warn = draft.welderId && draft.process && !qualified;
  return (
    <>
      <Picker label="Welder" value={draft.welderId} onChange={onWelder} emptyText="Choose a welder" items={welderItems(data)} />
      <Choice label="Process" options={PROCESSES} labels={PROCESS_LABELS} value={draft.process} onChange={(v) => set('process', v)}
        help={warn ? 'This process is not listed as qualified for this welder. The ticket is still logged, but continuity is tracked only for qualified processes.' : undefined} />
    </>
  );
}

export function Details({ data, draft, set, today }: { data: Dataset; draft: Draft; set: SetDraft; today: Date }) {
  const labels = Object.fromEntries(data.defectTypes.map((d) => [d.id, d.label]));
  return (
    <>
      <Field label="Position" value={draft.position} onChangeText={(v) => set('position', v)} placeholder="e.g. 3G" maxLength={60} autoCapitalize="characters" />
      <Field label="WPS reference" value={draft.wps} onChangeText={(v) => set('wps', v)} placeholder="Your procedure reference" maxLength={60} autoCapitalize="characters" autoCorrect={false} />
      <DateField label="Inspection date" value={draft.date} onChange={(v) => set('date', v)} maximumDate={today} />
      <Choice label="Defect type (needed to REJECT)" options={data.defectTypes.map((d) => d.id)} labels={labels} value={draft.defectId}
        onChange={(v) => set('defectId', v)} help="Edit this list in Settings. Leave it unchosen to ACCEPT." />
      <Field label="Note" value={draft.note} onChangeText={(v) => set('note', v)} placeholder="Optional: location on the joint, size, repair plan" multiline maxLength={500} />
    </>
  );
}
