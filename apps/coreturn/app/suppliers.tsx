import { router } from 'expo-router';
import { useBoard } from '../src/keep/store.ts';
import { supplierSums } from '../src/logic/board.ts';
import { sayMoney } from '../src/logic/money.ts';
import { nameKey } from '../src/logic/shop.ts';
import { sayCores } from '../src/logic/words.ts';
import { Page } from '../src/ui/Page.tsx';
import { PushButton, RowButton } from '../src/ui/Press.tsx';
import { Txt } from '../src/ui/Txt.tsx';
import { Empty } from '../src/views/Empty.tsx';

export default function SuppliersPage() {
  const { shop, prefs } = useBoard();
  const rows = shop.suppliers
    .map((supplier) => ({ supplier, ...supplierSums(shop, supplier.id) }))
    .sort(
      (a, b) => b.sum - a.sum || (nameKey(a.supplier.name) < nameKey(b.supplier.name) ? -1 : 1),
    );
  return (
    <Page
      foot={
        <PushButton
          label="Add supplier"
          icon="add"
          look="hazard"
          wide
          onPress={() => router.navigate('/supplier-edit')}
        />
      }
    >
      {rows.length === 0 ? (
        <Empty icon="storefront" line="No supplier yet" hint="Or add one while logging a core." />
      ) : (
        <>
          {rows.map(({ supplier, open, sum }) => (
            <RowButton
              key={supplier.id}
              icon="storefront"
              title={supplier.name}
              detail={[
                supplier.windowDays === null ? 'No window' : `${supplier.windowDays}-day window`,
                open === 0 ? 'nothing open' : `${sayCores(open)} open`,
              ].join(', ')}
              trailing={open === 0 ? undefined : <Txt kind="part">{sayMoney(sum, prefs.coin)}</Txt>}
              spokenSum={open === 0 ? undefined : sayMoney(sum, prefs.coin)}
              onPress={() =>
                router.navigate({ pathname: '/supplier', params: { id: supplier.id } })
              }
            />
          ))}
        </>
      )}
    </Page>
  );
}
