import { router } from 'expo-router';
import { View } from 'react-native';
import { showAmount } from '../src/domain/money.ts';
import { crates } from '../src/domain/words.ts';
import { useBook } from '../src/store.ts';
import { Blank } from '../src/ui/Blank.tsx';
import { FormLine, StampButton } from '../src/ui/controls.tsx';
import { Rule, ScrollSheet } from '../src/ui/Paper.tsx';

export default function CrateTypes() {
  const { book, settings } = useBook();
  const add = (
    <StampButton label="Add crate type" icon="add" onPress={() => router.push('/type-edit')} />
  );
  if (book.types.length === 0) {
    return (
      <ScrollSheet>
        <Blank
          icon="box"
          line="No crate types yet"
          hint="Name what goes out: milk crate, bread tray, keg."
        >
          {add}
        </Blank>
      </ScrollSheet>
    );
  }
  return (
    <ScrollSheet>
      <View>
        <Rule />
        {[...book.types]
          .sort((a, b) => Number(a.retired) - Number(b.retired) || a.createdAt - b.createdAt)
          .map((t) => (
            <FormLine
              key={t.id}
              icon={t.retired ? 'archive' : 'box'}
              title={t.name}
              detail={
                [
                  t.retired ? 'Retired' : '',
                  t.owned === null ? '' : `${crates(t.owned)} owned`,
                  t.depositMinor === null
                    ? ''
                    : `${showAmount(t.depositMinor, settings.currency)} each`,
                ]
                  .filter((x) => x !== '')
                  .join(', ') || undefined
              }
              opens
              onPress={() => router.push({ pathname: '/type-edit', params: { id: t.id } })}
            />
          ))}
      </View>
      {add}
    </ScrollSheet>
  );
}
