import { I18nManager } from 'react-native';
import { reloadAppAsync } from 'expo';
import Storage from 'expo-sqlite/kv-store';
import { createTranslator, deviceLanguageTags, deviceRegion, isRightToLeft, pickLanguage } from '@foundry/i18n';
import { errorText as domainErrorText, renderMsg, type Msg } from '../domain/messages.ts';
import { en } from './en.ts';
import { isLanguageTag, LANGUAGE_TAGS, type LanguageTag } from './languages.ts';
import { LOADERS } from './loaders.ts';

export type MessageKey = keyof typeof en;

const LANGUAGE_KEY = 'coldhold.language';

/** The language chosen in Settings, or null to follow the device. Read synchronously so the first frame is translated. */
function readChoice(): LanguageTag | null {
  try {
    const saved = Storage.getItemSync(LANGUAGE_KEY);
    return saved && isLanguageTag(saved) ? saved : null;
  } catch {
    return null;
  }
}

const deviceLanguage = pickLanguage(deviceLanguageTags(), LANGUAGE_TAGS) as LanguageTag;
export const languageChoice = readChoice();
export const language: LanguageTag = languageChoice ?? deviceLanguage;
export const isRTL = isRightToLeft(language);
export const region = deviceRegion();

const i18n = createTranslator(en, language === 'en' ? null : LOADERS[language](), language);
export const t = i18n.t;
export const tn = i18n.tn;

/** Translates a domain message descriptor into the app language. */
export const text = (message: Msg): string => renderMsg(t, message);
/** Translates a thrown UserError; anything else gets the plain fallback sentence. */
export const errorText = (error: unknown, fallback: MessageKey): string => domainErrorText(t, error, fallback);

/** Layout direction for a choice; null goes back to following the device. Takes effect when the app reloads. */
function setDirection(choice: LanguageTag | null): void {
  const rtl = choice !== null && isRightToLeft(choice);
  I18nManager.allowRTL(choice === null || rtl);
  I18nManager.forceRTL(rtl);
}

/** Saves the language for this device (null follows the system) and reloads so every string and layout uses it. */
export async function chooseLanguage(choice: LanguageTag | null): Promise<void> {
  if (choice === null) Storage.removeItemSync(LANGUAGE_KEY);
  else Storage.setItemSync(LANGUAGE_KEY, choice);
  setDirection(choice);
  await reloadAppAsync('Language changed');
}
