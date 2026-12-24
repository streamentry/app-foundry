import { Alert, View } from 'react-native';
import { changePlaces, changePrefs } from '../src/keep/act.ts';
import { useBoard } from '../src/keep/store.ts';
import { isCoin, sayMoney, type Places } from '../src/logic/money.ts';
import { BUSINESS_LONGEST, CREDIT_CHOICES, WARN_CHOICES } from '../src/logic/prefs.ts';
import { visit } from '../src/links.ts';
import { Entry } from '../src/ui/Entry.tsx';
import { Page, Part } from '../src/ui/Page.tsx';
import { PickRow, RowButton } from '../src/ui/Press.tsx';
import { CopySettings, CountSettings } from '../src/views/DataSettings.tsx';
import { NudgeSettings } from '../src/views/NudgeSettings.tsx';

const inDays = (choices: readonly number[]) =>
  choices.map((n) => ({ value: n, label: `${n} days` }));

export default function SettingsPage() {
  const { prefs } = useBoard();
  return (
    <Page>
      <Part head="At risk" hint="A window that ends within this time puts its money at risk.">
        <PickRow
          label="Warning time"
          options={inDays(WARN_CHOICES)}
          chosen={prefs.warnDays}
          onPick={(warnDays) => changePrefs({ warnDays })}
        />
      </Part>
      <Part head="Waiting for a credit" hint="After this long, a missing credit is worth a look.">
        <PickRow
          label="Waiting time"
          options={inDays(CREDIT_CHOICES)}
          chosen={prefs.creditDays}
          onPick={(creditDays) => changePrefs({ creditDays })}
        />
      </Part>
      <NudgeSettings />
      <MoneySettings />
      <CopySettings />
      <Part
        head="Who sees what"
        hint="Coreturn adds up what you enter. It does not know what a supplier owes you, and it is not bookkeeping."
      >
        <CountSettings />
        <View>
          <RowButton
            icon="privacy"
            title="What stays private"
            detail="Coreturn privacy page"
            onPress={() => visit('privacy')}
          />
          <RowButton
            icon="info"
            title="Stuck at the counter?"
            detail="Questions, answers and our address"
            onPress={() => visit('help')}
          />
          <RowButton icon="document" title="Terms of use" onPress={() => visit('terms')} />
          <RowButton
            icon="shield"
            title="Privacy at RunLumi"
            detail="For all our apps"
            onPress={() => visit('runlumiPrivacy')}
          />
        </View>
      </Part>
    </Page>
  );
}

function MoneySettings() {
  const { prefs } = useBoard();
  const { symbol } = prefs.coin;
  const typeSymbol = (text: string): void => {
    const coin = { ...prefs.coin, symbol: text.trim() };
    // Digits and signs would make a sum unreadable, so they never get into the field.
    if (!isCoin(coin)) return;
    changePrefs({ coin });
  };
  const pickPlaces = (places: Places): void => {
    if (places !== prefs.coin.places && !changePlaces(places))
      Alert.alert('Still the same', 'Some charges would lose their cents or grow too large.');
  };
  return (
    <Part head="Money and name" hint="Changing the currency converts nothing.">
      <Entry
        label="Currency mark"
        icon="coins"
        value={symbol}
        onChange={typeSymbol}
        maxLength={4}
        autoCorrect={false}
      />
      <PickRow<Places>
        label="Digits after the point"
        options={[
          { value: 2, label: sayMoney(4500, { symbol, places: 2 }) },
          { value: 0, label: sayMoney(45, { symbol, places: 0 }) },
          { value: 3, label: sayMoney(45000, { symbol, places: 3 }) },
        ]}
        chosen={prefs.coin.places}
        onPick={pickPlaces}
      />
      <Entry
        label="Your business, on statements"
        icon="business"
        value={prefs.business}
        onChange={(business) => changePrefs({ business })}
        maxLength={BUSINESS_LONGEST}
        autoCapitalize="words"
      />
    </Part>
  );
}
