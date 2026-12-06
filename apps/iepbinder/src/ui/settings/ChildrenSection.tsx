import { router } from 'expo-router';
import type { Child } from '../../domain/index.ts';
import { Button, Row, SectionLabel } from '../components';
import { Icon } from '@foundry/icons';
import { useBinderTheme } from '../theme';

/** Each child has their own binder. Tap one to rename or delete it. */
export function ChildrenSection({ children, activeId }: { children: readonly Child[]; activeId: string | null }) {
  const { p } = useBinderTheme();
  return (
    <>
      <SectionLabel icon="person">Children</SectionLabel>
      {children.map((c) => (
        <Row
          key={c.id}
          icon="person"
          title={c.name}
          subtitle={c.id === activeId ? 'Open now' : undefined}
          hint="Opens the rename and delete options"
          onPress={() => router.push({ pathname: '/child-form', params: { id: c.id } })}
          trailing={<Icon name="chevronRight" size={18} color={p.muted} />}
        />
      ))}
      <Button kind="quiet" icon="add" label="Add child" accessibilityLabel="Add another child with their own binder" onPress={() => router.push('/child-form')} />
    </>
  );
}
