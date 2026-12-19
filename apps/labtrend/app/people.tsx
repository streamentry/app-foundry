import { router } from 'expo-router';
import { Text } from 'react-native';
import { t } from '../src/i18n';
import { useApp } from '../src/state/AppState';
import { Body, Button, IconButton, Row, Screen } from '../src/ui/components';
import { hapticSelection } from '../src/ui/haptics';
import { useLabTheme } from '../src/ui/theme';

/** For carers who follow more than one person. Each person's tests, results and medications are kept separate. */
export default function People() {
  const { p } = useLabTheme();
  const { records, person, setActivePerson } = useApp();
  return (
    <Screen footer={<Button icon="add" label={t.addPerson} accessibilityLabel={t.addPersonSpoken} onPress={() => router.push('/person-form')} />}>
      <Body muted>{t.tapPerson}</Body>
      {records.persons.map((pr) => {
        const active = pr.id === person?.id;
        return (
          <Row
            key={pr.id}
            icon={active ? 'ok' : 'person'}
            title={pr.name || t.me}
            subtitle={active ? t.showingNow : undefined}
            accessibilityLabel={t.personSpoken(pr.name || t.me, active)}
            hint={t.showsResultsHint}
            onPress={() => { hapticSelection(); void setActivePerson(pr.id).then(() => router.dismissTo('/')); }}
            trailing={<IconButton icon="edit" label={t.editPerson(pr.name || t.me)} onPress={() => router.push(`/person-form?id=${pr.id}`)} />}
          />
        );
      })}
      <Text style={{ color: p.muted, marginTop: 12, fontSize: 14 }}>{t.firstNamesOnly}</Text>
    </Screen>
  );
}
