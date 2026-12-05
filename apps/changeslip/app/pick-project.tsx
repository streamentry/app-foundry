import { router } from 'expo-router';
import { Body, Button, Screen } from '../src/ui/components';
import { money } from '../src/ui/format';
import { useRecords } from '../src/state/AppState';

export default function PickProject() {
  const { summaries } = useRecords();
  return (
    <Screen>
      <Body muted>Choose the project this change order belongs to.</Body>
      {summaries.map((s) => (
        <Button
          key={s.project.id}
          kind="quiet"
          label={`${s.project.name}, revised ${money(s.revisedMinor, s.project.currency)}`}
          onPress={() => router.replace({ pathname: '/co-form', params: { projectId: s.project.id } })}
        />
      ))}
    </Screen>
  );
}
