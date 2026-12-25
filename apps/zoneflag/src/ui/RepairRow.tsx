import { Alert } from 'react-native';
import { Icon } from '@foundry/icons';
import { useKept } from '../keep/store.ts';
import { change } from '../phone/act.ts';
import { removeRepair } from '../yard/change.ts';
import { sayCost } from '../yard/cost.ts';
import { sayDay } from '../yard/day.ts';
import { aboutLine, TROUBLE_WORDS } from '../yard/say.ts';
import type { Repair } from '../yard/types.ts';
import { useLook } from './look.ts';
import { IconButton, Row } from './press.tsx';

/** By day; repairs of one day with the last one written down on top. */
export const newestFirst = (repairs: readonly Repair[]): readonly Repair[] =>
  [...repairs].reverse().sort((a, b) => b.on.localeCompare(a.on));

/** One line of the log. `about` says which head or part, where that is not clear from the page. */
export function RepairRow({ repair, about }: { repair: Repair; about: boolean }) {
  const look = useLook();
  const { yard } = useKept();
  const { closed, cost } = repair;
  const under = [
    sayDay(repair.on),
    about ? aboutLine(yard, repair.about) : '',
    repair.part,
    cost === null ? '' : `cost ${sayCost(cost)}`,
    closed === null ? '' : `was ${TROUBLE_WORDS[closed]}`,
  ].filter((w) => w !== '');
  const remove = (): void =>
    Alert.alert('Delete this repair?', `"${repair.did}". This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => void change((y) => removeRepair(y, repair.id)),
      },
    ]);
  return (
    <Row
      lead={
        <Icon
          name={closed === null ? 'wrench' : 'done'}
          size={22}
          color={closed === null ? look.press : look.fine}
        />
      }
      title={repair.did}
      under={under.join(', ')}
      end={<IconButton icon="delete" label={`Delete repair: ${repair.did}`} onPress={remove} />}
    />
  );
}
