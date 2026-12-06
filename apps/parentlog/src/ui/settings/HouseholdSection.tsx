import { Text, View } from 'react-native';
import { MAX_GRACE_MINUTES } from '../../domain/index.ts';
import { ChildrenEditor } from '../ChildrenEditor';
import { Body, SectionLabel } from '../components';
import { Choice, Field, NumberStepper } from '../fields';
import { space, useLogTheme } from '../theme';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'NZD'] as const;

export interface HouseholdValues {
  readonly label: string;
  readonly kids: readonly string[];
  readonly grace: number;
  readonly share: string;
  readonly currency: string;
}

interface Props {
  readonly values: HouseholdValues;
  readonly onChange: (next: HouseholdValues) => void;
  readonly currencyLocked: boolean;
}

/** Other parent label, children, grace minutes, saved split and currency. */
export function HouseholdSection({ values, onChange, currencyLocked }: Props) {
  const { p } = useLogTheme();
  const set = <K extends keyof HouseholdValues>(key: K, value: HouseholdValues[K]) => onChange({ ...values, [key]: value });
  const options = CURRENCIES.includes(values.currency as (typeof CURRENCIES)[number]) ? [...CURRENCIES] : [values.currency, ...CURRENCIES];
  const labels = Object.fromEntries(options.map((c) => [c, c])) as Record<string, string>;
  return (
    <>
      <SectionLabel icon="family">People</SectionLabel>
      <Field label="Other parent" icon="person" value={values.label} onChangeText={(v) => set('label', v)} maxLength={30} autoCapitalize="words" placeholder="A name or label you choose" />
      <ChildrenEditor value={values.kids} onChange={(next) => set('kids', next)} />
      <SectionLabel icon="settings">Rules you set</SectionLabel>
      <NumberStepper
        label="Grace" value={values.grace} onChange={(v) => set('grace', v)} min={0} max={MAX_GRACE_MINUTES} step={5} unit="min"
        help="A handover this many minutes late or less reads as on time. 0 until you set it."
      />
      <Field
        label="Other parent share" icon="coins" value={values.share} onChangeText={(v) => set('share', v)} keyboardType="decimal-pad" maxLength={6}
        placeholder="Percent, set by you" help="Offered on each new expense. No share is assumed."
      />
      <Choice label="Currency" options={options} value={values.currency} labels={labels} onChange={(v) => !currencyLocked && set('currency', v)} />
      {currencyLocked ? (
        <View style={{ marginTop: -space.s, marginBottom: space.m }}>
          <Text style={{ color: p.muted, fontSize: 14 }}>The currency is fixed once expenses exist.</Text>
        </View>
      ) : null}
      <Body muted>Set these once; you can change them any time. Earlier entries keep the grace they were made with.</Body>
    </>
  );
}
