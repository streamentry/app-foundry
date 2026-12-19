import type { Strings } from '../types.ts';

const s: Strings = {
  category: {
    length: 'Duljina', mass: 'Masa', volume: 'Volumen', temperature: 'Temperatura', area: 'Površina', speed: 'Brzina',
    time: 'Vrijeme', data: 'Podaci', pressure: 'Tlak', energy: 'Energija', fuel: 'Potrošnja goriva',
  },
  unit: {
    mm: 'Milimetri', cm: 'Centimetri', m: 'Metri', km: 'Kilometri', in: 'Inči', ft: 'Stope', yd: 'Jardi',
    mi: 'Milje', nmi: 'Nautičke milje',
    mg: 'Miligrami', g: 'Grami', kg: 'Kilogrami', t: 'Metričke tone', oz: 'Unce', lb: 'Funte', st: 'Stone',
    tonUS: 'Američke tone',
    ml: 'Mililitri', l: 'Litre', m3: 'Kubični metri', tsp: 'Žličice (SAD)', tbsp: 'Žlice (SAD)',
    flozUS: 'Tekuće unce (SAD)', cupUS: 'Šalice (SAD)', cupMetric: 'Šalice (metričke)', ptUS: 'Pinte (SAD)', qtUS: 'Kvarti (SAD)',
    galUS: 'Galoni (SAD)', flozUK: 'Tekuće unce (UK)', ptUK: 'Pinte (UK)', galUK: 'Galoni (UK)',
    c: 'Celzijus', f: 'Fahrenheit', k: 'Kelvin',
    cm2: 'Kvadratni centimetri', m2: 'Kvadratni metri', km2: 'Kvadratni kilometri', ha: 'Hektari', in2: 'Kvadratni inči',
    ft2: 'Kvadratne stope', yd2: 'Kvadratni jardi', ac: 'Akri', mi2: 'Kvadratne milje',
    mps: 'Metri u sekundi', kmh: 'Kilometri na sat', mph: 'Milje na sat', kn: 'Čvorovi', fps: 'Stope u sekundi',
    ms: 'Milisekunde', s: 'Sekunde', min: 'Minute', h: 'Sati', d: 'Dani', wk: 'Tjedni',
    bit: 'Bitovi', byte: 'Bajtovi', kb: 'Kilobajti', mb: 'Megabajti', gb: 'Gigabajti', tb: 'Terabajti', kib: 'Kibibajti',
    mib: 'Mebibajti', gib: 'Gibibajti', tib: 'Tebibajti',
    pa: 'Paskali', kpa: 'Kilopaskali', bar: 'Bari', psi: 'Funte po kvadratnom inču', atm: 'Atmosfere',
    mmhg: 'Milimetri žive', inhg: 'Inči žive',
    j: 'Džuli', kj: 'Kilodžuli', cal: 'Kalorije', kcal: 'Kilokalorije', wh: 'Vat-sati', kwh: 'Kilovat-sati',
    btu: 'Britanske toplinske jedinice',
    l100km: 'Litre na 100 km', kml: 'Kilometri po litri', mpgUS: 'Milje po galonu (SAD)', mpgUK: 'Milje po galonu (UK)',
  },
  categories: 'Kategorije jedinica',
  openSettings: 'Postavke',
  from: 'Iz',
  to: 'U',
  plateSpoken: (side, unitName, value) => `${side}, ${unitName}, ${value}`,
  changeUnit: 'Dvaput dodirnite za odabir jedinice.',
  swap: 'Zamijeni jedinice',
  allUnits: 'Sve jedinice',
  ladderRow: (unitName, value, selected) => `${unitName}, ${value}${selected ? ', odabrano' : ''}`,
  useAsTarget: 'Dvaput dodirnite za pretvorbu u ovu jedinicu.',
  noValue: 'Za nulu nema vrijednosti',
  belowAbsoluteZero: 'Ispod apsolutne nule',
  keypad: 'Tipkovnica',
  decimalKey: 'Decimalni zarez',
  doubleZero: 'Dvostruka nula',
  signKey: 'Plus ili minus',
  backKey: 'Izbriši zadnju znamenku',
  clearKey: 'Očisti',
  chooseFrom: 'Pretvori iz',
  chooseTo: 'Pretvori u',
  done: 'Gotovo',
  settingsTitle: 'Postavke',
  precision: 'Preciznost',
  digits: (n) => {
    const m10 = n % 10;
    const m100 = n % 100;
    const word = m10 === 1 && m100 !== 11 ? 'znamenka' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'znamenke' : 'znamenki';
    return `${n} ${word}`;
  },
  precisionHint: 'Značajne znamenke u rezultatima.',
  about: 'O aplikaciji',
  privacy: 'Privatnost',
  support: 'Podrška',
  terms: 'Uvjeti korištenja',
  footer: 'Bez oglasa i računa. Radi izvan mreže. Ono što upišeš ostaje na ovom uređaju.',
  noCurrency: 'Valute nisu uključene: tečajevi trebaju internet.',
};

export default s;
