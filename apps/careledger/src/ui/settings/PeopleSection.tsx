import { router } from 'expo-router';
import { Body, IconButton, Row, SectionLabel } from '../components';
import type { Recipient } from '../../domain/index.ts';

/** The first names the paperwork is for. Minimal identifiers by design. */
export function PeopleSection({ people }: { people: readonly Recipient[] }) {
  return (
    <>
      <SectionLabel icon="people" right={<IconButton icon="add" label="Add a name" onPress={() => router.push('/recipient-form')} />}>
        People
      </SectionLabel>
      {people.length === 0 ? <Body muted>No names yet. A first name or initials is enough.</Body> : null}
      {people.map((r) => (
        <Row key={r.id} icon="person" title={r.name} hint="Edits the name" onPress={() => router.push({ pathname: '/recipient-form', params: { id: r.id } })} />
      ))}
    </>
  );
}
