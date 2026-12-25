import { View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useBoard } from '../src/keep/store.ts';
import { closedIn, supplierSums } from '../src/logic/board.ts';
import { sayMoney } from '../src/logic/money.ts';
import { stepOf } from '../src/logic/shop.ts';
import { sayCores } from '../src/logic/words.ts';
import { CoreTag } from '../src/ui/CoreTag.tsx';
import { Page, Part } from '../src/ui/Page.tsx';
import { IconButton, PushButton } from '../src/ui/Press.tsx';
import { useToday } from '../src/ui/style.ts';
import { Txt } from '../src/ui/Txt.tsx';
import { Empty } from '../src/views/Empty.tsx';
import { Gone } from '../src/views/Gone.tsx';

const ORDER = ['credit', 'van', 'job'];

export default function SupplierPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { shop, prefs } = useBoard();
  const today = useToday();
  const supplier = shop.suppliers.find((s) => s.id === id);
  if (supplier === undefined) return <Gone />;
  const { sum, waiting } = supplierSums(shop, supplier.id);
  const open = shop.cores
    .filter((c) => c.supplierId === supplier.id && c.end === null)
    .sort((a, b) => ORDER.indexOf(stepOf(a)) - ORDER.indexOf(stepOf(b)));
  const closed = closedIn(shop, null).bySupplier.find((row) => row.supplier.id === supplier.id);
  return (
    <Page
      foot={
        <PushButton
          label="Statement"
          icon="receipt"
          look="hazard"
          wide
          spoken={`Statement for ${supplier.name}`}
          onPress={() => router.navigate({ pathname: '/statement', params: { id: supplier.id } })}
        />
      }
    >
      <Stack.Screen
        options={{
          title: supplier.name,
          headerRight: () => (
            <IconButton
              icon="edit"
              label={`Edit ${supplier.name}`}
              tone="onslab"
              onPress={() =>
                router.navigate({ pathname: '/supplier-edit', params: { id: supplier.id } })
              }
            />
          ),
        }}
      />
      <View>
        <Txt kind="sum" numberOfLines={1} adjustsFontSizeToFit>
          {sayMoney(sum, prefs.coin)}
        </Txt>
        <Txt tone="dim">
          Still out here
          {waiting > 0 ? `, ${sayMoney(waiting, prefs.coin)} of it handed over` : ''}
        </Txt>
        <Txt tone="dim">
          {supplier.windowDays === null ? 'No window set' : `Window of ${supplier.windowDays} days`}
        </Txt>
        {supplier.note === '' ? null : <Txt tone="dim">{supplier.note}</Txt>}
      </View>
      {open.length === 0 ? (
        <Empty icon="tag" line="Nothing open here" />
      ) : (
        <Part head={`${sayCores(open.length)} open`}>
          {open.map((core) => (
            <CoreTag
              key={core.id}
              core={core}
              supplier={supplier.name}
              today={today}
              prefs={prefs}
              onPress={() => router.navigate({ pathname: '/core', params: { id: core.id } })}
            />
          ))}
        </Part>
      )}
      {closed === undefined ? null : (
        <Part head={`${sayCores(closed.count)} closed`}>
          <Txt>
            {sayMoney(closed.credited, prefs.coin)} credited, {sayMoney(closed.short, prefs.coin)}{' '}
            short, {sayMoney(closed.lost, prefs.coin)} lost
          </Txt>
        </Part>
      )}
    </Page>
  );
}
