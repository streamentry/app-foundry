import { router } from 'expo-router';
import { useApp } from '../../state/AppState';
import { Button } from '../components';
import { MeetingRow } from '../rows/BinderRows';
import { ListPage } from './ListPage';

export function MeetingsPage() {
  const { binder, today } = useApp();
  const late = binder.figures.overdue;
  return (
    <ListPage
      title="Meetings"
      data={binder.meetings}
      keyOf={(m) => m.id}
      extraData={today}
      render={(m) => <MeetingRow meeting={m} today={today} onPress={() => router.push(`/meeting/${m.id}`)} />}
      emptyIcon="people"
      emptyTitle="No meetings yet"
      addLabel="Add meeting"
      addA11y="Add a meeting"
      onAdd={() => router.push('/meeting-form')}
      header={binder.meetings.length > 0 ? (
        <Button
          kind="quiet"
          icon={late > 0 ? 'overdue' : 'todo'}
          label="Open actions"
          accessibilityLabel={late > 0 ? `Open actions, ${late} overdue` : 'Open actions'}
          onPress={() => router.push('/actions')}
        />
      ) : null}
    />
  );
}
