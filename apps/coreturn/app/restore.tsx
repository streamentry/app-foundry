import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { Icon, type IconName } from '@foundry/icons';
import { takeBackup } from '../src/keep/act.ts';
import { heldCandidate, holdCandidate } from '../src/keep/candidate.ts';
import { useBoard } from '../src/keep/store.ts';
import { boardSums } from '../src/logic/board.ts';
import { dayOf, fullDay, type Day } from '../src/logic/day.ts';
import { sayMoney } from '../src/logic/money.ts';
import type { Prefs } from '../src/logic/prefs.ts';
import type { Shop } from '../src/logic/shop.ts';
import { sayCores } from '../src/logic/words.ts';
import { Page } from '../src/ui/Page.tsx';
import { PushButton } from '../src/ui/Press.tsx';
import { usePaint, useToday } from '../src/ui/style.ts';
import { Txt } from '../src/ui/Txt.tsx';
import { Gone } from '../src/views/Gone.tsx';

/** Two boards, one above the other: the one that goes and the one that comes. Only the button swaps them. */
export default function RestorePage() {
  const { shop, prefs } = useBoard();
  const track = useTrack();
  const today = useToday();
  const [backup] = useState(heldCandidate);
  const done = useRef(false);
  useEffect(() => () => holdCandidate(null), []);
  if (backup === null) return <Gone />;

  const swap = (): void => {
    if (done.current || !takeBackup(backup)) return;
    done.current = true;
    track('feature_used', { feature: 'backup_restored' });
    router.dismissTo('/');
  };
  return (
    <Page
      foot={
        <PushButton
          label="Use the backup"
          icon="swapVertical"
          look="hazard"
          wide
          spoken="Replace the board on this phone with the backup"
          onPress={swap}
        />
      }
    >
      <BoardCard
        icon="delete"
        head="Goes: the board on this phone"
        shop={shop}
        prefs={prefs}
        today={today}
      />
      <BoardCard
        icon="restore"
        head={`Comes: the backup of ${fullDay(dayOf(new Date(backup.savedAt)))}`}
        shop={backup.shop}
        prefs={backup.prefs}
        today={today}
      />
      <Txt>
        Settings come from the backup too. What goes cannot be brought back, unless you made a file
        of it.
      </Txt>
    </Page>
  );
}

function BoardCard({
  icon,
  head,
  shop,
  prefs,
  today,
}: {
  icon: IconName;
  head: string;
  shop: Shop;
  prefs: Prefs;
  today: Day;
}) {
  const paint = usePaint();
  const { out } = boardSums(shop, today, prefs.warnDays);
  const closed = shop.cores.filter((core) => core.end !== null).length;
  return (
    <View accessible style={{ gap: 6, padding: 16, backgroundColor: paint.slab, borderRadius: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name={icon} size={19} weight="semibold" color={paint.onslab} />
        <Txt kind="strong" tone="onslab" style={{ flex: 1 }}>
          {head}
        </Txt>
      </View>
      <Txt kind="figure" tone="hazard">
        {sayMoney(out, prefs.coin)} out
      </Txt>
      <Txt tone="slabdim">
        {sayCores(shop.cores.length - closed)} open, {closed} closed, {shop.suppliers.length}{' '}
        {shop.suppliers.length === 1 ? 'supplier' : 'suppliers'}
      </Txt>
    </View>
  );
}
