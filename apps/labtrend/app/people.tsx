import { router } from 'expo-router';
import { Text } from 'react-native';
import { useApp } from '../src/state/AppState';
import { Body, Button, IconButton, Row, Screen } from '../src/ui/components';
import { hapticSelection } from '../src/ui/haptics';
import { useLabTheme } from '../src/ui/theme';

/** For carers who follow more than one person. Each person's tests, results and medications are kept separate. */
export default function People() {
  const { p } = useLabTheme();
  const { records, person, setActivePerson } = useApp();
  return (
    <Screen footer={<Button icon="add" label="Add person" accessibilityLabel="Add a person" onPress={() => router.push('/person-form')} />}>
      <Body muted>Tap a person to show their results.</Body>
      {records.persons.map((pr) => {
        const active = pr.id === person?.id;
        return (
          <Row
            key={pr.id}
            icon={active ? 'ok' : 'person'}
            title={pr.name || 'Me'}
            subtitle={active ? 'Showing now' : undefined}
            accessibilityLabel={`${pr.name || 'Me'}${active ? ', showing now' : ''}`}
            hint="Shows this person's results"
            onPress={() => { hapticSelection(); void setActivePerson(pr.id).then(() => router.dismissTo('/')); }}
            trailing={<IconButton icon="edit" label={`Edit ${pr.name || 'Me'}`} onPress={() => router.push(`/person-form?id=${pr.id}`)} />}
          />
        );
      })}
      <Text style={{ color: p.muted, marginTop: 12, fontSize: 14 }}>Use first names or initials only.</Text>
    </Screen>
  );
}
