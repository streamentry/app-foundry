import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { Row, Screen } from '../src/ui/components';
import { space, useLogTheme } from '../src/ui/theme';

const CHOICES: readonly { readonly icon: IconName; readonly title: string; readonly subtitle: string; readonly href: Href }[] = [
  { icon: 'swap', title: 'Handover', subtitle: 'Time, place and outcome', href: '/handover-form' },
  { icon: 'warning', title: 'Incident', subtitle: 'Facts: who, what, when', href: '/incident-form' },
  { icon: 'receipt', title: 'Expense', subtitle: 'Amount, payer and share', href: '/expense-form' },
  { icon: 'note', title: 'Note', subtitle: 'A short dated note', href: '/note-form' },
];

/** The three-way picker (plus Note). Opens the matching form in place of this sheet. */
export default function LogPicker() {
  const { p } = useLogTheme();
  return (
    <Screen>
      <View style={{ marginTop: -space.m }}>
        {CHOICES.map((c) => (
          <Row
            key={c.title} icon={c.icon} title={c.title} subtitle={c.subtitle} accessibilityLabel={`Log a ${c.title.toLowerCase()}`}
            onPress={() => router.replace(c.href)} trailing={<Icon name="chevronRight" size={18} color={p.muted} />}
          />
        ))}
      </View>
    </Screen>
  );
}
