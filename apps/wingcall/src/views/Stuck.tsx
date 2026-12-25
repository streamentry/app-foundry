import { View } from 'react-native';
import { Icon } from '@foundry/icons';
import { open, startOver, type Trouble } from '../state/store.ts';
import { DO, NOT_SAVED, START_OVER, STUCK } from '../strings.ts';
import { ask, tell } from '../ui/ask.ts';
import { CueButton, PlainButton } from '../ui/controls.tsx';
import { useInk, useSides } from '../ui/look.ts';
import { Say } from '../ui/Say.tsx';

export function Stuck({ trouble }: { trouble: Trouble }) {
  const ink = useInk();
  const [title, body] = STUCK[trouble];
  return (
    <View
      style={[
        useSides(),
        { flex: 1, justifyContent: 'center', gap: 16, backgroundColor: ink.page },
      ]}
    >
      <Icon name={trouble === 'newer' ? 'locked' : 'warning'} size={48} color={ink.wait} />
      <Say as="title" accessibilityRole="header">
        {title}
      </Say>
      <Say>{body}</Say>
      <CueButton label={DO.tryAgain} icon="restore" onPress={open} />
      {trouble === 'storage' ? (
        <PlainButton
          label={DO.startOver}
          icon="archive"
          shade="late"
          onPress={() =>
            ask(START_OVER.title, START_OVER.body, DO.startOver, () => {
              if (!startOver()) tell([title, NOT_SAVED.full]);
            })
          }
        />
      ) : null}
    </View>
  );
}
