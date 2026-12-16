// Translated App Store listings for HullLedger, loaded by store.config.js. Written natively (not word for word) on
// 2026-12-17 from the English listing, for the main recreational-boating markets. The app itself is in English, and
// every translated description says so; button names the user taps are left in English. Same claims as English: a
// record keeper, not a safety, inspection or compliance tool; intervals and dates come only from the owner.
// HullLedger is a paid-tier app (top-5 cohort), so each locale carries its own translation of the subscription terms
// with the same prices and links (scripts/apple-store-metadata.cjs refuses a locale without them).

const EULA = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
const PRIVACY = 'https://runlumi.app/apps/hullledger/privacy/';

const englishTerms = [
  'HullLedger Pro is an optional auto-renewable subscription: $1.99 per month or $19.99 per year (or the local equivalent shown in the app). Payment is charged to your Apple Account and renews automatically unless cancelled at least 24 hours before the end of the current period. Manage or cancel in your App Store account settings.',
  `Terms of Use: ${EULA}`,
  `Privacy: ${PRIVACY}`,
].join('\n');

const englishNotes = [
  '• Log service: one tap copies your latest hour-meter reading into the hours field.',
  '• Each service log line shows the time and engine hours since the previous service.',
  '• Before a restore, HullLedger says when the backup was made and how many more records this device holds.',
  '• VoiceOver and TalkBack announce meter warnings as you type and confirm each save.',
].join('\n');

/** English listing for a region; `antifouling` and `lifejacket` are the UK/Commonwealth words. */
function english(region) {
  const commonwealth = region !== 'CA';
  return {
    title: 'Boat Maintenance: HullLedger',
    subtitle: 'Marine service & safety log',
    promoText: 'Service by months or engine hours, an honest hour meter, and the expiry dates on flares, extinguishers and beacon batteries.',
    keywords: commonwealth
      ? ['engine hours', 'flare expiry', 'outboard', 'yacht', 'sailing', 'antifouling', 'impeller', 'anode', 'epirb', 'plb']
      : ['engine hours', 'flare expiry', 'outboard', 'sailboat', 'yacht', 'impeller', 'anode', 'oil change', 'epirb'],
    description: [
      "HullLedger keeps your boat's upkeep in one ledger on your phone: service by months or engine hours, the hour meter, and the expiry dates on your flares, extinguisher, beacon battery and documents.",
      '',
      '• Set your own interval for each service item — months, engine hours, or both. HullLedger flags whichever comes first.',
      `• Log each oil change, impeller or anode swap${commonwealth ? ', or antifouling,' : ''} with date, engine hours, DIY or yard, cost and notes.`,
      "• Keep the hour meter honest: readings can't go backwards unless you confirm the meter was replaced.",
      `• Track the expiry dates you copy from flares, extinguishers, EPIRB/PLB batteries, ${commonwealth ? 'lifejacket' : 'life-jacket'} cartridges, registration and insurance.`,
      '• Keep your own launch-prep list and clear the ticks each season.',
      '• No account. Your records stay on your device.',
      '',
      'HullLedger Pro adds more vessels, reminders before service and expiry dates, CSV export for a buyer, surveyor or mechanic, and backup & restore.',
      '',
      'HullLedger is a record keeper. It is not a safety certification, inspection or regulatory compliance tool, and it does not tell you whether a boat or its equipment is safe, approved or compliant. Intervals and expiry dates come only from you.',
    ].join('\n'),
    releaseNotes: englishNotes,
    subscriptionTerms: englishTerms,
  };
}

module.exports = {
  'en-GB': english('GB'),
  'en-AU': english('AU'),
  'en-CA': english('CA'),

  'de-DE': {
    title: 'Bootswartung: HullLedger',
    subtitle: 'Service- & Sicherheitslogbuch',
    promoText: 'Wartung nach Monaten oder Motorstunden, ein ehrlicher Betriebsstundenzähler und die Ablaufdaten von Signalraketen, Feuerlöschern und Notfunkbaken.',
    keywords: ['motorstunden', 'bootspflege', 'außenborder', 'segelboot', 'yacht', 'impeller', 'anode', 'ölwechsel', 'seenot', 'epirb'],
    description: [
      'HullLedger führt die Pflege deines Bootes in einem Logbuch auf dem Handy: Wartung nach Monaten oder Motorstunden, den Betriebsstundenzähler und die Ablaufdaten von Signalmitteln, Feuerlöscher, Bakenbatterie und Dokumenten.',
      '',
      '• Lege für jede Wartung dein eigenes Intervall fest – Monate, Motorstunden oder beides. HullLedger meldet, was zuerst fällig ist.',
      '• Erfasse jeden Ölwechsel, Impeller- oder Anodentausch mit Datum, Motorstunden, selbst oder Werft, Kosten und Notizen.',
      '• Der Stundenzähler bleibt ehrlich: Stände können nicht zurückgehen, außer du bestätigst, dass der Zähler ersetzt wurde.',
      '• Behalte die Ablaufdaten im Blick, die du von Signalmitteln, Feuerlöschern, EPIRB-/PLB-Batterien, Rettungswesten-Patronen, Zulassung und Versicherung abschreibst.',
      '• Führe deine eigene Checkliste fürs Einwassern und setze die Haken jede Saison zurück.',
      '• Kein Konto. Deine Daten bleiben auf deinem Gerät.',
      '',
      'HullLedger Pro bietet weitere Boote, Erinnerungen vor Wartungs- und Ablaufdaten, CSV-Export für Käufer, Gutachter oder Mechaniker sowie Sicherung und Wiederherstellung.',
      '',
      'HullLedger ist ein Verzeichnis. Es ist kein Sicherheitszertifikat, keine Prüfung und kein Nachweis behördlicher Vorgaben und sagt nicht, ob ein Boot oder seine Ausrüstung sicher, zugelassen oder vorschriftsmäßig ist. Intervalle und Ablaufdaten stammen nur von dir. Die App ist auf Englisch.',
    ].join('\n'),
    releaseNotes: [
      '• Wartung erfassen: Ein Tipp übernimmt den letzten Zählerstand ins Stundenfeld.',
      '• Jede Zeile im Wartungslog zeigt Zeit und Motorstunden seit der vorherigen Wartung.',
      '• Vor dem Wiederherstellen nennt HullLedger das Datum der Sicherung und wie viele Einträge mehr dieses Gerät enthält.',
      '• VoiceOver und TalkBack melden Zählerwarnungen beim Tippen und bestätigen jedes Speichern.',
    ].join('\n'),
    subscriptionTerms: [
      'HullLedger Pro ist ein optionales, sich automatisch verlängerndes Abonnement: $1.99 pro Monat oder $19.99 pro Jahr (oder der in der App angezeigte lokale Gegenwert). Die Zahlung wird deinem Apple Account belastet und verlängert sich automatisch, sofern du nicht mindestens 24 Stunden vor Ende des laufenden Zeitraums kündigst. Verwalten oder kündigen kannst du in den Einstellungen deines App Store-Kontos.',
      `Nutzungsbedingungen: ${EULA}`,
      `Datenschutz: ${PRIVACY}`,
    ].join('\n'),
  },

  'fr-FR': {
    title: 'Entretien bateau : HullLedger',
    subtitle: 'Carnet moteur et sécurité',
    promoText: 'Entretien aux mois ou aux heures moteur, un compteur horaire fiable et les dates de péremption des feux, extincteurs et piles de balise.',
    keywords: ['heures moteur', 'voile', 'hors-bord', 'voilier', 'yacht', 'antifouling', 'impeller', 'anode', 'vidange', 'fusées'],
    description: [
      "HullLedger réunit l'entretien de votre bateau dans un carnet sur votre téléphone : entretien aux mois ou aux heures moteur, le compteur horaire et les dates de péremption de vos feux de détresse, extincteur, pile de balise et documents.",
      '',
      "• Fixez votre propre intervalle pour chaque entretien – mois, heures moteur ou les deux. HullLedger signale la première échéance atteinte.",
      '• Notez chaque vidange, changement de turbine ou d’anode avec la date, les heures moteur, vous-même ou le chantier, le coût et des notes.',
      '• Un compteur horaire fiable : un relevé ne peut pas reculer sauf si vous confirmez le remplacement du compteur.',
      '• Suivez les dates de péremption que vous relevez sur les feux, extincteurs, piles de balise EPIRB/PLB, cartouches de gilets, immatriculation et assurance.',
      '• Tenez votre propre liste de mise à l’eau et remettez les coches à zéro chaque saison.',
      '• Aucun compte. Vos données restent sur votre appareil.',
      '',
      'HullLedger Pro ajoute d’autres bateaux, des rappels avant les dates d’entretien et de péremption, l’export CSV pour un acheteur, un expert ou un mécanicien, ainsi que la sauvegarde et la restauration.',
      '',
      "HullLedger est un carnet d'enregistrement. Ce n'est pas un outil de certification de sécurité, d'inspection ou de conformité réglementaire, et il ne dit pas si un bateau ou son équipement est sûr, homologué ou conforme. Les intervalles et les dates viennent uniquement de vous. L'app est en anglais.",
    ].join('\n'),
    releaseNotes: [
      '• Saisie d’un entretien : une touche reprend le dernier relevé du compteur dans le champ des heures.',
      '• Chaque ligne du carnet indique le temps et les heures moteur depuis l’entretien précédent.',
      '• Avant une restauration, HullLedger indique la date de la sauvegarde et combien d’enregistrements en plus contient cet appareil.',
      '• VoiceOver et TalkBack annoncent les alertes du compteur pendant la saisie et confirment chaque enregistrement.',
    ].join('\n'),
    subscriptionTerms: [
      'HullLedger Pro est un abonnement facultatif à renouvellement automatique : $1.99 par mois ou $19.99 par an (ou l’équivalent local affiché dans l’app). Le paiement est débité de votre compte Apple et se renouvelle automatiquement, sauf résiliation au moins 24 heures avant la fin de la période en cours. Gérez ou résiliez l’abonnement dans les réglages de votre compte App Store.',
      `Conditions d’utilisation : ${EULA}`,
      `Confidentialité : ${PRIVACY}`,
    ].join('\n'),
  },

  'es-ES': {
    title: 'Mantenimiento: HullLedger',
    subtitle: 'Registro de barco y motor',
    promoText: 'Mantenimiento por meses u horas de motor, un horímetro fiable y las fechas de caducidad de bengalas, extintores y baterías de radiobaliza.',
    keywords: ['lancha', 'horas motor', 'fueraborda', 'velero', 'yate', 'impulsor', 'ánodo', 'cambio aceite', 'bengalas', 'epirb'],
    description: [
      'HullLedger reúne el mantenimiento de tu barco en un registro en el móvil: mantenimiento por meses u horas de motor, el horímetro y las fechas de caducidad de bengalas, extintor, batería de radiobaliza y documentos.',
      '',
      '• Define tu propio intervalo para cada mantenimiento: meses, horas de motor o ambos. HullLedger avisa de lo que llegue primero.',
      '• Anota cada cambio de aceite, de impulsor o de ánodo con fecha, horas de motor, tú o el varadero, coste y notas.',
      '• Un horímetro fiable: una lectura no puede retroceder salvo que confirmes que se cambió el contador.',
      '• Controla las fechas de caducidad que copias de bengalas, extintores, baterías de EPIRB/PLB, cartuchos de chalecos, matrícula y seguro.',
      '• Lleva tu propia lista para la botadura y borra las marcas cada temporada.',
      '• Sin cuenta. Tus datos se quedan en tu dispositivo.',
      '',
      'HullLedger Pro añade más barcos, recordatorios antes de las fechas de mantenimiento y caducidad, exportación CSV para un comprador, perito o mecánico, y copia de seguridad y restauración.',
      '',
      'HullLedger es un registro. No es una herramienta de certificación de seguridad, inspección ni cumplimiento normativo, y no dice si un barco o su equipo es seguro, homologado o conforme. Los intervalos y las fechas los introduces tú. La app está en inglés.',
    ].join('\n'),
    releaseNotes: [
      '• Registrar mantenimiento: un toque copia la última lectura del horímetro en el campo de horas.',
      '• Cada línea del registro muestra el tiempo y las horas de motor desde el mantenimiento anterior.',
      '• Antes de restaurar, HullLedger indica la fecha de la copia y cuántos registros más tiene este dispositivo.',
      '• VoiceOver y TalkBack anuncian los avisos del horímetro mientras escribes y confirman cada guardado.',
    ].join('\n'),
    subscriptionTerms: [
      'HullLedger Pro es una suscripción opcional de renovación automática: $1.99 al mes o $19.99 al año (o el equivalente local que muestra la app). El pago se carga en tu cuenta de Apple y se renueva automáticamente salvo que la canceles al menos 24 horas antes del final del periodo en curso. Gestiónala o cancélala en los ajustes de tu cuenta del App Store.',
      `Condiciones de uso: ${EULA}`,
      `Privacidad: ${PRIVACY}`,
    ].join('\n'),
  },

  it: {
    title: 'Manutenzione barca: HullLedger',
    subtitle: 'Registro motore e sicurezza',
    promoText: 'Manutenzione a mesi o a ore motore, un contaore affidabile e le scadenze di razzi, estintori e batterie del radiofaro.',
    keywords: ['ore motore', 'fuoribordo', 'barca a vela', 'yacht', 'girante', 'anodo', 'cambio olio', 'antivegetativa', 'razzi'],
    description: [
      'HullLedger tiene la manutenzione della tua barca in un unico registro sul telefono: interventi a mesi o a ore motore, il contaore e le scadenze di razzi, estintore, batteria del radiofaro e documenti.',
      '',
      '• Imposta il tuo intervallo per ogni intervento: mesi, ore motore o entrambi. HullLedger segnala quello che arriva prima.',
      '• Registra ogni cambio olio, girante o anodo con data, ore motore, fai da te o cantiere, costo e note.',
      '• Un contaore affidabile: una lettura non può tornare indietro, a meno che tu non confermi la sostituzione del contaore.',
      '• Segui le scadenze che copi da razzi, estintori, batterie EPIRB/PLB, bombolette dei giubbotti, immatricolazione e assicurazione.',
      '• Tieni la tua lista per il varo e azzera le spunte ogni stagione.',
      '• Nessun account. I tuoi dati restano sul tuo dispositivo.',
      '',
      'HullLedger Pro aggiunge altre barche, promemoria prima delle date di manutenzione e scadenza, esportazione CSV per un acquirente, un perito o un meccanico, e backup e ripristino.',
      '',
      "HullLedger è un registro. Non è uno strumento di certificazione di sicurezza, ispezione o conformità normativa e non dice se una barca o la sua dotazione è sicura, omologata o conforme. Intervalli e scadenze vengono solo da te. L'app è in inglese.",
    ].join('\n'),
    releaseNotes: [
      '• Registra intervento: un tocco copia l’ultima lettura del contaore nel campo delle ore.',
      '• Ogni riga del registro mostra il tempo e le ore motore trascorsi dall’intervento precedente.',
      '• Prima di un ripristino, HullLedger indica la data del backup e quante voci in più contiene questo dispositivo.',
      '• VoiceOver e TalkBack annunciano gli avvisi del contaore mentre scrivi e confermano ogni salvataggio.',
    ].join('\n'),
    subscriptionTerms: [
      'HullLedger Pro è un abbonamento facoltativo a rinnovo automatico: $1.99 al mese o $19.99 all’anno (o l’equivalente locale mostrato nell’app). Il pagamento viene addebitato sul tuo Apple Account e si rinnova automaticamente, a meno che non venga annullato almeno 24 ore prima della fine del periodo in corso. Gestisci o annulla nelle impostazioni del tuo account App Store.',
      `Condizioni d’uso: ${EULA}`,
      `Privacy: ${PRIVACY}`,
    ].join('\n'),
  },

  'nl-NL': {
    title: 'Bootonderhoud: HullLedger',
    subtitle: 'Onderhouds- en veiligheidslog',
    promoText: 'Onderhoud op maanden of draaiuren, een eerlijke urenteller en de vervaldatums van noodsignalen, blussers en bakenbatterijen.',
    keywords: ['draaiuren', 'motoronderhoud', 'buitenboord', 'zeilboot', 'jacht', 'impeller', 'anode', 'olie verversen', 'epirb'],
    description: [
      'HullLedger houdt het onderhoud van je boot bij in één logboek op je telefoon: onderhoud op maanden of draaiuren, de urenteller en de vervaldatums van je noodsignalen, blusser, bakenbatterij en documenten.',
      '',
      '• Stel per onderhoudspunt je eigen interval in: maanden, draaiuren of beide. HullLedger meldt wat het eerst komt.',
      '• Noteer elke olieverversing, impeller- of anodewissel met datum, draaiuren, zelf of werf, kosten en notities.',
      '• Een eerlijke urenteller: een stand kan niet teruglopen, tenzij je bevestigt dat de teller is vervangen.',
      '• Houd de vervaldatums bij die je overneemt van noodsignalen, blussers, EPIRB/PLB-batterijen, patronen van reddingsvesten, registratie en verzekering.',
      '• Houd je eigen lijst bij voor het te water laten en wis de vinkjes elk seizoen.',
      '• Geen account. Je gegevens blijven op je apparaat.',
      '',
      'HullLedger Pro voegt meer boten toe, herinneringen vóór onderhouds- en vervaldatums, CSV-export voor een koper, expert of monteur, en back-up en herstel.',
      '',
      'HullLedger is een logboek. Het is geen hulpmiddel voor veiligheidscertificering, keuring of naleving van regels en zegt niet of een boot of de uitrusting veilig, goedgekeurd of conform is. Intervallen en vervaldatums komen alleen van jou. De app is in het Engels.',
    ].join('\n'),
    releaseNotes: [
      '• Onderhoud loggen: één tik zet de laatste stand van de urenteller in het urenveld.',
      '• Elke regel in het onderhoudslog toont de tijd en draaiuren sinds het vorige onderhoud.',
      '• Voor een herstel toont HullLedger de datum van de back-up en hoeveel records dit apparaat meer bevat.',
      '• VoiceOver en TalkBack melden waarschuwingen van de urenteller tijdens het typen en bevestigen elke opslag.',
    ].join('\n'),
    subscriptionTerms: [
      'HullLedger Pro is een optioneel, automatisch verlengend abonnement: $1.99 per maand of $19.99 per jaar (of het lokale bedrag dat de app toont). De betaling wordt via je Apple Account afgeschreven en automatisch verlengd, tenzij je ten minste 24 uur voor het einde van de lopende periode opzegt. Beheer of annuleer in de instellingen van je App Store-account.',
      `Gebruiksvoorwaarden: ${EULA}`,
      `Privacy: ${PRIVACY}`,
    ].join('\n'),
  },

  'pt-BR': {
    title: 'Manutenção náutica: HullLedger',
    subtitle: 'Registro do barco e do motor',
    promoText: 'Manutenção por meses ou horas de motor, um horímetro confiável e as validades de sinalizadores, extintores e baterias de radiobaliza.',
    keywords: ['marina', 'horas motor', 'popa', 'veleiro', 'lancha', 'iate', 'rotor', 'anodo', 'troca de óleo', 'epirb'],
    description: [
      'HullLedger reúne a manutenção do seu barco em um registro no celular: manutenção por meses ou horas de motor, o horímetro e as validades de sinalizadores, extintor, bateria da radiobaliza e documentos.',
      '',
      '• Defina seu próprio intervalo para cada manutenção: meses, horas de motor ou ambos. O HullLedger avisa o que vencer primeiro.',
      '• Registre cada troca de óleo, de rotor ou de anodo com data, horas de motor, você ou a marina, custo e notas.',
      '• Um horímetro confiável: uma leitura não pode voltar, a menos que você confirme a troca do medidor.',
      '• Acompanhe as validades que você copia de sinalizadores, extintores, baterias de EPIRB/PLB, cilindros de coletes, registro e seguro.',
      '• Mantenha sua própria lista para colocar o barco na água e limpe as marcações a cada temporada.',
      '• Sem conta. Seus dados ficam no seu aparelho.',
      '',
      'O HullLedger Pro adiciona mais barcos, lembretes antes das datas de manutenção e validade, exportação CSV para um comprador, vistoriador ou mecânico, e backup e restauração.',
      '',
      'O HullLedger é um registro. Não é uma ferramenta de certificação de segurança, inspeção ou conformidade regulatória e não diz se um barco ou seu equipamento é seguro, homologado ou está em conformidade. Os intervalos e as datas vêm só de você. O app está em inglês.',
    ].join('\n'),
    releaseNotes: [
      '• Registrar manutenção: um toque copia a última leitura do horímetro para o campo de horas.',
      '• Cada linha do registro mostra o tempo e as horas de motor desde a manutenção anterior.',
      '• Antes de restaurar, o HullLedger informa a data do backup e quantos registros a mais este aparelho tem.',
      '• O VoiceOver e o TalkBack anunciam os alertas do horímetro durante a digitação e confirmam cada salvamento.',
    ].join('\n'),
    subscriptionTerms: [
      'O HullLedger Pro é uma assinatura opcional com renovação automática: $1.99 por mês ou $19.99 por ano (ou o valor local equivalente mostrado no app). O pagamento é cobrado na sua Conta Apple e renova automaticamente, a menos que seja cancelado pelo menos 24 horas antes do fim do período atual. Gerencie ou cancele nos ajustes da sua conta da App Store.',
      `Termos de uso: ${EULA}`,
      `Privacidade: ${PRIVACY}`,
    ].join('\n'),
  },

  sv: {
    title: 'Båtunderhåll: HullLedger',
    subtitle: 'Service- och säkerhetslogg',
    promoText: 'Service efter månader eller motortimmar, en ärlig timräknare och utgångsdatum för nödraketer, brandsläckare och nödsändarbatterier.',
    keywords: ['motortimmar', 'båtservice', 'utombordare', 'segelbåt', 'motorbåt', 'impeller', 'anod', 'oljebyte', 'bottenfärg', 'epirb'],
    description: [
      'HullLedger samlar båtens underhåll i en logg i telefonen: service efter månader eller motortimmar, timräknaren och utgångsdatum för nödraketer, brandsläckare, nödsändarbatteri och dokument.',
      '',
      '• Ange ditt eget intervall för varje servicepunkt – månader, motortimmar eller båda. HullLedger visar det som kommer först.',
      '• Logga varje oljebyte, impeller- eller anodbyte med datum, motortimmar, själv eller varv, kostnad och anteckningar.',
      '• En ärlig timräknare: en avläsning kan inte gå bakåt om du inte bekräftar att räknaren har bytts.',
      '• Håll koll på utgångsdatum som du skriver av från nödraketer, brandsläckare, EPIRB/PLB-batterier, flytvästpatroner, registrering och försäkring.',
      '• För din egen sjösättningslista och nollställ bockarna varje säsong.',
      '• Inget konto. Dina uppgifter stannar på din enhet.',
      '',
      'HullLedger Pro ger fler båtar, påminnelser före service- och utgångsdatum, CSV-export till en köpare, besiktningsman eller mekaniker samt säkerhetskopiering och återställning.',
      '',
      'HullLedger är en logg. Den är inget verktyg för säkerhetscertifiering, besiktning eller regelefterlevnad och säger inte om en båt eller dess utrustning är säker, godkänd eller uppfyller krav. Intervall och utgångsdatum kommer bara från dig. Appen är på engelska.',
    ].join('\n'),
    releaseNotes: [
      '• Logga service: ett tryck kopierar den senaste timräknaravläsningen till timfältet.',
      '• Varje rad i serviceloggen visar tid och motortimmar sedan föregående service.',
      '• Före en återställning visar HullLedger när säkerhetskopian gjordes och hur många fler poster den här enheten har.',
      '• VoiceOver och TalkBack läser upp timräknarens varningar medan du skriver och bekräftar varje sparning.',
    ].join('\n'),
    subscriptionTerms: [
      'HullLedger Pro är ett valfritt abonnemang som förnyas automatiskt: $1.99 per månad eller $19.99 per år (eller motsvarande lokalt pris som visas i appen). Betalningen debiteras ditt Apple-konto och förnyas automatiskt om du inte säger upp minst 24 timmar före slutet av den aktuella perioden. Hantera eller avsluta i inställningarna för ditt App Store-konto.',
      `Användarvillkor: ${EULA}`,
      `Integritet: ${PRIVACY}`,
    ].join('\n'),
  },

  no: {
    title: 'Båtvedlikehold: HullLedger',
    subtitle: 'Service- og sikkerhetslogg',
    promoText: 'Service etter måneder eller motortimer, en ærlig timeteller og utløpsdatoer for nødbluss, brannslukkere og nødpeilesenderbatterier.',
    keywords: ['motortimer', 'båtservice', 'påhengsmotor', 'seilbåt', 'motorbåt', 'impeller', 'anode', 'oljeskift', 'bunnstoff', 'epirb'],
    description: [
      'HullLedger samler båtens vedlikehold i én logg på telefonen: service etter måneder eller motortimer, timetelleren og utløpsdatoer for nødbluss, brannslukker, nødpeilesenderbatteri og dokumenter.',
      '',
      '• Sett ditt eget intervall for hvert servicepunkt – måneder, motortimer eller begge. HullLedger viser det som kommer først.',
      '• Logg hvert oljeskift, impeller- eller anodebytte med dato, motortimer, selv eller verft, kostnad og notater.',
      '• En ærlig timeteller: en avlesning kan ikke gå bakover med mindre du bekrefter at telleren er byttet.',
      '• Følg utløpsdatoene du skriver av fra nødbluss, brannslukkere, EPIRB/PLB-batterier, redningsvestpatroner, registrering og forsikring.',
      '• Før din egen sjøsettingsliste og nullstill avkrysningene hver sesong.',
      '• Ingen konto. Dataene dine blir på enheten din.',
      '',
      'HullLedger Pro gir flere båter, påminnelser før service- og utløpsdatoer, CSV-eksport til en kjøper, takstmann eller mekaniker, og sikkerhetskopi og gjenoppretting.',
      '',
      'HullLedger er en logg. Den er ikke et verktøy for sikkerhetssertifisering, inspeksjon eller regeletterlevelse, og sier ikke om en båt eller utstyret er trygt, godkjent eller i samsvar med krav. Intervaller og utløpsdatoer kommer bare fra deg. Appen er på engelsk.',
    ].join('\n'),
    releaseNotes: [
      '• Logg service: ett trykk kopierer siste avlesning fra timetelleren til timefeltet.',
      '• Hver linje i serviceloggen viser tid og motortimer siden forrige service.',
      '• Før en gjenoppretting viser HullLedger når sikkerhetskopien ble laget og hvor mange flere poster denne enheten har.',
      '• VoiceOver og TalkBack leser opp varsler fra timetelleren mens du skriver, og bekrefter hver lagring.',
    ].join('\n'),
    subscriptionTerms: [
      'HullLedger Pro er et valgfritt abonnement som fornyes automatisk: $1.99 per måned eller $19.99 per år (eller tilsvarende lokal pris vist i appen). Betalingen belastes Apple-kontoen din og fornyes automatisk med mindre du sier opp minst 24 timer før slutten av gjeldende periode. Administrer eller si opp i innstillingene for App Store-kontoen din.',
      `Bruksvilkår: ${EULA}`,
      `Personvern: ${PRIVACY}`,
    ].join('\n'),
  },

  da: {
    title: 'Bådvedligehold: HullLedger',
    subtitle: 'Service- og sikkerhedslog',
    promoText: 'Service efter måneder eller motortimer, en ærlig timetæller og udløbsdatoer for nødblus, brandslukkere og nødradiofyrbatterier.',
    keywords: ['motortimer', 'bådservice', 'påhængsmotor', 'sejlbåd', 'motorbåd', 'impeller', 'anode', 'olieskift', 'bundmaling', 'epirb'],
    description: [
      'HullLedger samler bådens vedligehold i én log på telefonen: service efter måneder eller motortimer, timetælleren og udløbsdatoer for nødblus, brandslukker, nødradiofyrbatteri og dokumenter.',
      '',
      '• Angiv dit eget interval for hvert servicepunkt – måneder, motortimer eller begge. HullLedger viser det, der kommer først.',
      '• Log hvert olieskift, impeller- eller anodeskift med dato, motortimer, selv eller værft, pris og noter.',
      '• En ærlig timetæller: en aflæsning kan ikke gå baglæns, medmindre du bekræfter, at tælleren er skiftet.',
      '• Hold styr på de udløbsdatoer, du skriver af fra nødblus, brandslukkere, EPIRB/PLB-batterier, redningsvestpatroner, registrering og forsikring.',
      '• Før din egen søsætningsliste og nulstil fluebenene hver sæson.',
      '• Ingen konto. Dine data bliver på din enhed.',
      '',
      'HullLedger Pro giver flere både, påmindelser før service- og udløbsdatoer, CSV-eksport til en køber, synsmand eller mekaniker samt sikkerhedskopi og gendannelse.',
      '',
      'HullLedger er en log. Den er ikke et værktøj til sikkerhedscertificering, inspektion eller overholdelse af regler og siger ikke, om en båd eller dens udstyr er sikkert, godkendt eller overholder krav. Intervaller og udløbsdatoer kommer kun fra dig. Appen er på engelsk.',
    ].join('\n'),
    releaseNotes: [
      '• Log service: ét tryk kopierer den seneste aflæsning fra timetælleren til timefeltet.',
      '• Hver linje i serviceloggen viser tid og motortimer siden forrige service.',
      '• Før en gendannelse viser HullLedger, hvornår sikkerhedskopien blev lavet, og hvor mange flere poster denne enhed har.',
      '• VoiceOver og TalkBack læser advarsler fra timetælleren op, mens du skriver, og bekræfter hver gemning.',
    ].join('\n'),
    subscriptionTerms: [
      'HullLedger Pro er et valgfrit abonnement, der fornyes automatisk: $1.99 om måneden eller $19.99 om året (eller den tilsvarende lokale pris, der vises i appen). Betalingen trækkes fra din Apple-konto og fornyes automatisk, medmindre du opsiger mindst 24 timer før udgangen af den aktuelle periode. Administrer eller opsig i indstillingerne for din App Store-konto.',
      `Brugsvilkår: ${EULA}`,
      `Privatliv: ${PRIVACY}`,
    ].join('\n'),
  },
};
