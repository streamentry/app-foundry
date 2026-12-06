import { router } from 'expo-router';
import { deleteCategory } from '../src/data/repository';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, EmptyState, IconButton, Row, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { categoryIcon } from '../src/ui/theme';
import { useRunner } from '../src/ui/useRunner';

/** The categories entries are filed under. A category with entries cannot be deleted. */
export default function Categories() {
  const { records, refresh } = useApp();
  const { message, setMessage, busy, run } = useRunner();
  const remove = (id: string, name: string) => void run(async () => {
    if (!(await confirm(`Delete ${name}?`, 'It must have no entries. This cannot be undone.', 'Delete'))) return null;
    await deleteCategory(id);
    await refresh();
    return null;
  });
  const add = <Button icon="add" label="Add category" accessibilityLabel="Add a category" onPress={() => router.push('/category-form')} />;
  return (
    <Screen footer={records.categories.length > 0 ? add : undefined}>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <Body muted>Entries are filed under one category each.</Body>
      {records.categories.length === 0 ? <EmptyState icon="list" title="No categories yet">{add}</EmptyState> : null}
      {records.categories.map((c) => (
        <Row
          key={c.id}
          icon={categoryIcon(c.id)}
          title={c.name}
          onPress={() => router.push({ pathname: '/category-form', params: { id: c.id } })}
          accessibilityLabel={`${c.name}. Edit`}
          trailing={<IconButton icon="delete" tone="danger" label={`Delete ${c.name}`} onPress={() => remove(c.id, c.name)} disabled={busy} />}
        />
      ))}
    </Screen>
  );
}
