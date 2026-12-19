import type { CategoryId, UnitId } from '../units.ts';

/**
 * Every user-facing string in Swapscale. Each locale file implements all of it, so a missing string is a type error.
 * Unit symbols (cm, lb, °C) are international and live in `units.ts`; only unit and category names are translated.
 * Unit names are list labels in the form a unit picker uses ("Centimetres", "Pounds"), never inflected by number:
 * the app always shows them as "name: value" or beside a symbol, so no plural rules are needed for them.
 * Numbers use Western digits 0–9 in every language, with the device's own decimal and group marks.
 */
export interface Strings {
  /** Category names on the rail and in headings ("Length", "Temperature"). One or two short words. */
  category: Readonly<Record<CategoryId, string>>;
  /** Unit names as list labels ("Centimetres", "US cups", "Litres per 100 km"). */
  unit: Readonly<Record<UnitId, string>>;

  // Converter screen
  /** Spoken category chip: "Length, selected" is built by the screen; this is the rail's spoken name: "Unit categories". */
  categories: string;
  openSettings: string; // icon button, spoken: "Settings"
  from: string; // plate caption, one short word: "From"
  to: string; // plate caption, one short word: "To"
  /** Spoken plate: "From, Centimetres, 12.5" / "To, Inches, 4.92126". Values arrive already formatted. */
  plateSpoken: (side: string, unitName: string, value: string) => string;
  changeUnit: string; // spoken hint on a plate: "Double-tap to choose a unit."
  swap: string; // icon button, spoken: "Swap units"
  /** Heading over the list of every unit's value: "All units". */
  allUnits: string;
  /** Spoken ladder row: "Feet, 3.28084" plus ", selected" when it is the current To unit (selected = true). */
  ladderRow: (unitName: string, value: string, selected: boolean) => string;
  useAsTarget: string; // spoken hint on a ladder row: "Double-tap to convert to this unit."
  /** Shown instead of a number when there is no conversion (0 L/100 km has no mpg): one short line. */
  noValue: string; // "No value for zero"
  /** Status line with a warning symbol when a temperature is below absolute zero. */
  belowAbsoluteZero: string; // "Below absolute zero"

  // Keypad (spoken names; the digit keys speak their digit)
  keypad: string; // "Keypad"
  decimalKey: string; // "Decimal point"
  doubleZero: string; // "Double zero"
  signKey: string; // "Plus or minus"
  backKey: string; // "Delete last digit"
  clearKey: string; // "Clear"

  // Unit picker
  chooseFrom: string; // sheet title: "Convert from"
  chooseTo: string; // sheet title: "Convert to"
  done: string; // close button, spoken: "Done"

  // Settings
  settingsTitle: string; // "Settings"
  precision: string; // section header "Precision"
  /** Segment label for a significant-digit count: "4 digits". */
  digits: (n: number) => string;
  precisionHint: string; // one line: "Significant digits shown in results."
  about: string; // section header "About"
  privacy: string; // "Privacy"
  support: string; // "Support"
  terms: string; // "Terms of Use"
  footer: string; // "No ads, no account. Works offline. What you enter stays on this device."
  /** One line under the footer: "Currency is not included: rates need the internet." */
  noCurrency: string;
}
