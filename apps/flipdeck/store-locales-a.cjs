// Translated App Store listings for Flipdeck, part A, written natively on 2026-12-19; native-speaker review pending.

/** Joins intro, bullets and closing into one description. */
function d(intro, bullets, closing) {
  return [intro, '', ...bullets.map((b) => `• ${b}`), '', closing].join('\n');
}

const enRelease = `Flipdeck now speaks 34 languages. Search the cards in any deck. Paste shows a preview of the cards before you add them. Every card shows its status with a symbol: new, due, or the days until it comes back.`;

const enDescription = (verb) =>
  d(
    `Flipdeck is flashcards that remember for you.\n\nMake a deck, add cards, and ${verb}. After each card you say how it went (Again, Good or Easy) and Flipdeck decides when you should see it again: soon if it was hard, much later if it was easy. That is spaced repetition, and it works without a connection.`,
    [
      `Decks of cards, as many as you like`,
      `Add cards one by one, or paste a list: "hola - hello", with a preview (cards already in the deck are skipped)`,
      `A Today screen that counts the cards due, with your streak`,
      `Study mode with Again, Good and Easy, and the next interval shown`,
      `Undo a grade you tapped by mistake`,
      `A daily limit on new cards, so a big deck never floods you`,
      `Search a deck, edit or delete any card, rename or share a deck as plain text`,
      `In 34 languages, with light and dark appearance, large text and VoiceOver labels`,
      `No ads or account. Study works offline. Anonymous usage statistics (app opens, session length and feature counts) are sent to our server by default and can be turned off in Settings.`,
    ],
    `Your cards stay on your phone. Flipdeck has no ready-made content: you write the cards. Flipdeck is free.`,
  );

const en = (o) => ({
  title: `Offline Flashcards: Flipdeck`,
  subtitle: o.subtitle,
  promoText: `Make decks, paste a list, and study the cards that are due. Spaced repetition decides when you see each card again. No ads, no account, no internet needed.`,
  keywords: o.keywords,
  description: enDescription(o.verb),
  releaseNotes: enRelease,
});

module.exports = {
  'de-DE': {
    title: `Karteikarten: Flipdeck`,
    subtitle: `Lernen mit Spaced Repetition`,
    promoText: `Erstelle Stapel, füge eine Liste ein und lerne die fälligen Karten. Spaced Repetition bestimmt, wann du jede Karte wiedersiehst. Ohne Werbung, Konto und Internet.`,
    keywords: ['vokabeln', 'lernkarten', 'vokabeltrainer', 'offline', 'prüfung', 'sprachen', 'merken', 'wiederholen', 'quiz', 'abitur'],
    description: d(
      `Flipdeck sind Karteikarten, die sich für dich merken, wann du was wiederholen solltest.\n\nErstelle einen Stapel, füge Karten hinzu und lerne. Nach jeder Karte sagst du, wie es lief (Nochmal, Gut oder Leicht), und Flipdeck entscheidet, wann du sie wiedersiehst: bald, wenn es schwer war, viel später, wenn es leicht war. Das ist Spaced Repetition, und es funktioniert ohne Verbindung.`,
      [
        `Kartenstapel, so viele du willst`,
        `Karten einzeln hinzufügen oder eine Liste einfügen: „hola - hello“, mit Vorschau (Karten, die schon im Stapel sind, werden übersprungen)`,
        `Ein Heute-Bildschirm, der die fälligen Karten zählt, samt deiner Serie`,
        `Lernmodus mit Nochmal, Gut und Leicht, und dem nächsten Abstand`,
        `Eine versehentliche Bewertung rückgängig machen`,
        `Ein Tageslimit für neue Karten, damit dich ein großer Stapel nie überrollt`,
        `Einen Stapel durchsuchen, Karten bearbeiten oder löschen, Stapel umbenennen oder als reinen Text teilen`,
        `In 34 Sprachen, mit hellem und dunklem Design, großer Schrift und VoiceOver-Beschriftungen`,
        `Keine Werbung, kein Konto und kein Internet nötig`,
      ],
      `Deine Karten bleiben auf deinem Telefon. Flipdeck hat keine fertigen Inhalte: Du schreibst die Karten selbst. Flipdeck ist kostenlos.`,
    ),
    releaseNotes: `Flipdeck spricht jetzt 34 Sprachen. Durchsuche die Karten in jedem Stapel. Beim Einfügen siehst du vorab eine Vorschau der Karten, bevor du sie hinzufügst. Jede Karte zeigt ihren Status mit einem Symbol: neu, fällig oder die Tage, bis sie wiederkommt.`,
  },

  'fr-FR': {
    title: `Cartes mémoire: Flipdeck`,
    subtitle: `Révisez en répétition espacée`,
    promoText: `Créez des paquets, collez une liste et révisez les cartes du jour. La répétition espacée décide quand revoir chaque carte. Sans pub, sans compte, sans internet.`,
    keywords: ['flashcards', 'vocabulaire', 'mémoriser', 'apprendre', 'langue', 'quiz', 'examen', 'bac', 'hors ligne', 'mémoire', 'fiches', 'paquet'],
    description: d(
      `Flipdeck, ce sont des cartes mémoire qui se souviennent pour vous.\n\nCréez un paquet, ajoutez des cartes et révisez. Après chaque carte, vous dites comment ça s'est passé (À revoir, Bien ou Facile) et Flipdeck choisit quand vous la reverrez : bientôt si c'était difficile, bien plus tard si c'était facile. C'est la répétition espacée, et elle fonctionne sans connexion.`,
      [
        `Des paquets de cartes, autant que vous voulez`,
        `Ajoutez les cartes une à une, ou collez une liste : « hola - hello », avec aperçu (les cartes déjà dans le paquet sont ignorées)`,
        `Un écran Aujourd'hui qui compte les cartes à revoir, avec votre série`,
        `Un mode révision avec À revoir, Bien et Facile, et l'intervalle suivant affiché`,
        `Annulez une note tapée par erreur`,
        `Une limite quotidienne de nouvelles cartes, pour qu'un gros paquet ne vous submerge jamais`,
        `Recherchez dans un paquet, modifiez ou supprimez une carte, renommez ou partagez un paquet en texte brut`,
        `En 34 langues, avec apparence claire et sombre, grand texte et libellés VoiceOver`,
        `Sans pub, sans compte et sans internet`,
      ],
      `Vos cartes restent sur votre téléphone. Flipdeck n'a aucun contenu prêt à l'emploi : c'est vous qui écrivez les cartes. Flipdeck est gratuit.`,
    ),
    releaseNotes: `Flipdeck parle désormais 34 langues. Recherchez les cartes de n'importe quel paquet. Le collage affiche un aperçu des cartes avant de les ajouter. Chaque carte montre son état avec un symbole : nouvelle, à revoir, ou le nombre de jours avant son retour.`,
  },

  'fr-CA': {
    title: `Cartes éclair: Flipdeck`,
    subtitle: `Étudiez en répétition espacée`,
    promoText: `Créez des paquets, collez une liste et étudiez les cartes du jour. La répétition espacée décide quand revoir chaque carte. Sans pub, sans compte, sans Internet.`,
    keywords: ['cartes mémoire', 'flashcards', 'vocabulaire', 'mémoriser', 'apprendre', 'langue', 'quiz', 'examen', 'hors ligne', 'fiches'],
    description: d(
      `Flipdeck, ce sont des cartes éclair qui se souviennent pour vous.\n\nCréez un paquet, ajoutez des cartes et étudiez. Après chaque carte, vous indiquez comment ça s'est passé (À revoir, Bien ou Facile) et Flipdeck choisit quand vous la reverrez : bientôt si c'était difficile, beaucoup plus tard si c'était facile. C'est la répétition espacée, et elle fonctionne sans connexion.`,
      [
        `Des paquets de cartes, autant que vous voulez`,
        `Ajoutez les cartes une par une, ou collez une liste : « hola - hello », avec aperçu (les cartes déjà dans le paquet sont ignorées)`,
        `Un écran Aujourd'hui qui compte les cartes à revoir, avec votre série`,
        `Un mode étude avec À revoir, Bien et Facile, et l'intervalle suivant affiché`,
        `Annulez une réponse choisie par erreur`,
        `Une limite quotidienne de nouvelles cartes, pour qu'un gros paquet ne vous submerge jamais`,
        `Cherchez dans un paquet, modifiez ou supprimez une carte, renommez ou partagez un paquet en texte brut`,
        `En 34 langues, avec apparence claire et sombre, grand texte et étiquettes VoiceOver`,
        `Sans pub, sans compte et sans Internet`,
      ],
      `Vos cartes restent sur votre téléphone. Flipdeck n'a aucun contenu prêt à l'emploi : c'est vous qui écrivez les cartes. Flipdeck est gratuit.`,
    ),
    releaseNotes: `Flipdeck parle maintenant 34 langues. Cherchez les cartes de n'importe quel paquet. Le collage affiche un aperçu des cartes avant de les ajouter. Chaque carte montre son état avec un symbole : nouvelle, à revoir, ou le nombre de jours avant son retour.`,
  },

  'es-ES': {
    title: `Flashcards: Flipdeck`,
    subtitle: `Estudia con repaso espaciado`,
    promoText: `Crea mazos, pega una lista y estudia las tarjetas que toca repasar. El repaso espaciado decide cuándo vuelves a ver cada una. Sin anuncios, sin cuenta, sin internet.`,
    keywords: ['tarjetas', 'memorizar', 'vocabulario', 'idiomas', 'aprender', 'palabras', 'examen', 'oposiciones', 'selectividad', 'mazo'],
    description: d(
      `Flipdeck son tarjetas de estudio que recuerdan por ti.\n\nCrea un mazo, añade tarjetas y estudia. Después de cada tarjeta dices cómo te ha ido (Otra vez, Bien o Fácil) y Flipdeck decide cuándo debes volver a verla: pronto si costó, mucho más tarde si fue fácil. Eso es el repaso espaciado, y funciona sin conexión.`,
      [
        `Mazos de tarjetas, todos los que quieras`,
        `Añade tarjetas una a una, o pega una lista: «hola - hello», con vista previa (las tarjetas que ya están en el mazo se omiten)`,
        `Una pantalla Hoy que cuenta las tarjetas pendientes, con tu racha`,
        `Modo de estudio con Otra vez, Bien y Fácil, y el siguiente intervalo a la vista`,
        `Deshaz una valoración que tocaste por error`,
        `Un límite diario de tarjetas nuevas, para que un mazo grande nunca te desborde`,
        `Busca en un mazo, edita o elimina cualquier tarjeta, cambia el nombre de un mazo o compártelo como texto sin formato`,
        `En 34 idiomas, con apariencia clara y oscura, texto grande y etiquetas de VoiceOver`,
        `Sin anuncios, sin cuenta, sin seguimiento y sin necesidad de internet`,
      ],
      `Tus tarjetas se quedan en tu teléfono. Flipdeck no trae contenido hecho: las tarjetas las escribes tú. Flipdeck es gratis.`,
    ),
    releaseNotes: `Flipdeck ahora habla 34 idiomas. Busca entre las tarjetas de cualquier mazo. Al pegar, ves una vista previa de las tarjetas antes de añadirlas. Cada tarjeta muestra su estado con un símbolo: nueva, pendiente o los días que faltan para que vuelva.`,
  },

  'es-MX': {
    title: `Tarjetas de estudio: Flipdeck`,
    subtitle: `Repaso espaciado, sin internet`,
    promoText: `Crea mazos, pega una lista y estudia las tarjetas que toca repasar. El repaso espaciado decide cuándo vuelves a ver cada una. Sin anuncios, sin cuenta, sin internet.`,
    keywords: ['flashcards', 'memorizar', 'vocabulario', 'idiomas', 'aprender', 'palabras', 'quiz', 'examen', 'prepa', 'memoria', 'mazo'],
    description: d(
      `Flipdeck son tarjetas de estudio que recuerdan por ti.\n\nCrea un mazo, agrega tarjetas y estudia. Después de cada tarjeta dices cómo te fue (Otra vez, Bien o Fácil) y Flipdeck decide cuándo debes volver a verla: pronto si estuvo difícil, mucho después si estuvo fácil. Eso es el repaso espaciado, y funciona sin conexión.`,
      [
        `Mazos de tarjetas, todos los que quieras`,
        `Agrega tarjetas una por una, o pega una lista: «hola - hello», con vista previa (las tarjetas que ya están en el mazo se omiten)`,
        `Una pantalla Hoy que cuenta las tarjetas pendientes, con tu racha`,
        `Modo de estudio con Otra vez, Bien y Fácil, y el siguiente intervalo a la vista`,
        `Deshaz una calificación que tocaste por error`,
        `Un límite diario de tarjetas nuevas, para que un mazo grande nunca te abrume`,
        `Busca en un mazo, edita o elimina cualquier tarjeta, cambia el nombre de un mazo o compártelo como texto sin formato`,
        `En 34 idiomas, con apariencia clara y oscura, texto grande y etiquetas de VoiceOver`,
        `Sin anuncios, sin cuenta y sin necesidad de internet`,
      ],
      `Tus tarjetas se quedan en tu celular. Flipdeck no trae contenido hecho: las tarjetas las escribes tú. Flipdeck es gratis.`,
    ),
    releaseNotes: `Flipdeck ahora habla 34 idiomas. Busca entre las tarjetas de cualquier mazo. Al pegar, ves una vista previa de las tarjetas antes de agregarlas. Cada tarjeta muestra su estado con un símbolo: nueva, pendiente o los días que faltan para que regrese.`,
  },

  'pt-BR': {
    title: `Flashcards: Flipdeck`,
    subtitle: `Estude com repetição espaçada`,
    promoText: `Crie baralhos, cole uma lista e estude os cartões do dia. A repetição espaçada decide quando você vê cada cartão de novo. Sem anúncios, sem conta, sem internet.`,
    keywords: ['cartões', 'memorizar', 'vocabulário', 'idiomas', 'aprender', 'palavras', 'quiz', 'prova', 'vestibular', 'enem', 'baralho'],
    description: d(
      `Flipdeck são flashcards que lembram por você.\n\nCrie um baralho, adicione cartões e estude. Depois de cada cartão você diz como foi (De novo, Bom ou Fácil) e o Flipdeck decide quando você deve vê-lo outra vez: em breve se foi difícil, bem mais tarde se foi fácil. Isso é repetição espaçada, e funciona sem conexão.`,
      [
        `Baralhos de cartões, quantos você quiser`,
        `Adicione cartões um a um, ou cole uma lista: "hola - hello", com pré-visualização (cartões que já estão no baralho são ignorados)`,
        `Uma tela Hoje que conta os cartões pendentes, com a sua sequência`,
        `Modo de estudo com De novo, Bom e Fácil, e o próximo intervalo à vista`,
        `Desfaça uma avaliação que você tocou por engano`,
        `Um limite diário de cartões novos, para um baralho grande nunca te sobrecarregar`,
        `Busque em um baralho, edite ou exclua qualquer cartão, renomeie ou compartilhe um baralho como texto simples`,
        `Em 34 idiomas, com aparência clara e escura, texto grande e rótulos do VoiceOver`,
        `Sem anúncios, sem conta e sem precisar de internet`,
      ],
      `Seus cartões ficam no seu celular. O Flipdeck não traz conteúdo pronto: os cartões, quem escreve é você. O Flipdeck é grátis.`,
    ),
    releaseNotes: `O Flipdeck agora fala 34 idiomas. Busque os cartões de qualquer baralho. Ao colar, você vê uma pré-visualização dos cartões antes de adicioná-los. Cada cartão mostra seu status com um símbolo: novo, pendente ou os dias até ele voltar.`,
  },

  'pt-PT': {
    title: `Cartões de estudo: Flipdeck`,
    subtitle: `Estuda com repetição espaçada`,
    promoText: `Cria baralhos, cola uma lista e estuda os cartões do dia. A repetição espaçada decide quando voltas a ver cada cartão. Sem anúncios, sem conta, sem internet.`,
    keywords: ['flashcards', 'memorizar', 'vocabulário', 'idiomas', 'aprender', 'palavras', 'quiz', 'exame', 'memória', 'baralho'],
    description: d(
      `O Flipdeck são cartões de estudo que se lembram por ti.\n\nCria um baralho, adiciona cartões e estuda. Depois de cada cartão dizes como correu (Outra vez, Bom ou Fácil) e o Flipdeck decide quando o voltas a ver: em breve se foi difícil, muito mais tarde se foi fácil. Isto é repetição espaçada, e funciona sem ligação.`,
      [
        `Baralhos de cartões, quantos quiseres`,
        `Adiciona cartões um a um, ou cola uma lista: "hola - hello", com pré-visualização (os cartões que já estão no baralho são ignorados)`,
        `Um ecrã Hoje que conta os cartões a rever, com a tua sequência`,
        `Modo de estudo com Outra vez, Bom e Fácil, e o intervalo seguinte à vista`,
        `Anula uma avaliação em que tocaste por engano`,
        `Um limite diário de cartões novos, para que um baralho grande nunca te sobrecarregue`,
        `Pesquisa num baralho, edita ou elimina qualquer cartão, muda o nome ou partilha um baralho em texto simples`,
        `Em 34 idiomas, com aspeto claro e escuro, texto grande e etiquetas do VoiceOver`,
        `Sem anúncios, sem conta e sem precisar de internet`,
      ],
      `Os teus cartões ficam no teu telemóvel. O Flipdeck não traz conteúdo pronto: os cartões és tu que os escreves. O Flipdeck é gratuito.`,
    ),
    releaseNotes: `O Flipdeck passa a falar 34 idiomas. Pesquisa os cartões de qualquer baralho. Ao colar, vês uma pré-visualização dos cartões antes de os adicionares. Cada cartão mostra o seu estado com um símbolo: novo, a rever ou os dias até voltar.`,
  },

  it: {
    title: `Flashcard: Flipdeck`,
    subtitle: `Studia a ripetizione spaziata`,
    promoText: `Crea mazzi, incolla un elenco e studia le carte in scadenza. La ripetizione spaziata decide quando rivedere ogni carta. Senza pubblicità, account o internet.`,
    keywords: ['carte', 'memorizzare', 'vocabolario', 'lingue', 'imparare', 'parole', 'quiz', 'esame', 'maturità', 'memoria', 'mazzo'],
    description: d(
      `Flipdeck sono flashcard che ricordano per te.\n\nCrea un mazzo, aggiungi carte e studia. Dopo ogni carta dici com'è andata (Ancora, Bene o Facile) e Flipdeck decide quando rivederla: presto se era difficile, molto più avanti se era facile. È la ripetizione spaziata, e funziona senza connessione.`,
      [
        `Mazzi di carte, quanti ne vuoi`,
        `Aggiungi le carte una alla volta, oppure incolla un elenco: "hola - hello", con anteprima (le carte già presenti nel mazzo vengono saltate)`,
        `Una schermata Oggi che conta le carte da ripassare, con la tua serie`,
        `Modalità studio con Ancora, Bene e Facile, e il prossimo intervallo ben visibile`,
        `Annulla una valutazione toccata per errore`,
        `Un limite giornaliero di carte nuove, così un mazzo grande non ti travolge mai`,
        `Cerca in un mazzo, modifica o elimina qualsiasi carta, rinomina o condividi un mazzo come testo semplice`,
        `In 34 lingue, con aspetto chiaro e scuro, testo grande ed etichette VoiceOver`,
        `Niente pubblicità, niente account e nessun bisogno di internet`,
      ],
      `Le tue carte restano sul tuo telefono. Flipdeck non ha contenuti già pronti: le carte le scrivi tu. Flipdeck è gratis.`,
    ),
    releaseNotes: `Flipdeck ora parla 34 lingue. Cerca tra le carte di qualsiasi mazzo. Incollando, vedi un'anteprima delle carte prima di aggiungerle. Ogni carta mostra il suo stato con un simbolo: nuova, in scadenza o i giorni che mancano al suo ritorno.`,
  },

  'nl-NL': {
    title: `Flashcards: Flipdeck`,
    subtitle: `Leer met gespreide herhaling`,
    promoText: `Maak stapels, plak een lijst en leer de kaartjes die aan de beurt zijn. Gespreide herhaling bepaalt wanneer je elk kaartje weer ziet. Geen reclame, account of internet.`,
    keywords: ['kaartjes', 'woordjes', 'woordenschat', 'talen', 'examen', 'overhoren', 'onthouden', 'offline', 'geheugen', 'quiz'],
    description: d(
      `Flipdeck is flashcards die voor je onthouden.\n\nMaak een stapel, voeg kaartjes toe en leer. Na elk kaartje geef je aan hoe het ging (Opnieuw, Goed of Makkelijk) en Flipdeck bepaalt wanneer je het weer ziet: snel als het moeilijk was, veel later als het makkelijk was. Dat is gespreide herhaling, en het werkt zonder verbinding.`,
      [
        `Stapels kaartjes, zoveel je wilt`,
        `Voeg kaartjes een voor een toe, of plak een lijst: "hola - hello", met voorbeeld (kaartjes die al in de stapel zitten worden overgeslagen)`,
        `Een scherm Vandaag dat de kaartjes telt die aan de beurt zijn, met je reeks`,
        `Leermodus met Opnieuw, Goed en Makkelijk, en het volgende interval in beeld`,
        `Maak een beoordeling ongedaan waar je per ongeluk op tikte`,
        `Een daglimiet voor nieuwe kaartjes, zodat een grote stapel je nooit overspoelt`,
        `Zoek in een stapel, bewerk of verwijder elk kaartje, hernoem een stapel of deel hem als platte tekst`,
        `In 34 talen, met licht en donker uiterlijk, grote tekst en VoiceOver-labels`,
        `Geen advertenties, geen account en geen internet nodig`,
      ],
      `Je kaartjes blijven op je telefoon. Flipdeck heeft geen kant-en-klare inhoud: de kaartjes schrijf je zelf. Flipdeck is gratis.`,
    ),
    releaseNotes: `Flipdeck spreekt nu 34 talen. Zoek in de kaartjes van elke stapel. Bij plakken zie je eerst een voorbeeld van de kaartjes voordat je ze toevoegt. Elk kaartje toont zijn status met een symbool: nieuw, aan de beurt, of het aantal dagen tot het terugkomt.`,
  },

  sv: {
    title: `Flashcards: Flipdeck`,
    subtitle: `Plugga med spaced repetition`,
    promoText: `Skapa lekar, klistra in en lista och öva på korten som är på tur. Spaced repetition avgör när du ser varje kort igen. Inga annonser, inget konto, inget internet.`,
    keywords: ['glosor', 'pluggkort', 'minneskort', 'språk', 'läxor', 'prov', 'tenta', 'minne', 'offline', 'lära', 'quiz', 'kortlek'],
    description: d(
      `Flipdeck är flashcards som kommer ihåg åt dig.\n\nSkapa en kortlek, lägg till kort och öva. Efter varje kort säger du hur det gick (Igen, Bra eller Lätt) och Flipdeck bestämmer när du ska se det igen: snart om det var svårt, mycket senare om det var lätt. Det är spaced repetition, och det fungerar utan uppkoppling.`,
      [
        `Kortlekar, så många du vill`,
        `Lägg till kort ett i taget, eller klistra in en lista: "hola - hello", med förhandsvisning (kort som redan finns i leken hoppas över)`,
        `En Idag-skärm som räknar korten som är på tur, med din svit`,
        `Övningsläge med Igen, Bra och Lätt, och nästa intervall synligt`,
        `Ångra ett betyg du tryckte på av misstag`,
        `En daglig gräns för nya kort, så att en stor kortlek aldrig översköljer dig`,
        `Sök i en kortlek, redigera eller radera vilket kort som helst, byt namn på eller dela en kortlek som ren text`,
        `På 34 språk, med ljust och mörkt utseende, stor text och VoiceOver-etiketter`,
        `Inga annonser, inget konto, ingen spårning och inget internet behövs`,
      ],
      `Dina kort stannar på din telefon. Flipdeck har inget färdigt innehåll: du skriver korten själv. Flipdeck är gratis.`,
    ),
    releaseNotes: `Flipdeck talar nu 34 språk. Sök bland korten i vilken kortlek som helst. Vid inklistring ser du en förhandsvisning av korten innan du lägger till dem. Varje kort visar sin status med en symbol: nytt, på tur eller antal dagar tills det kommer tillbaka.`,
  },

  da: {
    title: `Flashcards: Flipdeck`,
    subtitle: `Lær med spaced repetition`,
    promoText: `Lav bunker, indsæt en liste, og øv de kort, der er til tur. Spaced repetition afgør, hvornår du ser hvert kort igen. Ingen reklamer, ingen konto, intet internet.`,
    keywords: ['glosekort', 'gloser', 'huske', 'sprog', 'ordforråd', 'eksamen', 'quiz', 'offline', 'hukommelse', 'bunke', 'læse', 'kort'],
    description: d(
      `Flipdeck er flashcards, der husker for dig.\n\nLav en bunke, tilføj kort og øv dig. Efter hvert kort siger du, hvordan det gik (Igen, Godt eller Let), og Flipdeck bestemmer, hvornår du skal se det igen: snart, hvis det var svært, meget senere, hvis det var let. Det er spaced repetition, og det virker uden forbindelse.`,
      [
        `Bunker af kort, så mange du vil`,
        `Tilføj kort ét ad gangen, eller indsæt en liste: "hola - hello", med forhåndsvisning (kort, der allerede er i bunken, springes over)`,
        `En I dag-skærm, der tæller de kort, der er til tur, med din stime`,
        `Øvetilstand med Igen, Godt og Let, og det næste interval vist`,
        `Fortryd en bedømmelse, du trykkede på ved en fejl`,
        `En daglig grænse for nye kort, så en stor bunke aldrig oversvømmer dig`,
        `Søg i en bunke, redigér eller slet ethvert kort, omdøb en bunke eller del den som ren tekst`,
        `På 34 sprog, med lyst og mørkt udseende, stor tekst og VoiceOver-etiketter`,
        `Ingen reklamer, ingen konto, ingen sporing og intet internet nødvendigt`,
      ],
      `Dine kort bliver på din telefon. Flipdeck har intet færdigt indhold: du skriver selv kortene. Flipdeck er gratis.`,
    ),
    releaseNotes: `Flipdeck taler nu 34 sprog. Søg i kortene i enhver bunke. Når du indsætter, ser du en forhåndsvisning af kortene, før du tilføjer dem. Hvert kort viser sin status med et symbol: nyt, til tur eller antal dage, til det kommer tilbage.`,
  },

  no: {
    title: `Flashcards: Flipdeck`,
    subtitle: `Studer med spaced repetition`,
    promoText: `Lag kortstokker, lim inn en liste og øv på kortene som står for tur. Spaced repetition avgjør når du ser hvert kort igjen. Ingen reklame, ingen konto, ikke internett.`,
    keywords: ['glosekort', 'gloser', 'huske', 'språk', 'ordforråd', 'eksamen', 'quiz', 'offline', 'hukommelse', 'kortstokk', 'pugge', 'kort', 'lekser'],
    description: d(
      `Flipdeck er flashcards som husker for deg.\n\nLag en kortstokk, legg til kort og øv. Etter hvert kort sier du hvordan det gikk (Igjen, Bra eller Lett), og Flipdeck bestemmer når du skal se det igjen: snart hvis det var vanskelig, mye senere hvis det var lett. Det er spaced repetition, og det fungerer uten nettilkobling.`,
      [
        `Kortstokker, så mange du vil`,
        `Legg til kort ett om gangen, eller lim inn en liste: "hola - hello", med forhåndsvisning (kort som allerede er i stokken, hoppes over)`,
        `En I dag-skjerm som teller kortene som står for tur, med serien din`,
        `Øvemodus med Igjen, Bra og Lett, og neste intervall synlig`,
        `Angre en vurdering du trykket på ved en feil`,
        `En daglig grense for nye kort, så en stor kortstokk aldri overvelder deg`,
        `Søk i en kortstokk, rediger eller slett et hvilket som helst kort, endre navn på eller del en kortstokk som ren tekst`,
        `På 34 språk, med lyst og mørkt utseende, stor tekst og VoiceOver-etiketter`,
        `Ingen reklame, ingen konto, ingen sporing og ikke behov for internett`,
      ],
      `Kortene dine blir på telefonen din. Flipdeck har ikke noe ferdig innhold: du skriver kortene selv. Flipdeck er gratis.`,
    ),
    releaseNotes: `Flipdeck snakker nå 34 språk. Søk i kortene i hvilken som helst kortstokk. Når du limer inn, ser du en forhåndsvisning av kortene før du legger dem til. Hvert kort viser statusen sin med et symbol: nytt, står for tur eller antall dager til det kommer tilbake.`,
  },

  fi: {
    title: `Muistikortit: Flipdeck`,
    subtitle: `Opi hajautetulla kertauksella`,
    promoText: `Tee pakkoja, liitä lista ja harjoittele erääntyvät kortit. Hajautettu kertaus päättää, milloin näet kunkin kortin uudestaan. Ei mainoksia, tiliä eikä nettiä.`,
    keywords: ['korttipakka', 'sanasto', 'sanakoe', 'ulkoa', 'kielet', 'kokeet', 'tentti', 'yo-koe', 'muisti', 'offline', 'harjoittelu', 'sanat'],
    description: d(
      `Flipdeck on muistikortit, jotka muistavat puolestasi.\n\nTee pakka, lisää kortteja ja opiskele. Jokaisen kortin jälkeen kerrot, miten meni (Uudelleen, Hyvä tai Helppo), ja Flipdeck päättää, milloin näet kortin seuraavan kerran: pian, jos se oli vaikea, paljon myöhemmin, jos se oli helppo. Se on hajautettua kertausta, ja se toimii ilman yhteyttä.`,
      [
        `Korttipakkoja niin monta kuin haluat`,
        `Lisää kortit yksi kerrallaan tai liitä lista: "hola - hello", esikatselulla (pakassa jo olevat kortit ohitetaan)`,
        `Tänään-näkymä, joka laskee erääntyvät kortit, sekä putkesi`,
        `Opiskelutila, jossa Uudelleen, Hyvä ja Helppo, ja seuraava väli näkyvissä`,
        `Peru vahingossa napautettu arvio`,
        `Päivittäinen raja uusille korteille, jotta suuri pakka ei koskaan hukuta sinua`,
        `Hae pakasta, muokkaa tai poista mikä tahansa kortti, nimeä pakka uudelleen tai jaa se pelkkänä tekstinä`,
        `34 kielellä, vaaleana ja tummana, isolla tekstillä ja VoiceOver-selitteillä`,
        `Ei mainoksia, ei tiliä, ei seurantaa eikä internetyhteyttä tarvita`,
      ],
      `Korttisi pysyvät puhelimessasi. Flipdeckissä ei ole valmista sisältöä: kirjoitat kortit itse. Flipdeck on ilmainen.`,
    ),
    releaseNotes: `Flipdeck puhuu nyt 34 kieltä. Hae kortteja miltä tahansa pakalta. Liittäminen näyttää korttien esikatselun ennen lisäämistä. Jokainen kortti näyttää tilansa symbolilla: uusi, erääntyvä tai päivien määrän, kunnes se palaa.`,
  },

  pl: {
    title: `Fiszki: Flipdeck`,
    subtitle: `Powtórki rozłożone w czasie`,
    promoText: `Twórz talie, wklej listę i ucz się fiszek na dziś. Powtórki rozłożone w czasie decydują, kiedy znów zobaczysz każdą fiszkę. Bez reklam, konta i internetu.`,
    keywords: ['słówka', 'nauka', 'słownictwo', 'języki', 'egzamin', 'matura', 'pamięć', 'zapamiętywanie', 'offline', 'talia', 'quiz', 'sprawdzian'],
    description: d(
      `Flipdeck to fiszki, które pamiętają za ciebie.\n\nStwórz talię, dodaj fiszki i ucz się. Po każdej fiszce mówisz, jak poszło (Jeszcze raz, Dobrze lub Łatwo), a Flipdeck decyduje, kiedy znów ją zobaczysz: wkrótce, jeśli było trudno, znacznie później, jeśli było łatwo. To powtórki rozłożone w czasie i działają bez połączenia.`,
      [
        `Talie fiszek, ile tylko chcesz`,
        `Dodawaj fiszki pojedynczo lub wklej listę: "hola - hello", z podglądem (fiszki, które już są w talii, są pomijane)`,
        `Ekran Dziś, który liczy fiszki do powtórki, wraz z twoją serią`,
        `Tryb nauki z przyciskami Jeszcze raz, Dobrze i Łatwo oraz widocznym kolejnym odstępem`,
        `Cofnij ocenę dotkniętą przez pomyłkę`,
        `Dzienny limit nowych fiszek, żeby duża talia nigdy cię nie zalała`,
        `Przeszukuj talię, edytuj lub usuwaj dowolną fiszkę, zmieniaj nazwę talii lub udostępniaj ją jako zwykły tekst`,
        `W 34 językach, z jasnym i ciemnym wyglądem, dużym tekstem i etykietami VoiceOver`,
        `Bez reklam, bez konta, bez śledzenia i bez potrzeby internetu`,
      ],
      `Twoje fiszki zostają w telefonie. Flipdeck nie ma gotowych treści: fiszki piszesz sam. Flipdeck jest darmowy.`,
    ),
    releaseNotes: `Flipdeck mówi teraz w 34 językach. Przeszukuj fiszki w dowolnej talii. Wklejanie pokazuje podgląd fiszek przed ich dodaniem. Każda fiszka pokazuje swój stan za pomocą symbolu: nowa, do powtórki albo liczba dni do jej powrotu.`,
  },

  'en-GB': en({
    subtitle: `Revise with spaced repetition`,
    verb: `revise`,
    keywords: ['memorise', 'vocabulary', 'vocab', 'learn', 'language', 'words', 'quiz', 'exam', 'GCSE', 'A-level', 'memory', 'deck', 'cards'],
  }),

  'en-AU': en({
    subtitle: `Study with spaced repetition`,
    verb: `study`,
    keywords: ['memorise', 'vocabulary', 'vocab', 'learn', 'language', 'words', 'quiz', 'exam', 'revision', 'HSC', 'memory', 'deck', 'cards'],
  }),

  'en-CA': en({
    subtitle: `Study with spaced repetition`,
    verb: `study`,
    keywords: ['memorize', 'vocabulary', 'vocab', 'learn', 'language', 'words', 'quiz', 'exam', 'test', 'prep', 'memory', 'deck', 'cards'],
  }),

  ca: {
    title: `Targetes d'estudi: Flipdeck`,
    subtitle: `Estudia amb repàs espaiat`,
    promoText: `Crea baralles, enganxa una llista i estudia les targetes que toca repassar. El repàs espaiat decideix quan tornes a veure cada una. Sense anuncis, compte ni internet.`,
    keywords: ['flashcards', 'memoritzar', 'vocabulari', 'idiomes', 'aprendre', 'paraules', 'examen', 'selectivitat', 'memòria', 'baralla'],
    description: d(
      `Flipdeck són targetes d'estudi que recorden per tu.\n\nCrea una baralla, afegeix targetes i estudia. Després de cada targeta dius com t'ha anat (Torna-hi, Bé o Fàcil) i Flipdeck decideix quan l'has de tornar a veure: aviat si ha costat, molt més tard si ha estat fàcil. Això és el repàs espaiat, i funciona sense connexió.`,
      [
        `Baralles de targetes, totes les que vulguis`,
        `Afegeix targetes d'una en una, o enganxa una llista: "hola - hello", amb vista prèvia (les targetes que ja són a la baralla s'ometen)`,
        `Una pantalla Avui que compta les targetes pendents, amb la teva ratxa`,
        `Mode d'estudi amb Torna-hi, Bé i Fàcil, i el proper interval a la vista`,
        `Desfés una valoració que has tocat per error`,
        `Un límit diari de targetes noves, perquè una baralla gran mai no et desbordi`,
        `Cerca en una baralla, edita o elimina qualsevol targeta, canvia el nom d'una baralla o comparteix-la com a text sense format`,
        `En 34 idiomes, amb aspecte clar i fosc, text gran i etiquetes de VoiceOver`,
        `Sense anuncis, sense compte, sense seguiment i sense necessitat d'internet`,
      ],
      `Les teves targetes es queden al teu telèfon. Flipdeck no porta contingut fet: les targetes les escrius tu. Flipdeck és gratuït.`,
    ),
    releaseNotes: `Flipdeck ara parla 34 idiomes. Cerca entre les targetes de qualsevol baralla. En enganxar, veus una vista prèvia de les targetes abans d'afegir-les. Cada targeta mostra el seu estat amb un símbol: nova, pendent o els dies que falten perquè torni.`,
  },

  ro: {
    title: `Flashcarduri: Flipdeck`,
    subtitle: `Învață prin repetiție spațiată`,
    promoText: `Creează pachete, lipește o listă și învață cardurile scadente. Repetiția spațiată hotărăște când vezi din nou fiecare card. Fără reclame, cont sau internet.`,
    keywords: ['carduri', 'memorare', 'vocabular', 'limbi', 'cuvinte', 'examen', 'bacalaureat', 'offline', 'memorie', 'pachet', 'quiz', 'învățare'],
    description: d(
      `Flipdeck sunt flashcarduri care țin minte pentru tine.\n\nCreează un pachet, adaugă carduri și învață. După fiecare card spui cum a mers (Din nou, Bine sau Ușor), iar Flipdeck hotărăște când să-l vezi din nou: curând dacă a fost greu, mult mai târziu dacă a fost ușor. Asta este repetiția spațiată și funcționează fără conexiune.`,
      [
        `Pachete de carduri, câte vrei`,
        `Adaugă carduri unul câte unul sau lipește o listă: "hola - hello", cu previzualizare (cardurile deja existente în pachet sunt sărite)`,
        `Un ecran Azi care numără cardurile scadente, cu seria ta`,
        `Mod de învățare cu Din nou, Bine și Ușor, și următorul interval afișat`,
        `Anulează o notă atinsă din greșeală`,
        `O limită zilnică pentru carduri noi, ca un pachet mare să nu te copleșească niciodată`,
        `Caută într-un pachet, editează sau șterge orice card, redenumește sau distribuie un pachet ca text simplu`,
        `În 34 de limbi, cu aspect luminos și întunecat, text mare și etichete VoiceOver`,
        `Fără reclame, fără cont, fără urmărire și fără nevoie de internet`,
      ],
      `Cardurile tale rămân pe telefonul tău. Flipdeck nu are conținut gata făcut: cardurile le scrii tu. Flipdeck este gratuit.`,
    ),
    releaseNotes: `Flipdeck vorbește acum 34 de limbi. Caută printre cardurile oricărui pachet. La lipire vezi o previzualizare a cardurilor înainte să le adaugi. Fiecare card își arată starea printr-un simbol: nou, scadent sau zilele rămase până revine.`,
  },
};
