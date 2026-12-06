import { router } from 'expo-router';
import { useApp } from '../../state/AppState';
import { IncidentRow } from '../rows/BinderRows';
import { ListPage } from './ListPage';

export function IncidentsPage() {
  const { binder } = useApp();
  return (
    <ListPage
      title="Incidents"
      data={binder.incidents}
      keyOf={(i) => i.id}
      render={(i) => <IncidentRow incident={i} onPress={() => router.push(`/incident/${i.id}`)} />}
      emptyIcon="warning"
      emptyTitle="No incidents yet"
      addLabel="Add incident"
      addA11y="Log an incident"
      onAdd={() => router.push('/incident-form')}
    />
  );
}
