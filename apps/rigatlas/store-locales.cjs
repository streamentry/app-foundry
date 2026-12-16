// Translated App Store listings for RigAtlas, loaded by store.config.js. Written natively (not word for word) on
// 2026-12-17 from the English listing, for the main RV, motorhome and caravan markets. The app itself is in English,
// and every non-English description says so; button names the user taps are left in English. Same claims as English:
// a record keeper; intervals come only from the owner; no manufacturer schedules, no roadworthiness or safety claims.
// RigAtlas is a paid-tier app (top-5 cohort), so each locale carries its own translation of the subscription terms
// with the same prices and links (scripts/apple-store-metadata.cjs refuses a locale without them).

const EULA = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
const PRIVACY = 'https://runlumi.app/apps/rigatlas/privacy/';

const terms = (body, termsLabel, privacyLabel) => [body, `${termsLabel}: ${EULA}`, `${privacyLabel}: ${PRIVACY}`].join('\n');

const englishTerms = terms(
  'RigAtlas Pro is an optional auto-renewable subscription: $1.99 per month or $19.99 per year (or the local equivalent shown in the app). Payment is charged to your Apple Account and renews automatically unless cancelled at least 24 hours before the end of the current period. Manage or cancel in your App Store account settings.',
  'Terms of Use',
  'Privacy',
);

const englishNotes = [
  '• Log service shows when the component comes due next, before you save.',
  '• Each Next due line has a bar showing how much of your interval is used.',
  '• Before a restore, RigAtlas says when the backup was made and how many more records this device holds.',
  '• VoiceOver and TalkBack announce meter warnings as you type and confirm each save.',
].join('\n');

/** British and Australian English: motorhome, caravan, tyres, winterise. */
function commonwealth() {
  return {
    title: 'Motorhome Service: RigAtlas',
    subtitle: 'Maintenance log & checklists',
    promoText: 'Service intervals by months, miles or generator hours, odometer readings and your own winterising checklists, all on your phone.',
    keywords: ['caravan', 'campervan', 'camper', 'fifth wheel', 'generator hours', 'winterise', 'mileage', 'tyres', 'van', 'tracker'],
    description: [
      'RigAtlas keeps the service record for your motorhome, caravan, fifth wheel or campervan — on your phone, with no account.',
      '',
      '• Set your own intervals for each component in months, miles or kilometres, and generator or engine hours — RigAtlas shows whichever comes due first',
      '• Log every service with the date, odometer and hour readings, garage or DIY, cost and the manual page you followed',
      '• Keep odometer and generator-hour readings in one place; RigAtlas checks before a meter goes backwards',
      '• Write your own de-winterising and winterising checklists, with optional starter items you can edit',
      '',
      'RigAtlas Pro adds more vehicles, date reminders, CSV export and backup & restore.',
      '',
      'RigAtlas is a record keeper. Intervals come from you and your manuals; it does not provide manufacturer schedules, read manuals, or certify that a vehicle is roadworthy or safe.',
    ].join('\n'),
    releaseNotes: englishNotes,
    subscriptionTerms: englishTerms,
  };
}

module.exports = {
  'en-GB': commonwealth(),
  'en-AU': commonwealth(),

  'en-CA': {
    title: 'RV Maintenance: RigAtlas',
    subtitle: 'Motorhome service & checklists',
    promoText: 'Service intervals by months, kilometres or generator hours, odometer readings and your own winterizing checklists, all on your phone.',
    keywords: ['camper', 'travel trailer', 'fifth wheel', 'van', 'generator hours', 'winterize', 'odometer', 'log', 'tracker', 'tires'],
    description: [
      'RigAtlas keeps the service record for your motorhome, travel trailer, fifth wheel or camper van — on your phone, with no account.',
      '',
      '• Set your own intervals for each component in months, kilometres or miles, and generator or engine hours — RigAtlas shows whichever comes due first',
      '• Log every service with the date, odometer and hour readings, shop or DIY, cost and the manual page you followed',
      '• Keep odometer and generator-hour readings in one place; RigAtlas checks before a meter goes backwards',
      '• Write your own de-winterize and winterize checklists, with optional starter items you can edit',
      '',
      'RigAtlas Pro adds more rigs, date reminders, CSV export and backup & restore.',
      '',
      'RigAtlas is a record keeper. Intervals come from you and your manuals; it does not provide manufacturer schedules, read manuals, or certify that a rig is roadworthy or safe.',
    ].join('\n'),
    releaseNotes: englishNotes,
    subscriptionTerms: englishTerms,
  },

  'de-DE': {
    title: 'Wohnmobil-Wartung: RigAtlas',
    subtitle: 'Serviceheft & Checklisten',
    promoText: 'Wartung nach Monaten, Kilometern oder Generatorstunden, Kilometerstände und deine eigenen Checklisten fürs Einwintern – alles auf dem Handy.',
    keywords: ['wohnwagen', 'camper', 'kastenwagen', 'generator', 'betriebsstunden', 'kilometerstand', 'einwintern', 'reifen', 'ölwechsel'],
    description: [
      'RigAtlas führt das Serviceheft für dein Wohnmobil, deinen Wohnwagen oder Campervan – auf deinem Handy, ohne Konto.',
      '',
      '• Lege für jedes Bauteil eigene Intervalle fest: Monate, Kilometer oder Meilen und Generator- oder Motorstunden. RigAtlas zeigt, was zuerst fällig ist.',
      '• Erfasse jede Wartung mit Datum, Kilometer- und Stundenstand, Werkstatt oder selbst, Kosten und der Handbuchseite, nach der du gearbeitet hast.',
      '• Kilometer- und Generatorstunden an einem Ort; RigAtlas fragt nach, bevor ein Zählerstand zurückgeht.',
      '• Schreibe deine eigenen Checklisten zum Ein- und Auswintern, mit optionalen Startpunkten, die du bearbeiten kannst.',
      '',
      'RigAtlas Pro bietet weitere Fahrzeuge, Erinnerungen zu Terminen, CSV-Export sowie Sicherung und Wiederherstellung.',
      '',
      'RigAtlas ist ein Verzeichnis. Die Intervalle stammen von dir und deinen Handbüchern; die App liefert keine Herstellerpläne, liest keine Handbücher und bestätigt nicht, dass ein Fahrzeug verkehrssicher oder sicher ist. Die App ist auf Englisch.',
    ].join('\n'),
    releaseNotes: [
      '• Wartung erfassen zeigt schon vor dem Speichern, wann das Bauteil als Nächstes fällig ist.',
      '• Jede Fälligkeitszeile hat einen Balken, der zeigt, wie viel deines Intervalls verbraucht ist.',
      '• Vor dem Wiederherstellen nennt RigAtlas das Datum der Sicherung und wie viele Einträge mehr dieses Gerät enthält.',
      '• VoiceOver und TalkBack melden Zählerwarnungen beim Tippen und bestätigen jedes Speichern.',
    ].join('\n'),
    subscriptionTerms: terms(
      'RigAtlas Pro ist ein optionales, sich automatisch verlängerndes Abonnement: $1.99 pro Monat oder $19.99 pro Jahr (oder der in der App angezeigte lokale Gegenwert). Die Zahlung wird deinem Apple Account belastet und verlängert sich automatisch, sofern du nicht mindestens 24 Stunden vor Ende des laufenden Zeitraums kündigst. Verwalten oder kündigen kannst du in den Einstellungen deines App Store-Kontos.',
      'Nutzungsbedingungen',
      'Datenschutz',
    ),
  },

  'fr-FR': {
    title: 'Camping-car : RigAtlas',
    subtitle: 'Carnet d’entretien et listes',
    promoText: 'Entretien aux mois, aux kilomètres ou aux heures du groupe électrogène, relevés de compteur et vos listes d’hivernage, sur votre téléphone.',
    keywords: ['caravane', 'fourgon aménagé', 'van', 'groupe électrogène', 'heures', 'kilométrage', 'hivernage', 'pneus', 'vidange'],
    description: [
      'RigAtlas tient le carnet d’entretien de votre camping-car, caravane ou fourgon aménagé — sur votre téléphone, sans compte.',
      '',
      '• Fixez vos propres intervalles pour chaque élément en mois, kilomètres ou miles, et en heures du groupe électrogène ou du moteur — RigAtlas affiche la première échéance atteinte',
      '• Notez chaque entretien avec la date, les relevés de compteur et d’heures, garage ou vous-même, le coût et la page du manuel suivie',
      '• Gardez les relevés du compteur et du groupe au même endroit ; RigAtlas vous demande confirmation avant qu’un compteur ne recule',
      '• Rédigez vos propres listes de mise en hivernage et de remise en route, avec des éléments de départ facultatifs et modifiables',
      '',
      'RigAtlas Pro ajoute d’autres véhicules, des rappels de dates, l’export CSV ainsi que la sauvegarde et la restauration.',
      '',
      'RigAtlas est un carnet d’enregistrement. Les intervalles viennent de vous et de vos manuels ; l’app ne fournit pas de plans constructeur, ne lit pas les manuels et ne certifie pas qu’un véhicule est en état de rouler ou sûr. L’app est en anglais.',
    ].join('\n'),
    releaseNotes: [
      '• La saisie d’un entretien indique la prochaine échéance avant l’enregistrement.',
      '• Chaque ligne d’échéance a une barre qui montre la part de l’intervalle déjà utilisée.',
      '• Avant une restauration, RigAtlas indique la date de la sauvegarde et combien d’enregistrements en plus contient cet appareil.',
      '• VoiceOver et TalkBack annoncent les alertes de compteur pendant la saisie et confirment chaque enregistrement.',
    ].join('\n'),
    subscriptionTerms: terms(
      'RigAtlas Pro est un abonnement facultatif à renouvellement automatique : $1.99 par mois ou $19.99 par an (ou l’équivalent local affiché dans l’app). Le paiement est débité de votre compte Apple et se renouvelle automatiquement, sauf résiliation au moins 24 heures avant la fin de la période en cours. Gérez ou résiliez l’abonnement dans les réglages de votre compte App Store.',
      'Conditions d’utilisation ',
      'Confidentialité ',
    ),
  },

  'fr-CA': {
    title: 'Entretien de VR : RigAtlas',
    subtitle: 'Carnet de service et listes',
    promoText: 'Entretien aux mois, aux kilomètres ou aux heures de la génératrice, relevés d’odomètre et vos listes d’hivernisation, sur votre téléphone.',
    keywords: ['roulotte', 'caravane à sellette', 'autocaravane', 'camping-car', 'génératrice', 'odomètre', 'hivernisation', 'pneus'],
    description: [
      'RigAtlas tient le carnet d’entretien de votre autocaravane, roulotte, caravane à sellette ou fourgonnette aménagée — sur votre téléphone, sans compte.',
      '',
      '• Fixez vos propres intervalles pour chaque composant en mois, kilomètres ou milles, et en heures de génératrice ou de moteur — RigAtlas affiche la première échéance atteinte',
      '• Notez chaque entretien avec la date, les relevés d’odomètre et d’heures, garage ou vous-même, le coût et la page du manuel suivie',
      '• Gardez les relevés d’odomètre et de génératrice au même endroit; RigAtlas vous demande confirmation avant qu’un compteur ne recule',
      '• Rédigez vos propres listes d’hivernisation et de déshivernisation, avec des éléments de départ facultatifs et modifiables',
      '',
      'RigAtlas Pro ajoute d’autres VR, des rappels de dates, l’exportation CSV ainsi que la sauvegarde et la restauration.',
      '',
      'RigAtlas est un carnet d’enregistrement. Les intervalles viennent de vous et de vos manuels; l’app ne fournit pas de calendriers du fabricant, ne lit pas les manuels et ne certifie pas qu’un VR est en état de rouler ou sécuritaire. L’app est en anglais.',
    ].join('\n'),
    releaseNotes: [
      '• La saisie d’un entretien indique la prochaine échéance avant l’enregistrement.',
      '• Chaque ligne d’échéance a une barre qui montre la part de l’intervalle déjà utilisée.',
      '• Avant une restauration, RigAtlas indique la date de la sauvegarde et combien d’enregistrements de plus contient cet appareil.',
      '• VoiceOver et TalkBack annoncent les alertes de compteur pendant la saisie et confirment chaque enregistrement.',
    ].join('\n'),
    subscriptionTerms: terms(
      'RigAtlas Pro est un abonnement facultatif à renouvellement automatique : $1.99 par mois ou $19.99 par année (ou l’équivalent local affiché dans l’app). Le paiement est porté à votre compte Apple et se renouvelle automatiquement, sauf annulation au moins 24 heures avant la fin de la période en cours. Gérez ou annulez l’abonnement dans les réglages de votre compte App Store.',
      'Conditions d’utilisation ',
      'Confidentialité ',
    ),
  },

  'nl-NL': {
    title: 'Camper onderhoud: RigAtlas',
    subtitle: 'Servicelogboek & checklists',
    promoText: 'Onderhoud per maanden, kilometers of aggregaaturen, kilometerstanden en je eigen checklists om winterklaar te maken, allemaal op je telefoon.',
    keywords: ['caravan', 'kampeerauto', 'buscamper', 'aggregaat', 'draaiuren', 'kilometerstand', 'winterklaar', 'banden', 'olie'],
    description: [
      'RigAtlas houdt het onderhoudsboekje bij van je camper, caravan of buscamper — op je telefoon, zonder account.',
      '',
      '• Stel voor elk onderdeel je eigen intervallen in: maanden, kilometers of mijlen, en aggregaat- of motoruren. RigAtlas toont wat het eerst aan de beurt is',
      '• Leg elke onderhoudsbeurt vast met datum, kilometer- en urenstand, garage of zelf, kosten en de handleidingpagina die je volgde',
      '• Kilometer- en aggregaatstanden op één plek; RigAtlas vraagt het eerst als een teller zou teruglopen',
      '• Schrijf je eigen checklists voor winterklaar en zomerklaar maken, met optionele startpunten die je kunt aanpassen',
      '',
      'RigAtlas Pro voegt meer voertuigen, herinneringen bij datums, CSV-export en back-up en herstel toe.',
      '',
      'RigAtlas is een register. De intervallen komen van jou en je handleidingen; de app geeft geen fabrieksschema’s, leest geen handleidingen en verklaart niet dat een voertuig rijwaardig of veilig is. De app is in het Engels.',
    ].join('\n'),
    releaseNotes: [
      '• Bij onderhoud vastleggen zie je vóór het opslaan wanneer het onderdeel weer aan de beurt is.',
      '• Elke regel bij Volgende beurt heeft een balk die laat zien hoeveel van je interval al op is.',
      '• Voor een herstel vertelt RigAtlas wanneer de back-up is gemaakt en hoeveel records dit apparaat meer heeft.',
      '• VoiceOver en TalkBack melden tellerwaarschuwingen tijdens het typen en bevestigen elke opslag.',
    ].join('\n'),
    subscriptionTerms: terms(
      'RigAtlas Pro is een optioneel, automatisch verlengend abonnement: $1.99 per maand of $19.99 per jaar (of het lokale bedrag dat de app toont). De betaling wordt via je Apple Account afgeschreven en automatisch verlengd, tenzij je ten minste 24 uur voor het einde van de lopende periode opzegt. Beheer of annuleer in de instellingen van je App Store-account.',
      'Gebruiksvoorwaarden',
      'Privacy',
    ),
  },

  it: {
    title: 'Manutenzione camper: RigAtlas',
    subtitle: 'Registro tagliandi e checklist',
    promoText: 'Interventi a mesi, chilometri od ore del generatore, letture del contachilometri e le tue checklist per il rimessaggio, tutto sul telefono.',
    keywords: ['roulotte', 'caravan', 'autocaravan', 'furgone', 'generatore', 'ore motore', 'chilometri', 'rimessaggio', 'gomme'],
    description: [
      'RigAtlas tiene il registro di manutenzione del tuo camper, della roulotte o del furgone camperizzato — sul telefono, senza account.',
      '',
      '• Imposta i tuoi intervalli per ogni componente in mesi, chilometri o miglia e ore del generatore o del motore: RigAtlas mostra la prima scadenza',
      '• Registra ogni intervento con data, contachilometri e ore, officina o fai da te, costo e la pagina del manuale che hai seguito',
      '• Letture di contachilometri e generatore in un unico posto; RigAtlas chiede conferma prima che un contatore torni indietro',
      '• Scrivi le tue checklist per il rimessaggio invernale e la ripartenza, con voci iniziali facoltative e modificabili',
      '',
      'RigAtlas Pro aggiunge altri veicoli, promemoria per le date, esportazione CSV, backup e ripristino.',
      '',
      'RigAtlas è un registro. Gli intervalli vengono da te e dai tuoi manuali; l’app non fornisce piani del costruttore, non legge i manuali e non certifica che un veicolo sia idoneo alla circolazione o sicuro. L’app è in inglese.',
    ].join('\n'),
    releaseNotes: [
      '• Registrando un intervento vedi la prossima scadenza prima di salvare.',
      '• Ogni riga di scadenza ha una barra che mostra quanto dell’intervallo è già trascorso.',
      '• Prima di un ripristino, RigAtlas indica la data del backup e quanti record in più ha questo dispositivo.',
      '• VoiceOver e TalkBack annunciano gli avvisi del contatore mentre scrivi e confermano ogni salvataggio.',
    ].join('\n'),
    subscriptionTerms: terms(
      'RigAtlas Pro è un abbonamento facoltativo a rinnovo automatico: $1.99 al mese o $19.99 all’anno (o l’equivalente locale mostrato nell’app). Il pagamento viene addebitato sul tuo Apple Account e si rinnova automaticamente, a meno che non venga annullato almeno 24 ore prima della fine del periodo in corso. Gestisci o annulla nelle impostazioni del tuo account App Store.',
      'Condizioni d’uso',
      'Privacy',
    ),
  },

  'es-ES': {
    title: 'Autocaravana: RigAtlas',
    subtitle: 'Mantenimiento y listas',
    promoText: 'Revisiones por meses, kilómetros u horas del generador, lecturas del cuentakilómetros y tus listas de invernaje, todo en tu teléfono.',
    keywords: ['caravana', 'camper', 'furgoneta camper', 'generador', 'horas motor', 'kilometraje', 'invernaje', 'neumáticos'],
    description: [
      'RigAtlas lleva el historial de mantenimiento de tu autocaravana, caravana o furgoneta camper — en tu teléfono, sin cuenta.',
      '',
      '• Fija tus propios intervalos para cada componente en meses, kilómetros o millas y horas del generador o del motor: RigAtlas muestra lo que vence primero',
      '• Registra cada revisión con fecha, lecturas de kilómetros y horas, taller o por tu cuenta, coste y la página del manual que seguiste',
      '• Lecturas del cuentakilómetros y del generador en un solo sitio; RigAtlas pregunta antes de que un contador retroceda',
      '• Escribe tus propias listas para el invernaje y la puesta en marcha, con elementos iniciales opcionales que puedes editar',
      '',
      'RigAtlas Pro añade más vehículos, recordatorios de fechas, exportación CSV y copia de seguridad y restauración.',
      '',
      'RigAtlas es un registro. Los intervalos los pones tú a partir de tus manuales; la app no ofrece planes del fabricante, no lee manuales ni certifica que un vehículo sea apto para circular o seguro. La app está en inglés.',
    ].join('\n'),
    releaseNotes: [
      '• Al registrar una revisión ves cuándo vuelve a tocar antes de guardar.',
      '• Cada línea de vencimiento tiene una barra que muestra cuánto del intervalo se ha usado.',
      '• Antes de restaurar, RigAtlas indica cuándo se hizo la copia y cuántos registros más tiene este dispositivo.',
      '• VoiceOver y TalkBack avisan de las alertas del contador mientras escribes y confirman cada guardado.',
    ].join('\n'),
    subscriptionTerms: terms(
      'RigAtlas Pro es una suscripción opcional de renovación automática: $1.99 al mes o $19.99 al año (o el equivalente local que muestra la app). El pago se carga en tu cuenta de Apple y se renueva automáticamente salvo que la canceles al menos 24 horas antes del final del periodo en curso. Gestiónala o cancélala en los ajustes de tu cuenta del App Store.',
      'Condiciones de uso',
      'Privacidad',
    ),
  },

  sv: {
    title: 'Husbil service: RigAtlas',
    subtitle: 'Servicelogg och checklistor',
    promoText: 'Service efter månader, mil eller generatortimmar, mätarställningar och dina egna checklistor inför vintern, allt i telefonen.',
    keywords: ['husvagn', 'campervan', 'camper', 'generator', 'motortimmar', 'mätarställning', 'vinterförvaring', 'däck', 'oljebyte'],
    description: [
      'RigAtlas för servicejournalen för din husbil, husvagn eller campervan — i telefonen, utan konto.',
      '',
      '• Ange egna intervall för varje del i månader, kilometer eller miles och generator- eller motortimmar – RigAtlas visar det som infaller först',
      '• Logga varje service med datum, mätar- och timställning, verkstad eller själv, kostnad och sidan i manualen du följde',
      '• Mätar- och generatorställningar på ett ställe; RigAtlas frågar innan en mätare går bakåt',
      '• Skriv dina egna checklistor inför vinterförvaring och vårstart, med valfria startpunkter som du kan ändra',
      '',
      'RigAtlas Pro lägger till fler fordon, påminnelser om datum, CSV-export samt säkerhetskopiering och återställning.',
      '',
      'RigAtlas är en journal. Intervallen kommer från dig och dina manualer; appen ger inga tillverkarscheman, läser inga manualer och intygar inte att ett fordon är trafiksäkert eller säkert. Appen är på engelska.',
    ].join('\n'),
    releaseNotes: [
      '• När du loggar service ser du när delen är tur nästa gång, innan du sparar.',
      '• Varje rad under Nästa service har en stapel som visar hur mycket av intervallet som har gått.',
      '• Före en återställning berättar RigAtlas när säkerhetskopian gjordes och hur många fler poster den här enheten har.',
      '• VoiceOver och TalkBack läser upp mätarvarningar medan du skriver och bekräftar varje sparning.',
    ].join('\n'),
    subscriptionTerms: terms(
      'RigAtlas Pro är ett valfritt abonnemang som förnyas automatiskt: $1.99 per månad eller $19.99 per år (eller motsvarande lokalt pris som visas i appen). Betalningen debiteras ditt Apple-konto och förnyas automatiskt om du inte säger upp minst 24 timmar före slutet av den aktuella perioden. Hantera eller avsluta i inställningarna för ditt App Store-konto.',
      'Användarvillkor',
      'Integritet',
    ),
  },

  no: {
    title: 'Bobil service: RigAtlas',
    subtitle: 'Servicelogg og sjekklister',
    promoText: 'Service etter måneder, kilometer eller aggregattimer, kilometerstand og dine egne sjekklister før vinteren, alt på telefonen.',
    keywords: ['campingvogn', 'campervan', 'camper', 'aggregat', 'motortimer', 'kilometerstand', 'vinterlagring', 'dekk', 'oljeskift'],
    description: [
      'RigAtlas fører servicejournalen for bobilen, campingvognen eller campervanen din — på telefonen, uten konto.',
      '',
      '• Sett egne intervaller for hver del i måneder, kilometer eller miles og aggregat- eller motortimer – RigAtlas viser det som forfaller først',
      '• Logg hver service med dato, kilometer- og timestand, verksted eller selv, kostnad og siden i manualen du fulgte',
      '• Kilometer- og aggregatstand på ett sted; RigAtlas spør før en måler går bakover',
      '• Skriv dine egne sjekklister for vinterlagring og vårklargjøring, med valgfrie startpunkter du kan endre',
      '',
      'RigAtlas Pro gir flere kjøretøy, påminnelser om datoer, CSV-eksport og sikkerhetskopi og gjenoppretting.',
      '',
      'RigAtlas er en journal. Intervallene kommer fra deg og manualene dine; appen gir ingen produsentplaner, leser ingen manualer og bekrefter ikke at et kjøretøy er trafikksikkert eller trygt. Appen er på engelsk.',
    ].join('\n'),
    releaseNotes: [
      '• Når du logger service, ser du når delen forfaller neste gang før du lagrer.',
      '• Hver linje under Neste service har en stolpe som viser hvor mye av intervallet som er brukt.',
      '• Før en gjenoppretting forteller RigAtlas når sikkerhetskopien ble laget og hvor mange flere oppføringer denne enheten har.',
      '• VoiceOver og TalkBack leser opp målervarsler mens du skriver og bekrefter hver lagring.',
    ].join('\n'),
    subscriptionTerms: terms(
      'RigAtlas Pro er et valgfritt abonnement som fornyes automatisk: $1.99 per måned eller $19.99 per år (eller tilsvarende lokal pris vist i appen). Betalingen belastes Apple-kontoen din og fornyes automatisk med mindre du sier opp minst 24 timer før slutten av gjeldende periode. Administrer eller si opp i innstillingene for App Store-kontoen din.',
      'Bruksvilkår',
      'Personvern',
    ),
  },

  da: {
    title: 'Autocamper service: RigAtlas',
    subtitle: 'Servicelog og tjeklister',
    promoText: 'Service efter måneder, kilometer eller generatortimer, kilometertal og dine egne tjeklister før vinteren, alt på telefonen.',
    keywords: ['campingvogn', 'campervan', 'camper', 'generator', 'motortimer', 'kilometertal', 'vinteropbevaring', 'dæk', 'olieskift'],
    description: [
      'RigAtlas fører servicebogen for din autocamper, campingvogn eller campervan — på telefonen, uden konto.',
      '',
      '• Angiv egne intervaller for hver del i måneder, kilometer eller miles og generator- eller motortimer – RigAtlas viser det, der forfalder først',
      '• Log hver service med dato, kilometer- og timetal, værksted eller selv, pris og den side i manualen, du fulgte',
      '• Kilometer- og generatortal ét sted; RigAtlas spørger, før en måler går baglæns',
      '• Skriv dine egne tjeklister til vinteropbevaring og forårsklargøring, med valgfrie startpunkter, du kan redigere',
      '',
      'RigAtlas Pro giver flere køretøjer, påmindelser om datoer, CSV-eksport samt backup og gendannelse.',
      '',
      'RigAtlas er en journal. Intervallerne kommer fra dig og dine manualer; appen giver ingen producentplaner, læser ingen manualer og bekræfter ikke, at et køretøj er trafiksikkert eller sikkert. Appen er på engelsk.',
    ].join('\n'),
    releaseNotes: [
      '• Når du logger service, ser du, hvornår delen forfalder næste gang, før du gemmer.',
      '• Hver linje under Næste service har en bjælke, der viser, hvor meget af intervallet der er brugt.',
      '• Før en gendannelse fortæller RigAtlas, hvornår backuppen blev lavet, og hvor mange flere poster denne enhed har.',
      '• VoiceOver og TalkBack læser målervarsler op, mens du skriver, og bekræfter hver gemning.',
    ].join('\n'),
    subscriptionTerms: terms(
      'RigAtlas Pro er et valgfrit abonnement, der fornyes automatisk: $1.99 om måneden eller $19.99 om året (eller den tilsvarende lokale pris, der vises i appen). Betalingen trækkes fra din Apple-konto og fornyes automatisk, medmindre du opsiger mindst 24 timer før udgangen af den aktuelle periode. Administrer eller opsig i indstillingerne for din App Store-konto.',
      'Brugsvilkår',
      'Privatliv',
    ),
  },
};
