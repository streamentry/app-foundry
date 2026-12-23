// Translated App Store listings for Gridwell, part A (de-DE, fr-FR, fr-CA, es-ES, es-MX, pt-BR, pt-PT, it, nl-NL, sv,
// da, no, fi, pl, en-GB, en-AU, en-CA, ca, ro), written natively on 2026-12-19, native-speaker review pending.

/** Joins intro, bullets and closing into one description. */
function d(intro, bullets, closing) {
  return [intro, '', ...bullets.map((b) => `• ${b}`), '', closing].join('\n');
}

const en = (spelling) => ({
  title: 'Sudoku Offline: Gridwell',
  subtitle: 'Daily puzzle, no ads, no Wi-Fi',
  promoText: 'A calm sudoku that works anywhere: a new daily puzzle, four levels, pencil notes and undo. No ads, no account, no internet needed.',
  keywords: spelling.keywords,
  releaseNotes:
    "• Gridwell now speaks your language: 34 languages, VoiceOver labels included\n• Pause hides the grid and stops the clock\n• A new day opens the new daily puzzle when yesterday's is finished\n• With Show mistakes off, numbers that repeat in a row, column or box are still marked\n• A New best mark when you beat your fastest time for a level\n• Statistics and the header stay tidy at large text sizes",
  description: d(
    'Gridwell is sudoku the way it should be: a clean grid, a pencil and nothing else.\n\nEvery puzzle is made on your phone and checked to have exactly one solution, so you can solve by logic, never by guessing. A new daily puzzle waits each morning, even in ' + spelling.plane + ' mode.',
    [
      'Daily puzzle, plus endless Easy, Medium, Hard and Expert puzzles',
      'Pencil notes that clear themselves when you place a number',
      'Undo, erase, and a count of how many of each number are left',
      'Show mistakes as you go, or turn it off for a pure solve',
      'Pause that hides the grid, a timer that stops when you leave, and best times per level',
      'Your game is saved the moment you make a move',
      'In 34 languages, with light and dark appearance, large tap targets and VoiceOver labels',
      'No ads or account. Sudoku works offline. Anonymous usage statistics (app opens, session length and feature counts) are sent to our server by default and can be turned off in Settings.',
    ],
    'Pick up where you left off on the train, on a ' + spelling.planeNoun + ' or in a cabin with no signal. Gridwell is free.',
  ),
});

module.exports = {
  'de-DE': {
    title: 'Sudoku Offline: Gridwell',
    subtitle: 'Tagesrätsel, ohne Werbung',
    promoText: 'Ein ruhiges Sudoku für überall: jeden Tag ein neues Rätsel, vier Stufen, Bleistiftnotizen und Rückgängig. Keine Werbung, kein Konto, kein Internet nötig.',
    keywords: ['Zahlen', 'Logik', 'Denksport', 'Klassiker', 'Notizen', 'leicht', 'schwer', 'Experte', 'entspannen', 'Flugmodus', 'Spiel', 'WLAN'],
    releaseNotes:
      '• Gridwell spricht jetzt Ihre Sprache: 34 Sprachen, auch die VoiceOver-Beschriftungen\n• Pause blendet das Gitter aus und hält die Uhr an\n• Ein neuer Tag öffnet das neue Tagesrätsel, sobald das gestrige gelöst ist\n• Bei ausgeschalteter Fehleranzeige werden doppelte Zahlen in Zeile, Spalte oder Block trotzdem markiert\n• Eine Markierung „Neue Bestzeit“, wenn Sie Ihre schnellste Zeit einer Stufe unterbieten\n• Statistik und Kopfzeile bleiben auch bei großer Schrift aufgeräumt',
    description: d(
      'Gridwell ist Sudoku, wie es sein soll: ein klares Gitter, ein Bleistift und sonst nichts.\n\nJedes Rätsel wird auf Ihrem Telefon erzeugt und darauf geprüft, dass es genau eine Lösung hat. Sie lösen also mit Logik, nie durch Raten. Jeden Morgen wartet ein neues Tagesrätsel, sogar im Flugmodus.',
      [
        'Tagesrätsel und dazu unendlich viele Rätsel in den Stufen Leicht, Mittel, Schwer und Experte',
        'Bleistiftnotizen, die sich von selbst löschen, sobald Sie eine Zahl setzen',
        'Rückgängig, Radieren und eine Anzeige, wie viele Ziffern jeder Zahl noch fehlen',
        'Fehler direkt anzeigen lassen oder ausschalten für ein reines Lösen',
        'Pause, die das Gitter ausblendet, eine Uhr, die beim Verlassen anhält, und Bestzeiten je Stufe',
        'Ihr Spiel wird gespeichert, sobald Sie einen Zug machen',
        'In 34 Sprachen, mit hellem und dunklem Erscheinungsbild, großen Tippflächen und VoiceOver-Beschriftungen',
        'Keine Werbung, kein Konto und kein Internet nötig',
      ],
      'Machen Sie im Zug, im Flugzeug oder in der Hütte ohne Empfang dort weiter, wo Sie aufgehört haben. Gridwell ist kostenlos.',
    ),
  },
  'fr-FR': {
    title: 'Sudoku hors ligne: Gridwell',
    subtitle: 'Défi du jour, sans pub',
    promoText: 'Un sudoku apaisant qui marche partout : une nouvelle grille chaque jour, quatre niveaux, notes au crayon et annulation. Sans pub, sans compte, sans internet.',
    keywords: ['chiffres', 'logique', 'réflexion', 'classique', 'notes', 'facile', 'difficile', 'expert', 'détente', 'mode avion', 'jeu'],
    releaseNotes:
      '• Gridwell parle désormais votre langue : 34 langues, étiquettes VoiceOver comprises\n• La pause masque la grille et arrête le chrono\n• Un nouveau jour ouvre la nouvelle grille du jour dès que celle d’hier est terminée\n• Avec « Afficher les erreurs » désactivé, les chiffres en double dans une ligne, une colonne ou un bloc restent signalés\n• Un repère « Nouveau record » quand vous battez votre meilleur temps d’un niveau\n• Les statistiques et l’en-tête restent soignés avec un texte agrandi',
    description: d(
      'Gridwell, c’est le sudoku comme il devrait être : une grille nette, un crayon et rien d’autre.\n\nChaque grille est créée sur votre téléphone et vérifiée pour n’avoir qu’une seule solution : vous résolvez par logique, jamais au hasard. Une nouvelle grille du jour vous attend chaque matin, même en mode avion.',
      [
        'Grille du jour, plus des grilles sans fin en Facile, Moyen, Difficile et Expert',
        'Notes au crayon qui s’effacent d’elles-mêmes quand vous placez un chiffre',
        'Annuler, effacer et le compte des chiffres qu’il reste à placer',
        'Affichez les erreurs au fil de la partie, ou désactivez-les pour une résolution pure',
        'Une pause qui masque la grille, un chrono qui s’arrête quand vous quittez et vos meilleurs temps par niveau',
        'Votre partie est enregistrée dès que vous jouez un coup',
        'En 34 langues, avec apparence claire et sombre, grandes zones tactiles et étiquettes VoiceOver',
        'Sans pub, sans compte, sans pistage et sans internet',
      ],
      'Reprenez où vous en étiez dans le train, dans l’avion ou dans un chalet sans réseau. Gridwell est gratuit.',
    ),
  },
  'fr-CA': {
    title: 'Sudoku hors ligne: Gridwell',
    subtitle: 'Grille du jour, sans pub',
    promoText: 'Un sudoku apaisant qui fonctionne partout : une nouvelle grille chaque jour, quatre niveaux, notes au crayon et annulation. Sans pub, sans compte, sans internet.',
    keywords: ['chiffres', 'logique', 'classique', 'notes', 'facile', 'difficile', 'expert', 'détente', 'mode avion', 'jeu'],
    releaseNotes:
      '• Gridwell parle maintenant votre langue : 34 langues, étiquettes VoiceOver comprises\n• La pause masque la grille et arrête le chrono\n• Un nouveau jour ouvre la nouvelle grille du jour dès que celle d’hier est terminée\n• Avec « Afficher les erreurs » désactivé, les chiffres en double dans une ligne, une colonne ou un bloc restent signalés\n• Un repère « Nouveau record » quand vous battez votre meilleur temps d’un niveau\n• Les statistiques et l’en-tête restent bien rangés avec un texte agrandi',
    description: d(
      'Gridwell, c’est le sudoku comme il devrait être : une grille nette, un crayon et rien d’autre.\n\nChaque grille est créée sur votre téléphone et vérifiée pour n’avoir qu’une seule solution : vous résolvez par logique, jamais au hasard. Une nouvelle grille du jour vous attend chaque matin, même en mode avion.',
      [
        'Grille du jour, plus des grilles sans fin en Facile, Moyen, Difficile et Expert',
        'Notes au crayon qui s’effacent d’elles-mêmes quand vous placez un chiffre',
        'Annuler, effacer et le compte des chiffres qu’il reste à placer',
        'Affichez les erreurs au fil de la partie, ou désactivez-les pour une résolution pure',
        'Une pause qui masque la grille, un chrono qui s’arrête quand vous quittez et vos meilleurs temps par niveau',
        'Votre partie est sauvegardée dès que vous jouez un coup',
        'En 34 langues, avec apparence claire et sombre, grandes zones tactiles et étiquettes VoiceOver',
        'Sans pub, sans compte, sans pistage et sans internet',
      ],
      'Reprenez où vous en étiez dans le train, dans l’avion ou dans un chalet sans réseau. Gridwell est gratuit.',
    ),
  },
  'es-ES': {
    title: 'Sudoku sin conexión: Gridwell',
    subtitle: 'Reto diario, sin anuncios',
    promoText: 'Un sudoku tranquilo que funciona en cualquier sitio: un reto nuevo cada día, cuatro niveles, notas a lápiz y deshacer. Sin anuncios, sin cuenta, sin internet.',
    keywords: ['números', 'lógica', 'mente', 'clásico', 'notas', 'fácil', 'difícil', 'experto', 'relajante', 'modo avión', 'juego', 'cuadrícula'],
    releaseNotes:
      '• Gridwell ya habla tu idioma: 34 idiomas, con etiquetas de VoiceOver incluidas\n• Pausa oculta la cuadrícula y detiene el reloj\n• Un nuevo día abre el reto diario nuevo cuando terminas el de ayer\n• Con Mostrar errores desactivado, los números repetidos en una fila, columna o bloque siguen marcados\n• Una marca de Nuevo récord cuando superas tu mejor tiempo de un nivel\n• Las estadísticas y la cabecera se mantienen ordenadas con texto grande',
    description: d(
      'Gridwell es el sudoku como debe ser: una cuadrícula limpia, un lápiz y nada más.\n\nCada puzle se crea en tu teléfono y se comprueba que tenga una única solución, así que resuelves con lógica, nunca adivinando. Cada mañana te espera un reto diario nuevo, incluso en modo avión.',
      [
        'Reto diario y puzles sin fin de nivel Fácil, Medio, Difícil y Experto',
        'Notas a lápiz que se borran solas cuando colocas un número',
        'Deshacer, borrar y un recuento de cuántos números de cada tipo quedan',
        'Muestra los errores sobre la marcha o desactívalo para resolver a pelo',
        'Pausa que oculta la cuadrícula, un cronómetro que se detiene al salir y mejores tiempos por nivel',
        'Tu partida se guarda en cuanto haces un movimiento',
        'En 34 idiomas, con aspecto claro y oscuro, zonas táctiles grandes y etiquetas de VoiceOver',
        'Sin anuncios, sin cuenta y sin internet',
      ],
      'Retoma la partida donde la dejaste, en el tren, en un avión o en una cabaña sin cobertura. Gridwell es gratis.',
    ),
  },
  'es-MX': {
    title: 'Sudoku sin internet: Gridwell',
    subtitle: 'Reto diario, sin anuncios',
    promoText: 'Un sudoku tranquilo que funciona en cualquier lugar: un reto nuevo cada día, cuatro niveles, notas a lápiz y deshacer. Sin anuncios, sin cuenta, sin conexión.',
    keywords: ['números', 'lógica', 'mente', 'clásico', 'notas', 'fácil', 'difícil', 'experto', 'relajante', 'modo avión', 'juego', 'cuadrícula'],
    releaseNotes:
      '• Gridwell ya habla tu idioma: 34 idiomas, con etiquetas de VoiceOver incluidas\n• Pausa oculta la cuadrícula y detiene el reloj\n• Un nuevo día abre el reto diario nuevo cuando terminas el de ayer\n• Con Mostrar errores desactivado, los números repetidos en una fila, columna o bloque siguen marcados\n• Una marca de Nuevo récord cuando superas tu mejor tiempo de un nivel\n• Las estadísticas y el encabezado se mantienen ordenados con texto grande',
    description: d(
      'Gridwell es el sudoku como debe ser: una cuadrícula limpia, un lápiz y nada más.\n\nCada rompecabezas se crea en tu teléfono y se comprueba que tenga una sola solución, así que resuelves con lógica, nunca adivinando. Cada mañana te espera un reto diario nuevo, incluso en modo avión.',
      [
        'Reto diario y rompecabezas sin fin de nivel Fácil, Medio, Difícil y Experto',
        'Notas a lápiz que se borran solas cuando colocas un número',
        'Deshacer, borrar y un conteo de cuántos números de cada tipo quedan',
        'Muestra los errores sobre la marcha o desactívalo para resolver a pelo',
        'Pausa que oculta la cuadrícula, un cronómetro que se detiene al salir y mejores tiempos por nivel',
        'Tu partida se guarda en cuanto haces un movimiento',
        'En 34 idiomas, con apariencia clara y oscura, áreas táctiles grandes y etiquetas de VoiceOver',
        'Sin anuncios, sin cuenta y sin internet',
      ],
      'Retoma la partida donde la dejaste, en el metro, en un avión o en una cabaña sin señal. Gridwell es gratis.',
    ),
  },
  'pt-BR': {
    title: 'Sudoku Offline: Gridwell',
    subtitle: 'Desafio diário, sem anúncios',
    promoText: 'Um sudoku tranquilo que funciona em qualquer lugar: um novo desafio por dia, quatro níveis, anotações a lápis e desfazer. Sem anúncios, sem conta, sem internet.',
    keywords: ['números', 'lógica', 'mente', 'clássico', 'notas', 'fácil', 'difícil', 'especialista', 'relaxar', 'modo avião', 'jogo', 'grade'],
    releaseNotes:
      '• O Gridwell agora fala o seu idioma: 34 idiomas, com rótulos do VoiceOver incluídos\n• Pausar esconde a grade e para o relógio\n• Um novo dia abre o novo desafio diário quando o de ontem está concluído\n• Com Mostrar erros desligado, números repetidos em uma linha, coluna ou bloco continuam marcados\n• Uma marca de Novo recorde quando você supera seu melhor tempo em um nível\n• As estatísticas e o cabeçalho continuam organizados com texto grande',
    description: d(
      'O Gridwell é o sudoku como deve ser: uma grade limpa, um lápis e mais nada.\n\nCada quebra-cabeça é criado no seu celular e verificado para ter exatamente uma solução, então você resolve com lógica, nunca no chute. Um novo desafio diário espera por você toda manhã, até no modo avião.',
      [
        'Desafio diário e quebra-cabeças sem fim nos níveis Fácil, Médio, Difícil e Especialista',
        'Anotações a lápis que se apagam sozinhas quando você coloca um número',
        'Desfazer, apagar e a contagem de quantos números de cada tipo ainda faltam',
        'Mostre os erros durante o jogo ou desligue para resolver no modo puro',
        'Pausa que esconde a grade, um cronômetro que para quando você sai e melhores tempos por nível',
        'Seu jogo é salvo assim que você faz uma jogada',
        'Em 34 idiomas, com aparência clara e escura, áreas de toque grandes e rótulos do VoiceOver',
        'Sem anúncios, sem conta e sem precisar de internet',
      ],
      'Continue de onde parou no ônibus, no avião ou numa cabana sem sinal. O Gridwell é gratuito.',
    ),
  },
  'pt-PT': {
    title: 'Sudoku Offline: Gridwell',
    subtitle: 'Desafio diário, sem anúncios',
    promoText: 'Um sudoku tranquilo que funciona em qualquer lugar: um novo desafio por dia, quatro níveis, notas a lápis e anular. Sem anúncios, sem conta, sem internet.',
    keywords: ['números', 'lógica', 'mente', 'clássico', 'notas', 'fácil', 'difícil', 'perito', 'relaxar', 'modo de voo', 'jogo', 'grelha', 'passatempo'],
    releaseNotes:
      '• O Gridwell fala agora a sua língua: 34 idiomas, com etiquetas do VoiceOver incluídas\n• Pausa esconde a grelha e para o relógio\n• Um novo dia abre o novo desafio diário quando o de ontem está concluído\n• Com Mostrar erros desligado, os números repetidos numa linha, coluna ou bloco continuam assinalados\n• Uma marca de Novo recorde quando bate o seu melhor tempo num nível\n• As estatísticas e o cabeçalho mantêm-se arrumados com texto grande',
    description: d(
      'O Gridwell é o sudoku como deve ser: uma grelha limpa, um lápis e mais nada.\n\nCada puzzle é criado no seu telemóvel e verificado para ter exatamente uma solução, por isso resolve com lógica, nunca ao acaso. Todas as manhãs há um novo desafio diário à sua espera, até em modo de voo.',
      [
        'Desafio diário e puzzles sem fim nos níveis Fácil, Médio, Difícil e Perito',
        'Notas a lápis que se apagam sozinhas quando coloca um número',
        'Anular, apagar e a contagem de quantos números de cada tipo faltam',
        'Mostre os erros enquanto joga ou desligue para resolver em modo puro',
        'Pausa que esconde a grelha, um cronómetro que para quando sai e melhores tempos por nível',
        'O seu jogo é guardado assim que faz uma jogada',
        'Em 34 idiomas, com aspeto claro e escuro, áreas de toque grandes e etiquetas do VoiceOver',
        'Sem anúncios, sem conta e sem precisar de internet',
      ],
      'Retome onde ficou no comboio, no avião ou numa cabana sem rede. O Gridwell é gratuito.',
    ),
  },
  it: {
    title: 'Sudoku Offline: Gridwell',
    subtitle: 'Sfida del giorno, senza ads',
    promoText: 'Un sudoku rilassante che funziona ovunque: una nuova sfida ogni giorno, quattro livelli, appunti a matita e annulla. Niente pubblicità, niente account, niente internet.',
    keywords: ['numeri', 'logica', 'mente', 'classico', 'appunti', 'facile', 'difficile', 'esperto', 'relax', 'modalità aereo', 'gioco', 'griglia'],
    releaseNotes:
      '• Gridwell ora parla la tua lingua: 34 lingue, comprese le etichette di VoiceOver\n• Pausa nasconde la griglia e ferma il cronometro\n• Un nuovo giorno apre la nuova sfida giornaliera quando hai finito quella di ieri\n• Con Mostra errori disattivato, i numeri ripetuti in una riga, colonna o riquadro restano segnalati\n• Un segno Nuovo record quando batti il tuo miglior tempo di un livello\n• Statistiche e intestazione restano in ordine anche con testo grande',
    description: d(
      'Gridwell è il sudoku come dovrebbe essere: una griglia pulita, una matita e nient’altro.\n\nOgni schema viene creato sul tuo telefono e controllato perché abbia una sola soluzione, così risolvi con la logica, mai tirando a indovinare. Ogni mattina ti aspetta una nuova sfida giornaliera, anche in modalità aereo.',
      [
        'Sfida giornaliera e schemi infiniti di livello Facile, Medio, Difficile ed Esperto',
        'Appunti a matita che si cancellano da soli quando inserisci un numero',
        'Annulla, cancella e il conteggio di quanti numeri di ciascun tipo restano',
        'Mostra gli errori mentre giochi, oppure disattivali per una soluzione pura',
        'Pausa che nasconde la griglia, un cronometro che si ferma quando esci e migliori tempi per livello',
        'La partita viene salvata appena fai una mossa',
        'In 34 lingue, con aspetto chiaro e scuro, aree di tocco ampie ed etichette di VoiceOver',
        'Niente pubblicità, niente account e niente internet',
      ],
      'Riprendi da dove avevi lasciato sul treno, in aereo o in una baita senza campo. Gridwell è gratuito.',
    ),
  },
  'nl-NL': {
    title: 'Sudoku Offline: Gridwell',
    subtitle: 'Dagpuzzel, geen advertenties',
    promoText: 'Een rustige sudoku die overal werkt: elke dag een nieuwe puzzel, vier niveaus, potloodnotities en ongedaan maken. Geen reclame, geen account, geen internet nodig.',
    keywords: ['cijfers', 'logica', 'klassiek', 'notities', 'makkelijk', 'moeilijk', 'expert', 'ontspannen', 'vliegtuigmodus', 'spel'],
    releaseNotes:
      '• Gridwell spreekt nu jouw taal: 34 talen, inclusief VoiceOver-labels\n• Pauze verbergt het raster en stopt de klok\n• Een nieuwe dag opent de nieuwe dagpuzzel zodra die van gisteren klaar is\n• Met Toon fouten uit blijven cijfers die dubbel staan in een rij, kolom of blok toch gemarkeerd\n• Een markering Nieuw record als je je snelste tijd voor een niveau verbetert\n• Statistieken en de kop blijven netjes bij grote tekst',
    description: d(
      'Gridwell is sudoku zoals het hoort: een schoon raster, een potlood en verder niets.\n\nElke puzzel wordt op je telefoon gemaakt en gecontroleerd op precies één oplossing, dus je lost op met logica en nooit door te gokken. Elke ochtend wacht er een nieuwe dagpuzzel, zelfs in vliegtuigmodus.',
      [
        'Dagpuzzel, plus eindeloos veel puzzels op Makkelijk, Gemiddeld, Moeilijk en Expert',
        'Potloodnotities die vanzelf verdwijnen als je een cijfer plaatst',
        'Ongedaan maken, wissen en een teller van hoeveel cijfers van elk soort nog over zijn',
        'Toon fouten tijdens het spelen, of zet het uit voor puur oplossen',
        'Pauze die het raster verbergt, een timer die stopt als je weggaat en beste tijden per niveau',
        'Je spel wordt bewaard zodra je een zet doet',
        'In 34 talen, met lichte en donkere weergave, grote tikvlakken en VoiceOver-labels',
        'Geen reclame, geen account en geen internet nodig',
      ],
      'Ga verder waar je bleef in de trein, in het vliegtuig of in een hut zonder bereik. Gridwell is gratis.',
    ),
  },
  sv: {
    title: 'Sudoku Offline: Gridwell',
    subtitle: 'Dagens pussel, inga annonser',
    promoText: 'Ett lugnt sudoku som fungerar överallt: ett nytt dagligt pussel, fyra nivåer, pennanteckningar och ångra. Inga annonser, inget konto, inget internet behövs.',
    keywords: ['siffror', 'logik', 'hjärngympa', 'klassiskt', 'anteckningar', 'lätt', 'svår', 'expert', 'koppla av', 'flygplansläge', 'spel'],
    releaseNotes:
      '• Gridwell talar nu ditt språk: 34 språk, inklusive VoiceOver-etiketter\n• Paus döljer rutnätet och stoppar klockan\n• En ny dag öppnar det nya dagliga pusslet när gårdagens är klart\n• Med Visa fel avstängt markeras siffror som upprepas i en rad, kolumn eller ruta ändå\n• En markering för Nytt rekord när du slår din snabbaste tid på en nivå\n• Statistiken och rubriken håller sig prydliga vid stor text',
    description: d(
      'Gridwell är sudoku som det ska vara: ett rent rutnät, en penna och inget annat.\n\nVarje pussel skapas i din telefon och kontrolleras så att det har exakt en lösning, så du löser med logik och aldrig genom att gissa. Varje morgon väntar ett nytt dagligt pussel, även i flygplansläge.',
      [
        'Dagligt pussel och oändligt med pussel på nivåerna Lätt, Medel, Svår och Expert',
        'Pennanteckningar som rensar sig själva när du sätter en siffra',
        'Ångra, radera och en räknare för hur många av varje siffra som återstår',
        'Visa fel medan du spelar, eller stäng av för ett rent lösande',
        'Paus som döljer rutnätet, en timer som stannar när du lämnar och bästa tider per nivå',
        'Ditt spel sparas i samma stund som du gör ett drag',
        'På 34 språk, med ljust och mörkt utseende, stora tryckytor och VoiceOver-etiketter',
        'Inga annonser, inget konto, ingen spårning och inget internet behövs',
      ],
      'Fortsätt där du slutade på tåget, på flyget eller i en stuga utan täckning. Gridwell är gratis.',
    ),
  },
  da: {
    title: 'Sudoku Offline: Gridwell',
    subtitle: 'Dagens opgave, uden reklamer',
    promoText: 'En rolig sudoku, der virker overalt: en ny daglig opgave, fire sværhedsgrader, blyantnoter og fortryd. Ingen reklamer, ingen konto, intet internet nødvendigt.',
    keywords: ['tal', 'logik', 'hjernegymnastik', 'klassisk', 'noter', 'let', 'svær', 'ekspert', 'slap af', 'flytilstand', 'spil', 'gitter'],
    releaseNotes:
      '• Gridwell taler nu dit sprog: 34 sprog, inklusive VoiceOver-etiketter\n• Pause skjuler gitteret og stopper uret\n• En ny dag åbner den nye daglige opgave, når gårsdagens er færdig\n• Når Vis fejl er slået fra, markeres tal, der gentages i en række, kolonne eller boks, stadig\n• Et mærke for Ny rekord, når du slår din hurtigste tid på en sværhedsgrad\n• Statistik og overskrift forbliver ryddelige ved stor tekst',
    description: d(
      'Gridwell er sudoku, som det bør være: et rent gitter, en blyant og intet andet.\n\nHver opgave laves på din telefon og kontrolleres for, at den har præcis én løsning, så du løser med logik og aldrig ved at gætte. Hver morgen venter en ny daglig opgave, også i flytilstand.',
      [
        'Daglig opgave og uendeligt mange opgaver på niveauerne Let, Mellem, Svær og Ekspert',
        'Blyantnoter, der rydder sig selv, når du sætter et tal',
        'Fortryd, slet og en tæller for, hvor mange af hvert tal der er tilbage',
        'Vis fejl undervejs, eller slå det fra for ren løsning',
        'Pause, der skjuler gitteret, et ur, der stopper, når du går, og bedste tider pr. niveau',
        'Dit spil gemmes, så snart du tager et træk',
        'På 34 sprog, med lyst og mørkt udseende, store trykflader og VoiceOver-etiketter',
        'Ingen reklamer, ingen konto, ingen sporing og intet internet nødvendigt',
      ],
      'Fortsæt, hvor du slap, i toget, i flyet eller i en hytte uden dækning. Gridwell er gratis.',
    ),
  },
  no: {
    title: 'Sudoku Offline: Gridwell',
    subtitle: 'Dagens oppgave, uten reklame',
    promoText: 'En rolig sudoku som fungerer overalt: en ny daglig oppgave, fire nivåer, blyantnotater og angre. Ingen reklame, ingen konto, ikke noe internett nødvendig.',
    keywords: ['tall', 'logikk', 'hjernetrim', 'klassisk', 'notater', 'lett', 'vanskelig', 'ekspert', 'slappe av', 'flymodus', 'spill', 'rutenett'],
    releaseNotes:
      '• Gridwell snakker nå språket ditt: 34 språk, inkludert VoiceOver-etiketter\n• Pause skjuler rutenettet og stopper klokken\n• En ny dag åpner den nye daglige oppgaven når gårsdagens er ferdig\n• Med Vis feil slått av markeres tall som gjentas i en rad, kolonne eller boks fortsatt\n• Et merke for Ny rekord når du slår din raskeste tid på et nivå\n• Statistikk og overskrift holder seg ryddige ved stor tekst',
    description: d(
      'Gridwell er sudoku slik det bør være: et rent rutenett, en blyant og ingenting annet.\n\nHver oppgave lages på telefonen din og kontrolleres for at den har nøyaktig én løsning, så du løser med logikk og aldri ved å gjette. Hver morgen venter en ny daglig oppgave, også i flymodus.',
      [
        'Daglig oppgave og uendelig mange oppgaver på nivåene Lett, Middels, Vanskelig og Ekspert',
        'Blyantnotater som rydder seg selv når du setter et tall',
        'Angre, slett og en teller for hvor mange av hvert tall som er igjen',
        'Vis feil underveis, eller slå det av for ren løsning',
        'Pause som skjuler rutenettet, en klokke som stopper når du forlater appen og beste tider per nivå',
        'Spillet lagres så snart du gjør et trekk',
        'På 34 språk, med lyst og mørkt utseende, store trykkflater og VoiceOver-etiketter',
        'Ingen reklame, ingen konto, ingen sporing og ikke noe internett nødvendig',
      ],
      'Fortsett der du slapp, på toget, på flyet eller i en hytte uten dekning. Gridwell er gratis.',
    ),
  },
  fi: {
    title: 'Sudoku ilman nettiä: Gridwell',
    subtitle: 'Päivän tehtävä, ei mainoksia',
    promoText: 'Rauhallinen sudoku, joka toimii missä vain: uusi päivän tehtävä, neljä tasoa, lyijykynämuistiinpanot ja kumoa. Ei mainoksia, ei tiliä, ei internetiä.',
    keywords: ['numerot', 'logiikka', 'aivot', 'klassinen', 'muistiinpanot', 'helppo', 'vaikea', 'lentotila', 'peli'],
    releaseNotes:
      '• Gridwell puhuu nyt kieltäsi: 34 kieltä, myös VoiceOver-selitteet\n• Tauko piilottaa ruudukon ja pysäyttää kellon\n• Uusi päivä avaa uuden päivän tehtävän, kun eilinen on ratkaistu\n• Kun Näytä virheet on pois päältä, rivillä, sarakkeella tai ruudukossa toistuvat numerot merkitään silti\n• Uusi ennätys -merkki, kun rikot tason nopeimman aikasi\n• Tilastot ja otsikko pysyvät siisteinä suurella tekstikoolla',
    description: d(
      'Gridwell on sudoku sellaisena kuin sen pitää olla: selkeä ruudukko, lyijykynä eikä mitään muuta.\n\nJokainen tehtävä luodaan puhelimessasi ja tarkistetaan niin, että siinä on täsmälleen yksi ratkaisu. Ratkaiset siis logiikalla etkä koskaan arvaamalla. Joka aamu odottaa uusi päivän tehtävä, myös lentotilassa.',
      [
        'Päivän tehtävä sekä loputtomasti tehtäviä tasoilla Helppo, Keskitaso, Vaikea ja Asiantuntija',
        'Lyijykynämuistiinpanot, jotka tyhjenevät itsestään, kun asetat numeron',
        'Kumoa, pyyhi ja laskuri siitä, montako kutakin numeroa on vielä jäljellä',
        'Näytä virheet pelatessa tai kytke pois puhdasta ratkaisemista varten',
        'Tauko, joka piilottaa ruudukon, ajastin, joka pysähtyy kun poistut, ja parhaat ajat tasoittain',
        'Peli tallentuu heti, kun teet siirron',
        '34 kielellä, vaalealla ja tummalla ulkoasulla, isoilla kosketusalueilla ja VoiceOver-selitteillä',
        'Ei mainoksia, ei tiliä, ei seurantaa eikä internetiä',
      ],
      'Jatka siitä mihin jäit junassa, lentokoneessa tai mökillä ilman kenttää. Gridwell on ilmainen.',
    ),
  },
  pl: {
    title: 'Sudoku Offline: Gridwell',
    subtitle: 'Codzienne zagadki, bez reklam',
    promoText: 'Spokojne sudoku, które działa wszędzie: nowa codzienna łamigłówka, cztery poziomy, notatki ołówkiem i cofanie. Bez reklam, bez konta, bez internetu.',
    keywords: ['cyfry', 'liczby', 'logika', 'umysł', 'klasyczne', 'notatki', 'łatwe', 'trudne', 'ekspert', 'relaks', 'tryb samolotowy', 'gra'],
    releaseNotes:
      '• Gridwell mówi teraz w Twoim języku: 34 języki, także etykiety VoiceOver\n• Pauza ukrywa planszę i zatrzymuje zegar\n• Nowy dzień otwiera nową łamigłówkę dnia, gdy wczorajsza jest ukończona\n• Przy wyłączonym pokazywaniu błędów powtórzone cyfry w wierszu, kolumnie lub bloku nadal są zaznaczane\n• Znacznik Nowy rekord, gdy pobijesz swój najlepszy czas na danym poziomie\n• Statystyki i nagłówek pozostają czytelne przy dużym tekście',
    description: d(
      'Gridwell to sudoku takie, jakie powinno być: czysta plansza, ołówek i nic więcej.\n\nKażda łamigłówka powstaje w Twoim telefonie i jest sprawdzana pod kątem dokładnie jednego rozwiązania, więc rozwiązujesz ją logiką, a nie zgadując. Każdego ranka czeka nowa łamigłówka dnia, nawet w trybie samolotowym.',
      [
        'Łamigłówka dnia oraz niekończące się łamigłówki na poziomach Łatwy, Średni, Trudny i Ekspert',
        'Notatki ołówkiem, które znikają same, gdy wpiszesz cyfrę',
        'Cofnij, wymaż i licznik pokazujący, ile cyfr każdego rodzaju zostało',
        'Pokazuj błędy na bieżąco albo wyłącz to dla czystego rozwiązywania',
        'Pauza ukrywająca planszę, czasomierz, który zatrzymuje się po wyjściu, i najlepsze czasy na każdym poziomie',
        'Twoja gra zapisuje się w chwili wykonania ruchu',
        'W 34 językach, z jasnym i ciemnym wyglądem, dużymi polami dotyku i etykietami VoiceOver',
        'Bez reklam, bez konta, bez śledzenia i bez potrzeby internetu',
      ],
      'Wróć do gry tam, gdzie skończyłeś, w pociągu, w samolocie albo w chacie bez zasięgu. Gridwell jest bezpłatny.',
    ),
  },
  'en-GB': en({
    plane: 'flight',
    planeNoun: 'plane',
    keywords: ['notes', 'expert', 'easy', 'hard', 'numbers', 'logic', 'brain', 'classic', 'pencil', 'mind', 'calm', 'relax', 'aeroplane', 'game', 'grid', 'board'],
  }),
  'en-AU': en({
    plane: 'flight',
    planeNoun: 'plane',
    keywords: ['notes', 'expert', 'easy', 'hard', 'numbers', 'logic', 'brain', 'classic', 'pencil', 'mind', 'calm', 'relax', 'aeroplane', 'game', 'grid', 'board'],
  }),
  'en-CA': en({
    plane: 'airplane',
    planeNoun: 'plane',
    keywords: ['notes', 'expert', 'easy', 'hard', 'numbers', 'logic', 'brain', 'classic', 'pencil', 'mind', 'calm', 'relax', 'airplane', 'game', 'grid', 'board'],
  }),
  ca: {
    title: 'Sudoku Offline: Gridwell',
    subtitle: 'Repte diari, sense anuncis',
    promoText: 'Un sudoku tranquil que funciona a qualsevol lloc: un repte nou cada dia, quatre nivells, notes a llapis i desfer. Sense anuncis, sense compte, sense internet.',
    keywords: ['números', 'lògica', 'ment', 'clàssic', 'notes', 'fàcil', 'difícil', 'expert', 'relaxar', 'mode avió', 'joc', 'quadrícula'],
    releaseNotes:
      '• Gridwell ja parla el teu idioma: 34 idiomes, amb etiquetes de VoiceOver incloses\n• Pausa amaga la quadrícula i atura el rellotge\n• Un dia nou obre el repte diari nou quan has acabat el d’ahir\n• Amb Mostra els errors desactivat, els nombres repetits en una fila, columna o bloc continuen marcats\n• Una marca de Nou rècord quan superes el teu millor temps d’un nivell\n• Les estadístiques i la capçalera es mantenen ordenades amb text gran',
    description: d(
      'Gridwell és el sudoku com ha de ser: una quadrícula neta, un llapis i res més.\n\nCada trencaclosques es crea al teu telèfon i es comprova que tingui una única solució, així que resols amb lògica, mai a l’encert. Cada matí t’espera un repte diari nou, fins i tot en mode avió.',
      [
        'Repte diari i trencaclosques sense fi de nivell Fàcil, Mitjà, Difícil i Expert',
        'Notes a llapis que s’esborren soles quan col·loques un número',
        'Desfer, esborrar i un recompte de quants números de cada tipus en queden',
        'Mostra els errors sobre la marxa o desactiva-ho per resoldre a pèl',
        'Pausa que amaga la quadrícula, un cronòmetre que s’atura quan surts i millors temps per nivell',
        'La teva partida es desa en el moment que fas un moviment',
        'En 34 idiomes, amb aspecte clar i fosc, zones tàctils grans i etiquetes de VoiceOver',
        'Sense anuncis, sense compte, sense seguiment i sense internet',
      ],
      'Continua on ho vas deixar al tren, a l’avió o en una cabana sense cobertura. Gridwell és gratuït.',
    ),
  },
  ro: {
    title: 'Sudoku Offline: Gridwell',
    subtitle: 'Puzzle zilnic, fără reclame',
    promoText: 'Un sudoku liniștit care merge oriunde: un puzzle nou în fiecare zi, patru niveluri, notițe în creion și anulare. Fără reclame, fără cont, fără internet.',
    keywords: ['numere', 'logică', 'minte', 'clasic', 'notițe', 'ușor', 'greu', 'expert', 'relaxare', 'mod avion', 'joc', 'grilă', 'rebus', 'wifi'],
    releaseNotes:
      '• Gridwell vorbește acum limba ta: 34 de limbi, inclusiv etichetele VoiceOver\n• Pauza ascunde grila și oprește ceasul\n• O zi nouă deschide noul puzzle zilnic după ce l-ai terminat pe cel de ieri\n• Cu Arată greșelile dezactivat, cifrele repetate pe un rând, o coloană sau un bloc sunt totuși marcate\n• Un semn Record nou când îți bați cel mai bun timp la un nivel\n• Statisticile și antetul rămân ordonate la text mare',
    description: d(
      'Gridwell este sudoku așa cum trebuie să fie: o grilă curată, un creion și nimic altceva.\n\nFiecare puzzle este creat pe telefonul tău și verificat să aibă exact o soluție, așa că rezolvi cu logică, niciodată ghicind. În fiecare dimineață te așteaptă un puzzle zilnic nou, chiar și în modul avion.',
      [
        'Puzzle zilnic și puzzle-uri nesfârșite la nivelurile Ușor, Mediu, Greu și Expert',
        'Notițe în creion care se șterg singure când pui o cifră',
        'Anulare, ștergere și un contor al câte cifre din fiecare au mai rămas',
        'Arată greșelile pe parcurs sau dezactivează opțiunea pentru o rezolvare pură',
        'Pauză care ascunde grila, un cronometru care se oprește când ieși și cele mai bune timpuri pe nivel',
        'Jocul tău se salvează în clipa în care faci o mutare',
        'În 34 de limbi, cu aspect deschis și închis, zone de atingere mari și etichete VoiceOver',
        'Fără reclame, fără cont, fără urmărire și fără internet',
      ],
      'Continuă de unde ai rămas în tren, în avion sau într-o cabană fără semnal. Gridwell este gratuit.',
    ),
  },
};
