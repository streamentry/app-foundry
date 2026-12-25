import { View } from 'react-native';
import { Icon } from '@foundry/icons';
import { sayNo, sayYes } from '../services/nudger.ts';
import { DO, PROGRAMME } from '../strings.ts';
import { PlainButton } from '../ui/controls.tsx';
import { useInk } from '../ui/look.ts';
import { Say } from '../ui/Say.tsx';

/** Our own question, once, after there is a real programme. Only a yes lets the phone ask its own. */
export function NudgeAsk() {
  const ink = useInk();
  return (
    <View
      style={{
        marginTop: 20,
        padding: 14,
        gap: 12,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: ink.line,
        backgroundColor: ink.sheet,
      }}
    >
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Icon name="bell" size={22} color={ink.cue} />
        <Say style={{ flex: 1 }}>{PROGRAMME.nudgeAsk}</Say>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <PlainButton label={DO.yes} icon="check" shade="cue" onPress={() => void sayYes()} />
        <PlainButton label={DO.no} icon="close" shade="pencil" onPress={sayNo} />
      </View>
    </View>
  );
}
