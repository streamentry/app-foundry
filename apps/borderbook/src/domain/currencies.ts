/** ISO 4217 codes and their minor-unit exponents (digits after the decimal point). */
const CODES = (
  'AED AFN ALL AMD ANG AOA ARS AUD AWG AZN BAM BBD BDT BGN BHD BIF BMD BND BOB BRL BSD BTN BWP BYN BZD CAD CDF CHF CLP CNY '
  + 'COP CRC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR FJD FKP GBP GEL GHS GIP GMD GNF GTQ GYD HKD HNL HTG HUF IDR ILS INR '
  + 'IQD IRR ISK JMD JOD JPY KES KGS KHR KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR '
  + 'MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD '
  + 'SHP SLE SOS SRD SSP STN SVC SYP SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX USD UYU UZS VES VND VUV WST XAF XCD XOF '
  + 'XPF YER ZAR ZMW ZWG'
).split(' ');

const ZERO = new Set('BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX VND VUV XAF XOF XPF'.split(' '));
const THREE = new Set('BHD IQD JOD KWD LYD OMR TND'.split(' '));
const CURRENCY_SET: ReadonlySet<string> = new Set(CODES);

export const CURRENCY_CODES: readonly string[] = CODES;

export const isCurrencyCode = (code: string): boolean => CURRENCY_SET.has(code);

export function assertCurrency(code: string): string {
  if (!CURRENCY_SET.has(code)) throw new RangeError('Enter a 3-letter currency code such as USD or EUR');
  return code;
}

/** Digits after the decimal point for the currency's minor unit (JPY 0, USD 2, KWD 3). */
export function currencyExponent(code: string): 0 | 2 | 3 {
  return ZERO.has(code) ? 0 : THREE.has(code) ? 3 : 2;
}
