import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { act, newId } from '../src/keep/act.ts';
import { useBoard } from '../src/keep/store.ts';
import { dropSupplier, LONGEST, saveSupplier, type Supplier } from '../src/logic/shop.ts';
import { Entry } from '../src/ui/Entry.tsx';
import { useLeaving } from '../src/ui/leave.ts';
import { Page, Part } from '../src/ui/Page.tsx';
import { PushButton } from '../src/ui/Press.tsx';
import { WindowPick } from '../src/views/WindowPick.tsx';

export default function SupplierEditPage() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { shop } = useBoard();
  const known = shop.suppliers.find((s) => s.id === id);
  const [first] = useState<Supplier>(
    () => known ?? { id: newId(), name: '', windowDays: null, note: '' },
  );
  const [supplier, setSupplier] = useState(first);
  const saveAndLeave = useLeaving(supplier !== first);
  const set = (patch: Partial<Supplier>): void => setSupplier({ ...supplier, ...patch });

  const remove = (): void =>
    Alert.alert(`Delete ${first.name}?`, 'No core hangs on this supplier.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          // The page of this supplier lies underneath and has nothing to show any more.
          saveAndLeave(
            () => act((now) => dropSupplier(now, first.id)),
            () => router.dismissTo('/suppliers'),
          ),
      },
    ]);
  const inUse = shop.cores.some((c) => c.supplierId === first.id);
  return (
    <Page
      foot={
        <PushButton
          label="Save supplier"
          icon="storefront"
          look="hazard"
          wide
          onPress={() => saveAndLeave(() => act((now) => saveSupplier(now, supplier)))}
        />
      }
    >
      <Part head="Who takes the cores">
        <Entry
          label="Name"
          icon="storefront"
          value={supplier.name}
          onChange={(name) => set({ name })}
          maxLength={LONGEST.name}
          autoCapitalize="words"
        />
        <Entry
          label="Note, only for you"
          icon="note"
          value={supplier.note}
          onChange={(note) => set({ note })}
          maxLength={LONGEST.note}
          multiline
        />
      </Part>
      <Part
        head="Return window"
        hint="As printed on their receipt. Tags you already have keep their day."
      >
        <WindowPick
          days={supplier.windowDays}
          onPick={(windowDays) => setSupplier((before) => ({ ...before, windowDays }))}
        />
      </Part>
      {known === undefined || inUse ? null : (
        <PushButton label="Delete" icon="delete" look="late" onPress={remove} />
      )}
    </Page>
  );
}
