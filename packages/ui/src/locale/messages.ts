/**
 * Every word the components say on their own, in German and in English. Plain data without a
 * hook, so a Server Component can read it too (`getMessages`). The German table is the wording
 * the library ships with and what a component says without a `LocaleProvider`; the English one
 * is American English in the same register. A label prop on a component always wins over both.
 *
 * One namespace per component. A value is a string, a pattern where the component already took
 * one (`{page}`), or a function where a number or a name goes into the sentence.
 */

/** The languages the components speak. */
export type Locale = "de" | "en";

/** The BCP 47 tag each language formats numbers and dates with. */
export const localeTags: Record<Locale, string> = { de: "de-DE", en: "en-US" };

/** „in 7 Tagen“, „nach einem Jahr“: a span of time after a word, by the unit it is counted in. */
const germanSpans = (word: string) => {
  const of = (one: string, other: string) => (count: number) =>
    `${word} ${count === 1 ? one : `${count} ${other}`}`;
  return {
    hour: of("einer Stunde", "Stunden"),
    day: of("einem Tag", "Tagen"),
    week: of("einer Woche", "Wochen"),
    month: of("einem Monat", "Monaten"),
    year: of("einem Jahr", "Jahren"),
  };
};
const englishSpans = (word: string) => {
  const of = (unit: string) => (count: number) =>
    `${word} ${count} ${count === 1 ? unit : `${unit}s`}`;
  return {
    hour: of("hour"),
    day: of("day"),
    week: of("week"),
    month: of("month"),
    year: of("year"),
  };
};

const german = {
  message: {
    good: "Gute Antwort",
    bad: "Schlechte Antwort",
    stopped: "Die Antwort ist abgebrochen.",
    retry: "Noch einmal",
    /** Who a message is from, for assistive tech. */
    user: "Du",
    assistant: "KI",
    /** The name of the pair of rating keys. */
    either: (good: string, bad: string) => `${good} oder ${bad}`,
  },
  promptInput: {
    label: "Nachricht an die KI",
    send: "Senden",
    stop: "Anhalten",
    attachments: "Anhänge",
    attach: "Datei anhängen",
    /** The + key, and the row of what was added through it. */
    add: "Hinzufügen",
    chosen: "Hinzugefügt",
    remove: (name: string) => `${name} entfernen`,
  },
  siteHeader: {
    close: "Menü schließen",
  },
  sidebar: {
    close: "Schließen",
    trigger: "Seitenleiste",
    /** The entry that leads from an inner level back to the one above (`SidebarBack`). */
    back: "Zurück",
  },
  searchField: {
    clear: "Suche leeren",
  },
  searchDock: {
    /** The name of the search as a landmark. */
    label: "Suche",
    placeholder: "Suchen",
    /** The round key that opens it on a touch screen. */
    open: "Suche öffnen",
    /** The cross in the field: what is typed goes, the filters stay. */
    clearText: "Eingabe leeren",
    /** The cross on the closed pill: the words and every filter go. */
    clearAll: "Suche aufheben",
    /** The word after the count. */
    found: "gefunden",
    groupFilters: "Filter",
    groupRecent: "Zuletzt gesucht",
    groupItems: "Treffer",
    quickFilters: "Schnellfilter",
    filters: "Aktive Filter",
    /** Said with the field while filters are on: how many, and how to reach them. */
    filtersHint: (count: number) =>
      `${count === 1 ? "Ein Filter" : `${count} Filter`} an. Am Anfang des Felds führt die Pfeiltaste nach links zu den Filtern.`,
    /** Words in the page language's quotation marks. */
    quote: (text: string) => `„${text}“`,
    /** The name of the closed pill: what is searched for, and that a press opens it. */
    pill: (search: string) => `Suche öffnen: ${search}`,
  },
  banner: {
    close: "Hinweis schließen",
    tone: {
      info: "Hinweis",
      success: "Erledigt",
      warning: "Warnung",
      danger: "Fehler",
    },
  },
  charts: {
    empty: "Für diesen Zeitraum gibt es noch keine Werte.",
    change: "Veränderung",
    /** The two ends of a heatmap's scale. */
    less: "Weniger",
    more: "Mehr",
    /** Between a value and its goal: „12 von 20“, „60 % vom Ziel“. */
    of: "von",
    ofTarget: "vom Ziel",
    /** After a part's name, for a share that is there and would round to 0 %: „unter 1 %“. */
    underShare: (least: string) => `unter ${least}`,
    /** What assistive tech calls the plot, and how its keyboard is explained after the name. */
    chart: "Diagramm",
    calendar: "Kalender",
    hintValues: "Mit den Pfeiltasten durch die Werte gehen.",
    /** After it, for a time chart whose events stand in a strip. */
    hintMarkers:
      "Mit Bild auf und Bild ab von Ereignis zu Ereignis gehen, mit der Leertaste alle eines Tages öffnen.",
    /** And for one with a chip over each day, where a day holds more than one event. */
    hintOpen: "Mit der Leertaste alle Ereignisse eines Tages öffnen.",
    hintSteps: "Mit den Pfeiltasten durch die Schritte gehen.",
    hintRows: "Mit den Pfeiltasten durch die Zeilen gehen.",
    hintDays: "Mit den Pfeiltasten durch die Tage gehen.",
    hintCells: "Mit den Pfeiltasten durch die Felder gehen.",
    /** The column heads of the tables behind the charts, and the rows of their readouts. */
    total: "Summe",
    running: "Stand",
    time: "Zeitpunkt",
    /** The column of a time chart's table, and its announcement, for what is marked on it. */
    markers: "Ereignisse",
    /** How many there are, at the head of a day's list. */
    markersCount: (count: number) => `${count} Ereignisse`,
    /** The column of a chart's table for the lines a caller adds to its readout. */
    details: "Weitere Angaben",
    /**
     * In the place of a value at a moment a time chart knows and has no value for, and of one nobody
     * counted in a bar chart.
     */
    quiet: "Kein Wert",
    /** For a chart of a group at a moment only the others have. */
    missing: "Keine Daten",
    /**
     * A line against its usual level: the key of the grey line, with the day it is known from; what is
     * usual beside a value; a chart that did as ever while others stood out, and the key where none did.
     */
    usualLevel: (from?: string) => (from ? `üblich, ab ${from}` : "üblich"),
    usualAt: (value: string) => `üblich ${value}`,
    /** After how far a value lies beyond it: „+392 gegenüber üblich“. */
    againstUsual: "gegenüber üblich",
    asUsual: "wie sonst",
    allAsUsual: (from?: string) => (from ? `wie sonst, ab ${from}` : "wie sonst"),
    /** Before the figures of a stretch whose last days are still being counted. */
    soFar: "bisher",
    /** The list of the stretches something was unusual in, and one nobody has an explanation for. */
    stretches: "Ungewöhnliche Zeiträume",
    nothingNoted: "Nichts vermerkt",
    /** The week that is read beside them, by its first day. */
    weekFrom: (day: string) => `Woche ab ${day}`,
    /** Between the first and the last day of one, and after the charts a row of it names. */
    until: "bis",
    andOthers: (count: number) => `und ${count} weitere`,
    /**
     * A time chart's way to its target (`ahead`, `distance`): what stands over today, at its marks
     * and before how far it is from the target. The figures stand beside them.
     */
    way: {
      today: "Heute",
      /** The same where a point is no day: the last month, the last hour. */
      now: "Jetzt",
      /** Before what is estimated: „etwa 4.380 €“. */
      about: "etwa",
      /** What the estimate takes for granted, without a word of the caller's for it. */
      ahead: "wenn es so weitergeht",
      /** The room it may end in: „4.250 bis 5.350 €“ and „möglich“. */
      span: (low: string, high: string) => `${low} bis ${high}`,
      possible: "möglich",
      /** Before what a rise makes, where it stands among figures of another day: „heute +1.170 €“. */
      riseToday: "heute",
      riseNow: "jetzt",
      /** Before what it comes to with a step, on the days its line is only sketched: „am Ende 6.980 €“. */
      atEnd: "am Ende",
      /** After the target's name, by when it is to be reached: „Ziel bis 31. März“. */
      by: (day: string) => `bis ${day}`,
      /** Before how far the end is from the target: short of it, or over one to stay under. */
      missing: "Es fehlen voraussichtlich",
      tooMuch: "Voraussichtlich zu viel",
      /** Before how far it is past it. */
      above: "Voraussichtlich über dem Ziel",
      below: "Voraussichtlich unter dem Ziel",
      /** The same of today, where there is no estimate. */
      missingToday: "Heute fehlen",
      tooMuchToday: "Heute zu viel",
      aboveToday: "Heute über dem Ziel",
      belowToday: "Heute unter dem Ziel",
      /**
       * Where the end is written as the target is, in the figure's place: „Voraussichtlich“ and „am
       * Ziel“, or of today „Heute“ (`today`, `now`). In lower case, as it goes on from the word before.
       */
      met: "Voraussichtlich",
      atGoal: "am Ziel",
      /** What the picked step leaves: „dann fehlen noch 3.872 €“, „dann noch 260 kg zu viel“. */
      left: (figure: string) => `dann fehlen noch ${figure}`,
      leftOver: (figure: string) => `dann noch ${figure} zu viel`,
      enough: "damit ist das Ziel erreicht",
      /** Before the day from which on it stays at the target, measured or estimated. */
      reachedOn: "erreicht am",
      reachedAboutOn: "erreicht etwa am",
      /** The same before a month or a year. */
      reached: "erreicht",
      reachedAbout: "erreicht etwa",
      /** While nobody can estimate it. */
      unsaid: "Wohin es geht, lässt sich noch nicht sagen.",
      /** What a distance in a ranking is counted in, after its figure: „4,5 Plätze“, „1 Platz“. */
      places: (count: number): string => (count === 1 ? "Platz" : "Plätze"),
      /** Words around such a distance where it is one place: „Es fehlt voraussichtlich 1 Platz“. */
      onePlace: (words: string): string => words.replace("fehlen", "fehlt"),
    },
    category: "Kategorie",
    step: "Schritt",
    row: "Zeile",
    /** What a funnel's rate is measured against, said after it. */
    ratePrevious: "vom Schritt davor",
    rateFirst: "vom ersten Schritt",
    /** Said for the dash of a funnel's step that is also entered from elsewhere (`rate: false`). */
    rateNone: "kein Anteil vom Schritt davor",
    /** What a rate is of where a step without a count stands between: „73 % von „Ausgesucht““. */
    rateOf: (step: string) => `von „${step}“`,
    /** Said for the dash of a funnel's step whose rate is not known (`rate: null`). */
    rateUnknown: "Anteil nicht bekannt",
    /** In the place of a count of a `FunnelRiver` that nobody knows (`value: null`). */
    countUnknown: "nicht bekannt",
    /** After the share that is a step's width in a `FunnelRiver`: „23 % des Üblichen“. */
    usual: "des Üblichen",
    /** Under a `FunnelRiver` whose widths are such shares: all of them, or some beside counts. */
    widthApart: "Die Breite zeigt den Anteil am Üblichen, nicht die Anzahl.",
    widthsApart: "Steht ein Anteil am Üblichen dabei, zeigt die Breite ihn und nicht die Anzahl.",
    /** The words of a funnel's marked step, shown and said. */
    marked: "Schwächster Schritt",
    /** Before the name of a door into a funnel (`FunnelDoors`), for assistive tech. */
    door: "Eingang",
    /** The name of the flow the doors join, over it. */
    joined: "Gemeinsam",
    /** Said after the name of a door that does not lead into the joined flow, by that flow's name. */
    notJoined: (joined = "Gemeinsam") => `nicht in ${joined} gezählt`,
    /** Before the doors' parts of the joined flow's first step: „davon 390 Website“. */
    origin: "davon",
    /** A `FunnelRiver` that runs across: its lists, for assistive tech, and what goes on. */
    doors: "Eingänge",
    ends: "Am Ende",
    left: (step: string) => `Nach „${step}“ nicht weiter`,
    asFarAs: (step: string) => `bis „${step}“`,
    goOn: "weiter",
    /** Those who left without a reason, and a door whose stream does not join. */
    gone: "nicht weiter",
    notCounted: "nicht mitgezählt",
    /** `widthApart` and `widthsApart` for a stream that lies on its side, or may. */
    streamApart: "Die Stärke des Stroms zeigt den Anteil am Üblichen, nicht die Anzahl.",
    streamsApart:
      "Steht ein Anteil am Üblichen dabei, zeigt die Stärke des Stroms ihn und nicht die Anzahl.",
    /** A Sankey: its keys, the heads of its table, its readout and what it says when pinned. */
    hintFlows: "Mit den Pfeiltasten dem Fluss folgen, mit der Eingabetaste festhalten.",
    from: "Von",
    to: "Nach",
    flow: "Menge",
    others: (count: number) => `${count} weitere`,
    pinned: "Festgehalten",
    released: "Losgelassen",
    /** A heat grid: before the cell with the most, and a cell that cannot be counted yet. */
    most: "Am meisten",
    notYet: "Noch offen",
    /**
     * A grid of zones: what its count means („5 von 8 erreicht“), a place where a row has no entry,
     * and how many entries have something to do.
     */
    reached: "erreicht",
    notPart: "Nicht dabei",
    stepsOpen: (count: number) => (count === 1 ? "1 Schritt offen" : `${count} Schritte offen`),
    /**
     * A world map: what assistive tech calls it, its keys (where a country leads somewhere, too),
     * the heads of its table, what it has no place for, and its two views.
     */
    map: "Weltkarte",
    mostCountry: "Am meisten",
    hintCountries: "Mit den Pfeiltasten durch die Länder gehen.",
    hintCountriesOpen:
      "Mit den Pfeiltasten durch die Länder gehen, mit der Eingabetaste eines öffnen.",
    country: "Land",
    amount: "Wert",
    offMap: "Nicht auf der Karte",
    nowhere: "Zu diesen Werten ist kein Land bekannt.",
    wholeMap: "Ganze Welt",
    framedMap: "Vergrößern",
    /**
     * A `RateChart`: its answer, which is its legend (after a count: „2 klar höher“), what a stretch
     * without one says, and the heads of its table.
     */
    rate: {
      above: "klar höher",
      below: "klar niedriger",
      within: "im Rahmen des Zufalls",
      /** After the share the others are held against: „7,8 % üblich“. */
      usual: "üblich",
      few: "zu wenige gezählt",
      unknown: "nicht bekannt",
      counting: "läuft noch",
      /** Under the one share there is, with nothing beside it to compare it with. */
      alone: "Noch nichts zum Vergleichen",
      /** Between the two counts where they are no share (`share={false}`): „46 bei 38 Rädern“. */
      per: "bei",
      period: "Zeitraum",
      share: "Anteil",
      /** The head of the same column where they are no share. */
      rate: "Quote",
      counted: "Gezählt",
      compared: "Gegenüber üblich",
    },
  },
  /**
   * What an `Expectation` says. `size` is a change with its sign („+12 %“), `day` a date („24. Nov.“).
   */
  expectation: {
    /** The answer before the first day, and what takes so many days that none of its own is enough. */
    tells: (size: string, day: string) => `${size} wären ab ${day} erkennbar`,
    never: (days: number) =>
      days === 1 ? "An einem Tag nicht zu erkennen" : `In ${days} Tagen nicht zu erkennen`,
    needs: (days: string) => `erst nach ${days} Tagen`,
    /** The answer while its days are counted, and how the change stands against chance. */
    soFar: (size: string) => `${size} bisher`,
    within: "im Rahmen des Zufalls",
    beyond: "mehr als Zufall",
    against: "entgegen der Erwartung",
    /** The answer once they are over. */
    came: "Eingetreten",
    missed: "Nicht eingetreten",
    opposite: "Das Gegenteil ist eingetreten",
    untold: "Nicht zu erkennen",
    alike: "etwa so viel wie erwartet",
    more: "mehr als erwartet",
    less: "weniger als erwartet",
    /**
     * Why nobody can say: the expected change was too small for its days, or for the ones of them that
     * were counted (`isOver`) or still can be, or it was not.
     */
    tooSmall: (size: string, days: number) =>
      `die erwarteten ${size} sind zu wenig für ${days === 1 ? "einen Tag" : `${days} Tage`}`,
    tooFew: (size: string, days: number, isOver: boolean) =>
      `die erwarteten ${size} sind zu wenig für ${isOver ? "" : "höchstens "}${days === 1 ? "einen gezählten Tag" : `${days} gezählte Tage`}`,
    either: "Zufall oder Erwartung, beides ist möglich",
    /** Behind the figures where nobody can say how far chance reaches (`chance={null}`). */
    noChance: "Zufall nicht bekannt",
    /**
     * The same where it is known how far at least, and how that is said: „Zufall, mindestens ±6 %“ at
     * the last day, „mindestens ±10,6 %“ of one that is read.
     */
    leastChance: "Zufall nicht genau bekannt",
    chanceAtLeast: (size: string) => `Zufall, mindestens ${size}`,
    atLeast: (size: string) => `mindestens ${size}`,
    /** Behind the change so far, on the days before the first one that is judged (`judgedFrom`). */
    judgedFrom: (day: string) => `beurteilt ab ${day}`,
    /** The same in a row, where there is room for two or three words. */
    tellsShort: (day: string) => `Erkennbar ab ${day}`,
    neverShort: "Nicht zu erkennen",
    neverLater: "nicht zu erkennen",
    oppositeShort: "Gegenteil",
    /**
     * Over the marked day, whose date stands over its pin: with more words where there is room, with the
     * date near the start or at the end where one side has none. The bare ones are for a phone.
     */
    tellsIn: (size: string, day: string, days: number) =>
      `${size} wären ab ${day} erkennbar, ${days === 1 ? "morgen" : `in ${days} Tagen`}`,
    tellsEarly: (size: string, day: string) => `ab ${day} wären ${size} erkennbar`,
    tellsLate: (size: string, day: string) => `${size} wären erkennbar ab ${day}`,
    tellsBare: (size: string, day: string) => `${size} ab ${day} erkennbar`,
    tellsBareEarly: (size: string, day: string) => `ab ${day} ${size} erkennbar`,
    /** The same once its days are over and it did not come. */
    told: (size: string, day: string) => `${size} wären ab ${day} erkennbar gewesen`,
    toldEarly: (size: string, day: string) => `ab ${day} wären ${size} erkennbar gewesen`,
    toldLate: (size: string, day: string) => `${size} wären erkennbar gewesen ab ${day}`,
    toldBare: (size: string, day: string) => `${size} wären ab ${day} erkennbar`,
    toldBareEarly: (size: string, day: string) => `ab ${day} wären ${size} erkennbar`,
    /** The same once the change itself is more than chance. */
    since: (day: string) => `seit ${day} erkennbar`,
    sinceTurned: (day: string) => `erkennbar seit ${day}`,
    onDay: (day: string, n: number) => `${day}, Tag ${n}`,
    /** What the last day would say, by its lines and grounds, and the word over them. */
    addedUp: (day: string) => `zusammengezählt bis ${day}`,
    expected: (size: string) => `${size} erwartet`,
    measured: (size: string) => `${size} gemessen`,
    leads: (size: string) => `${size}, bleibt es so`,
    before: "wie davor",
    chance: (size: string) => `Zufall bis ${size}`,
    today: "Heute",
    notCounted: (days: number) =>
      days === 1 ? "1 Tag nicht gezählt" : `${days} Tage nicht gezählt`,
    /** Over the figures of a day that is read: they are those of all days until then together. */
    by: (day: string, n: number) => `Bis ${day}, Tag ${n}`,
    /** What is read of one day, and the columns of the table: „±15,7 %“ and „durch Zufall möglich“. */
    eitherWay: (size: string) => `±${size}`,
    byChance: "durch Zufall möglich",
    change: "bisher",
    /** Of the expected change, on a day ahead: „+12 % wären erkennbar“. */
    wouldTell: "wären erkennbar",
    wouldNotTell: "wären noch nicht erkennbar",
    uncounted: "nicht gezählt",
  },
  /** The verdicts of a `WithinLimits`, and how it says its limits. */
  withinLimits: {
    good: "gut",
    fair: "mittel",
    poor: "schlecht",
    /** Where a value can leave good on either side, the side says more: „zu hoch“. */
    under: "zu niedrig",
    over: "zu hoch",
    /** Before them, where it is still fair and where it lies past what is drawn. */
    slightly: "etwas",
    far: "viel",
    /** Before an amount: „über 8 Std.“, „gut bis 8 Std.“, „gut 19 bis 23 °C“. */
    above: "über",
    below: "unter",
    upTo: "bis",
    from: "ab",
    to: "bis",
    /** A side without a limit in a row that has one on the other, and a row without any. */
    noLimit: "keine Grenze",
    noLimits: "ohne Grenzen",
    /** Under a value that is not final yet. */
    counting: "läuft noch",
    /** Heard before why a figure is not held against the limits: „nicht bewertet: anders gemessen“. */
    unrated: "nicht bewertet",
  },
  /** What is missing to a goal, and what the open steps would fill of it (`Shortfall`). */
  shortfall: {
    /** Before the goal's amount: „Ziel 8.400 €“. */
    goal: "Ziel",
    /** Before what a step brings at most: „bis 148 €“. */
    upTo: "bis",
    /** The same before an estimate, and before a sum with one in it: „etwa 40 €“. */
    about: "etwa",
    /** In the place of a value nobody knows, and after how many of them there are. */
    unknown: "unbekannt",
    /** Between what the known steps bring and how many are unknown: „bis 288 € und 2 unbekannt“. */
    and: "und",
    /** After how many steps there are: „1 Schritt“, „10 Schritte“, „7 weitere Schritte“. */
    step: "Schritt",
    steps: "Schritte",
    more: "weitere",
    /** The same after a single one: „Gutscheine setzen und 1 weiterer“. */
    moreOne: "weiterer",
    /** Before what several bring: „zusammen bis 106 €“. */
    together: "zusammen",
    /** After how many of the steps behind one chip are picked: „2 davon gewählt“. */
    ofThem: "davon gewählt",
    /** After the count of steps of which none has a known value. */
    noneKnown: "Wirkung unbekannt",
    /** After where it ends without a step, and with what is picked: „4.528 € mit dem gewählten Schritt“. */
    without: "ohne Schritte",
    withOne: "mit dem gewählten Schritt",
    withMany: "mit den gewählten Schritten",
    withKnown: "ohne die unbekannten",
    /** The same for a step or steps that are only looked at. */
    withThis: "mit diesem Schritt",
    withThese: "mit diesen Schritten",
    /** Before where it ends with what is picked, after what that brings: „bis 148 €, dann 4.528 €“. */
    then: "dann",
    /** Between what stays open and all that is missing: „3.609 € von 4.020 €“. */
    of: "von",
    /** After all that is missing: „4.020 € bis zum Ziel“. */
    toGoal: "bis zum Ziel",
    /** What steps and gap are counted in for a place in a ranking: „4,5 Plätze“, „1 Platz“. */
    places: (count: number): string => (count === 1 ? "Platz" : "Plätze"),
    /** The same after `of`: „von 4,5 Plätzen“. */
    ofPlaces: (count: number): string => (count === 1 ? "Platz" : "Plätzen"),
    /** Words around what stays missing (`missingAll` and its kin) where that is one place: „1 Platz fehlt“. */
    onePlace: (words: string): string => words.replace("fehlen", "fehlt"),
    /**
     * Those words, and `enoughFor`, where a step brings about its amount: what stays missing is then no
     * least, and nothing is exact.
     */
    roughly: (words: string): string => words.replace(/mindestens|genau/, "etwa"),
    /**
     * Around what stays missing with every step: under the figure, the same in a narrow column, and
     * before it in a line, in full, and in two shorter forms for a line that is as long as the gap. A
     * step brings „bis zu“ its amount, so it is at least that much: only the shortest leaves that out.
     */
    missingAll: {
      under: "fehlen mindestens, auch mit allen Schritten",
      brief: "fehlen mit allen Schritten",
      before: "mit allen Schritten fehlen mindestens",
      short: "mit allen fehlen mindestens",
      least: "mit allen fehlen",
    },
    /** With a single step. */
    missingOne: {
      under: "fehlen mindestens, auch mit diesem Schritt",
      brief: "fehlen mit diesem Schritt",
      before: "danach fehlen mindestens",
      short: "danach fehlen mindestens",
      least: "danach fehlen",
    },
    /** With some steps whose value nobody knows. */
    missingKnown: {
      under: "fehlen ohne die unbekannten",
      brief: "fehlen ohne die unbekannten",
      before: "mit den bekannten fehlen",
      short: "mit den bekannten fehlen",
      least: "mit den bekannten fehlen",
    },
    /** Without any step, or with none that brings something known. */
    missing: {
      under: "fehlen",
      brief: "fehlen",
      before: "bis zum Ziel fehlen",
      short: "es fehlen",
      least: "es fehlen",
    },
    /** In the figure's place and after it, where the steps bring just what is missing. */
    enough: "Kann reichen",
    enoughFor: "genau bis zum Ziel",
    /** After what the steps bring too much, alone and before the goal's amount („… von 8.400 €“). */
    above: "mehr als nötig",
    aboveGoal: "über dem Ziel",
    /** In the figure's place and after it, where nothing is missing. */
    reached: "Ziel erreicht",
    reachedBy: "auch ohne Schritte",
  },
  /** Parts held against all the others together (`OutlierPlot`, `OutlierList`). */
  outliers: {
    /** The line every part is held against. */
    others: "Die anderen",
    chance: "Was der Zufall hergibt",
    /** The two sides of that line. */
    lower: "niedriger",
    higher: "höher",
    /** The heads of a part's rate and of what its distance to the others is worth. */
    rate: "Anteil",
    worth: "Unterschied",
    /** What the thickness of a bar and the size of a disc say, by the word for `worth`. */
    thickness: (worth: string) => `Dicke: ${worth}`,
    size: (worth: string) => `Größe: ${worth}`,
    /** After a part's own rate: „31,0 % statt 48,5 %“. */
    instead: (others: string) => `statt ${others}`,
    /** The two ends of the plot's height: „viele Plätze, bis 1.180“, or either without the other. */
    many: (count?: string, unit?: string) =>
      `viele${unit === undefined ? "" : ` ${unit}`}${count === undefined ? "" : `, bis ${count}`}`,
    few: (count?: string, unit?: string) =>
      `wenige${unit === undefined ? "" : ` ${unit}`}${count === undefined ? "" : `, ab ${count}`}`,
    /** In the place of a judgement, and of a rate nobody knows. */
    tooFew: (unit?: string) => (unit === undefined ? "zu wenige" : `zu wenige ${unit}`),
    unknown: "nicht bekannt",
    /** After the name of a part whose figures are still being counted. */
    incomplete: "vorläufig",
    /** Over those that don't differ and those nobody can judge, and how many they are. */
    within: "Im Rahmen des Zufalls",
    unjudged: "Nicht zu beurteilen",
    withinCount: (count: number) => `${count} im Rahmen des Zufalls`,
    unjudgedCount: (count: number) => `${count} nicht zu beurteilen`,
    /** Where no part differs, and where there is only one. */
    nobody: "Nichts weicht mehr ab, als der Zufall hergibt.",
    alone: "Es gibt nichts anderes zum Vergleich.",
    /** The key that unfolds the rest: beside some that stand, or where none does. */
    more: (count: number) => `${count} weitere anzeigen`,
    all: (count: number) => `Alle ${count} anzeigen`,
    fewer: "Weniger anzeigen",
    /** After a distance between two percentages: „+10 Pkt.“. */
    points: "Pkt.",
  },
  /** What several kinds of tries brought (`TrackRecord`). */
  trackRecord: {
    /** Over the counts, and before one in words: „Gewirkt 11 von 13“. */
    worked: "Gewirkt",
    of: (judged: string) => `von ${judged}`,
    /** What all tries of a kind came to, over the sums under the counts. */
    sum: "Zusammen",
    /** The nought of the scale, and the ground around it. */
    usual: "Üblich",
    chance: "Im Rahmen des Zufalls",
    /** What did the contrary, in the key. */
    worse: "Geschadet",
    /** A try that was judged by another range than the others, in the key and in its readout. */
    ownRange: "Mit eigenem Rahmen",
    range: (low: string, high: string) => `${low} bis ${high}`,
    wouldBeChance: "wäre Zufall",
    /** Over the kinds that were tried too rarely, and in a count's place where nothing was. */
    unjudged: "Noch kein Urteil",
    never: "noch nicht versucht",
    /** What came of one try. */
    outcomes: {
      worked: "gewirkt",
      chance: "kann Zufall sein",
      worse: "geschadet",
      few: "zu wenig Daten",
      open: "noch offen",
      unknown: "nicht bekannt",
    },
    /** Under a kind's name: how many tries there are where a word stands in the count's place. */
    tries: (count: string) => `${count} Versuche`,
    /** Under it too: what its count leaves out. */
    openCount: (count: string) => `${count} noch offen`,
    fewCount: (count: string) => `${count} mit zu wenig Daten`,
    unknownCount: (count: string) => `${count} nicht bekannt`,
    /** The heads of the table behind it. */
    tried: "Versuch",
    date: "Tag",
    value: "Gegenüber üblich",
    outcome: "Ergebnis",
    hint: "Mit den Pfeiltasten durch die Versuche gehen.",
    hintOpen: "Mit den Pfeiltasten durch die Versuche gehen, mit der Eingabetaste einen öffnen.",
  },
  sources: {
    title: "Quellen",
    newTab: "öffnet in einem neuen Tab",
    /** The name of a numbered reference in the text. */
    label: (number: number, title: string) => `Quelle ${number}: ${title}`,
  },
  tableOfContents: {
    title: "Auf dieser Seite",
  },
  dateRangeField: {
    presets: "Schnellauswahl",
    /** Around an example the field would read, in the format of its language. */
    invalid: (example: string) => `Gib einen Zeitraum ein, zum Beispiel ${example}.`,
    invalidWithTime: (example: string) => `Gib Beginn und Ende ein, zum Beispiel ${example}.`,
    sheet: "Zeitraum wählen",
    /** The names of the two times under the calendar. */
    from: "Von",
    to: "bis",
    /** The name of a preset from `lastDays(7)` that was given none of its own. */
    lastDays: (count: number) => `Letzte ${count} Tage`,
    /** With `granularity="month"`: around an example the field would read („Sept. – Nov. 2026“). */
    invalidMonths: (example: string) =>
      `Gib einen Monat oder einen Zeitraum ein, zum Beispiel ${example}.`,
    /** With `granularity="month"` and `singleMonth`: around „Nov. 2026“. */
    invalidMonth: (example: string) => `Gib einen Monat ein, zum Beispiel ${example}.`,
    /** With `granularity="month"`: a month outside `min` and `max`, handed months („Sept. 2026“). */
    monthLimits: {
      between: (min: string, max: string) => `Wähle einen Monat zwischen ${min} und ${max}.`,
      from: (min: string) => `Wähle einen Monat ab ${min}.`,
      until: (max: string) => `Wähle einen Monat bis ${max}.`,
    },
    /** With `calendar={false}`: text that is no preset's name. */
    invalidPreset: "Wähle einen der Zeiträume aus der Liste.",
    /** With `calendar={false}`: the key at the end of the field, which opens the list alone. */
    openPresets: "Liste öffnen",
    /** With `steps`: the group of the arrows and the field, for assistive tech. */
    steps: "Zeitraum",
    /** With `steps`: the arrows, which move the range by its own length. */
    previous: "Vorheriger Zeitraum",
    next: "Nächster Zeitraum",
    /** With `steps` and `granularity="month"`, while the range is one month. */
    previousMonth: "Vorheriger Monat",
    nextMonth: "Nächster Monat",
  },
  fileGrid: {
    loading: "Die Dateien werden geladen.",
  },
  fileTile: {
    retry: "Noch einmal versuchen",
    /**
     * The name of the x that stops a file on its way, for assistive tech, which says whose
     * upload it stops.
     */
    cancelName: (name: string) => `Hochladen von ${name} abbrechen`,
    folder: "Ordner",
    status: {
      uploading: "Wird hochgeladen",
      done: "Hochgeladen",
      error: "Fehlgeschlagen",
    },
  },
  storedSecretField: {
    saved: "Gespeichert",
    stored: "Gesetzt",
    ending: "endet auf",
    replace: "Ersetzen",
    reveal: "Anzeigen",
    hide: "Verbergen",
  },
  fileUpload: {
    title: "Dateien hierher ziehen",
    dropTitle: "Loslassen, um sie hinzuzufügen",
    button: "Dateien auswählen",
    retry: "Noch einmal versuchen",
    /** The name of the key that removes a file. */
    remove: (name: string) => `${name} entfernen`,
    status: {
      waiting: "Wartet",
      uploading: "Wird hochgeladen",
      done: "Hochgeladen",
      error: "Fehlgeschlagen",
    },
    /** Between what has arrived and the whole: „1,2 von 2,4 MB“. */
    of: "von",
  },
  drawer: {
    close: "Schließen",
  },
  detailPane: {
    /** The title of the sheet a pane without a name of its own is drawn as on a narrow window. */
    label: "Details",
    /** The grip that sets the width of a pane the reader resizes. */
    resize: "Breite der Seitenleiste",
  },
  secretField: {
    reveal: "Anzeigen",
    hide: "Verbergen",
    copy: "Kopieren",
    copied: "Kopiert",
    copiedMessage: "In die Zwischenablage kopiert.",
    failed: "Markiert",
    failedMessage: (keys: string) =>
      `Nicht kopiert. Der Wert ist markiert und kann mit ${keys} kopiert werden.`,
  },
  quote: {
    copy: "Text kopieren",
    copiedMessage: "Der Text wurde kopiert.",
    failedMessage: (keys: string) =>
      `Der Text wurde nicht kopiert. Er ist markiert und kann mit ${keys} kopiert werden.`,
  },
  toast: {
    close: "Schließen",
    label: "Benachrichtigungen",
  },
  copy: {
    copiedMessage: "In die Zwischenablage kopiert.",
    copy: "Kopieren",
    copied: "Kopiert",
    /** On the key when the clipboard was refused and the text was selected instead. */
    selected: "Markiert",
    failed: "Nicht kopiert",
    /** Said when the text was selected instead; `keys` are the keys that copy (⌘C, Strg+C). */
    selectedMessage: (keys: string) =>
      `Nicht kopiert. Der Text ist markiert und kann mit ${keys} kopiert werden.`,
    failedMessage: "Nicht kopiert. Der Browser hat den Zugriff auf die Zwischenablage abgelehnt.",
    /** The keys that copy on a keyboard that is not Apple's. */
    keys: "Strg+C",
  },
  combobox: {
    clear: "Auswahl aufheben",
    open: "Liste öffnen",
    chips: "Ausgewählt",
    empty: "Nichts gefunden.",
    list: "Vorschläge",
    /** The row that offers to make what was typed. */
    create: (label: string) => `„${label}“ anlegen`,
    /** The name of a chip's key that takes the choice away again. */
    remove: (name: string) => `${name} entfernen`,
    chipsHint: (count: number) =>
      `${count} ausgewählt. Am Anfang des Felds führt die Pfeiltaste nach links zu den gewählten Einträgen.`,
  },
  select: {
    /** The name of the search in the sheet of a `Select search`, for assistive tech. */
    search: "Liste durchsuchen",
    /** In that search while nothing is typed. */
    searchPlaceholder: "Suchen",
    empty: "Nichts gefunden.",
    /** The name of the list under or over that search, for assistive tech. */
    list: "Auswahl",
  },
  codeBlock: {
    wrap: "Zeilen umbrechen",
    download: "Herunterladen",
    downloaded: "Heruntergeladen",
    downloadedMessage: "Die Datei wurde heruntergeladen.",
    copy: "Code kopieren",
    copiedMessage: "Der Code wurde kopiert.",
    failedMessage: (keys: string) =>
      `Der Code wurde nicht kopiert. Er ist markiert und kann mit ${keys} kopiert werden.`,
    /** The name of the region when the block has no title. */
    label: "Code",
    /** The key that unfolds a long block. */
    fold: (hidden: number) => `${hidden} weitere Zeilen`,
    /** What a changed line is marked with (`CodeLines`, an attribute; `DiffView`'s signs). */
    added: "hinzugefügt",
    removed: "entfernt",
  },
  editableName: {
    label: "Name",
  },
  tokenField: {
    /** The list's line when nothing matches what was typed after the trigger. */
    empty: "Nichts gefunden.",
    /** The name of the list, for assistive tech. */
    list: "Werte",
    /** Said with the field where a list can be opened: which key opens it. */
    hint: (trigger: string) => `Mit ${trigger} einen Wert einfügen.`,
  },
  databaseView: {
    /** A change in percentage points, after its amount: „+1,2 Pkt.“. */
    changePoints: (amount: string) => `${amount}\u00a0Pkt.`,
    /** What assistive tech hears after a number's change in points: „+15“ „Punkte“. */
    points: (single: boolean): string => (single ? "Punkt" : "Punkte"),
    /** A column with a change, sorted by it, in its menu. */
    sortChangeAscending: "Größter Rückgang zuerst",
    sortChangeDescending: "Größter Anstieg zuerst",
    /** What a value that is still on its way says to assistive tech. */
    valuePending: "Wird geladen",
    /** The name of the switch between the views. */
    views: "Ansichten",
    search: "Einträge durchsuchen",
    searchPlaceholder: "Suchen",
    found: (count: number) => (count === 1 ? "1 Treffer" : `${count} Treffer`),
    /** The word after the number of a search dock's count. */
    hits: (_count: number) => "Treffer",
    /** The name of the chips under the toolbar: what searches, filters and sorts the view. */
    applied: "Suche, Filter und Sortierung",
    nothingFound: (query: string) => `Nichts gefunden für „${query}“.`,
    noMatch: "Kein Eintrag passt zu den Filtern.",
    filter: "Filter",
    clearFilters: "Alle Filter entfernen",
    yes: "Ja",
    no: "Nein",
    sort: "Sortieren",
    manual: "Eigene Reihenfolge",
    ascending: "Aufsteigend",
    descending: "Absteigend",
    title: "Titel",
    /** The entries of a table's column header menu. */
    sortAscending: "Aufsteigend sortieren",
    sortDescending: "Absteigend sortieren",
    hideProperty: "Eigenschaft ausblenden",
    /** The name of the edge at a table column's end that sets its width, for assistive tech. */
    columnWidth: (column: string) => `Breite der Spalte „${column}“`,
    /** What that edge says its value is: no width set, or the width that is. */
    columnAutomatic: "Automatisch",
    columnPixels: (px: number) => `${px} Pixel`,
    /** The column of a table's rows that holds their menus, for a screen reader. */
    actions: "Aktionen",
    options: "Ansicht",
    /** The row of „Ansicht“ that lays the view out anew, and its three layouts. */
    layout: "Darstellung",
    layouts: { list: "Liste", board: "Board", table: "Tabelle", calendar: "Kalender" },
    groupBy: "Gruppieren nach",
    noGroups: "Nicht gruppieren",
    properties: "Eigenschaften",
    hiddenGroups: "Ausgeblendete Gruppen",
    new: "Neu",
    /** The „+“ of a group's head: the page's word for „Neu“ (`newLabel`) where it gave one. */
    newIn: (group: string, label = "Neu") => `${label} in „${group}“`,
    titlePlaceholder: "Titel eingeben",
    untitled: "Ohne Titel",
    noValue: "Ohne Angabe",
    /**
     * A number of stars: in a rating's filter, as a group's name and as a key of its editor. The
     * search finds a rating by these words.
     */
    stars: (count: number) => (count === 1 ? "1 Stern" : `${count} Sterne`),
    /**
     * The numbers in no band, in the filter and as a group's name, beside the bands' own words. The
     * second where the property has no bands, only words for the numbers nobody knows.
     */
    noBand: "Andere Werte",
    known: "Mit Wert",
    add: (property: string) => `${property} hinzufügen`,
    open: "Öffnen",
    /** Said before the title of a record that has not been seen yet. */
    unread: "Ungelesen",
    /** The key beside an address in the details that opens it in a new tab. */
    openLink: "Link öffnen",
    more: "Weitere Aktionen",
    rename: "Umbenennen",
    duplicate: "Duplizieren",
    delete: "Löschen",
    /** „Duplizieren“ and „Löschen“ where only some of the chosen records take them. */
    duplicateSome: (count: number, of: number) => `${count} von ${of} duplizieren`,
    deleteSome: (count: number, of: number) => `${count} von ${of} löschen`,
    choose: "Auswählen",
    moveTo: "Verschieben nach",
    assign: "Zuweisen",
    details: "Eigenschaften von „{title}“",
    hideGroup: "Gruppe ausblenden",
    fold: (group: string) => `„${group}“ einklappen`,
    showMore: (count: number) => `${count} weitere anzeigen`,
    emptyTitle: "Noch keine Einträge.",
    emptyText: "Was angelegt wird, steht hier.",
    emptyColumn: "Nichts in dieser Spalte.",
    loading: "Die Einträge werden geladen.",
    clear: "Entfernen",
    today: "Heute",
    tomorrow: "Morgen",
    nextWeek: "In einer Woche",
    save: "Übernehmen",
    moved: (title: string, group: string, place: number, count: number) =>
      `„${title}“ steht jetzt in „${group}“, an Stelle ${place} von ${count}.`,
    movedHere: (title: string, place: number, count: number) =>
      `„${title}“ steht jetzt an Stelle ${place} von ${count}.`,
    movedMany: (count: number, group: string) => `${count} Einträge stehen jetzt in „${group}“.`,
    atEdge: "Weiter geht es nicht.",
    cancelled: (title: string) => `Nicht verschoben. „${title}“ steht wieder an seinem Platz.`,
    refused: "Die Änderung konnte nicht gespeichert werden.",
    deleted: (count: number) =>
      count === 1 ? "1 Eintrag gelöscht." : `${count} Einträge gelöscht.`,
    /** Said after `deleted` where some of the chosen records stay, and stay chosen. */
    notDeleted: (count: number) =>
      count === 1
        ? "1 Eintrag bleibt, er kann nicht gelöscht werden."
        : `${count} Einträge bleiben, sie können nicht gelöscht werden.`,
    moveHint: "Alt und die Pfeiltasten verschieben den Eintrag.",
    carrying: (count: number) => (count === 1 ? "1 Eintrag" : `${count} Einträge`),
    /** The switch's „+“, the form it opens, the name a new view starts with, the list's foot. */
    newView: "Neue Ansicht",
    /** The same with several databases: the database the new view is made in. */
    newViewIn: (database: string) => `Neue Ansicht in „${database}“`,
    /** The field of a view's name, in the new-view form and when it is renamed. */
    viewName: "Name",
    /** The key that makes the view in the new-view form. */
    createView: "Anlegen",
    renameView: "Ansicht umbenennen",
    /** A view's menu, for assistive tech. */
    viewMenu: (view: string) => `Ansicht „${view}“`,
    /** The name of a duplicated view. */
    viewCopy: (view: string) => `${view} (Kopie)`,
    /** Why the last view cannot be deleted, under „Löschen“. */
    lastView: "Eine Ansicht bleibt immer.",
    viewCreated: (view: string) => `Ansicht „${view}“ angelegt.`,
    viewDeleted: (view: string) => `Ansicht „${view}“ gelöscht.`,
    /** A view laid out as a calendar: a month, a week or a day of a date property's values. */
    calendar: {
      /** The row of „Ansicht“ that names the date property the calendar stands on. */
      dateBy: "Datum nach",
      /** The switch between a month, a week and a day, and its name for assistive tech. */
      span: "Zeitraum",
      spans: { month: "Monat", week: "Woche", day: "Tag" },
      /** The keys beside the period's title: the name of their group, then each key's. */
      turn: "Im Kalender blättern",
      previous: {
        month: "Zum vorherigen Monat",
        week: "Zur vorherigen Woche",
        day: "Zum vorherigen Tag",
      },
      next: { month: "Zum nächsten Monat", week: "Zur nächsten Woche", day: "Zum nächsten Tag" },
      today: "Heute",
      /** A week's number, short before a month's row and after a week's dates, and in full. */
      week: (week: number) => `KW ${week}`,
      weekLong: (week: number) => `Kalenderwoche ${week}`,
      openWeek: (week: number) => `Kalenderwoche ${week} öffnen`,
      /** A day's number in a month, around the day in full: „Mittwoch, 16. Dezember 2026 öffnen“. */
      openDay: (day: string) => `${day} öffnen`,
      /** What a day carries after its name for assistive tech. */
      entries: (count: number) =>
        count === 0 ? "keine Einträge" : count === 1 ? "1 Eintrag" : `${count} Einträge`,
      /** The line under a day's entries that do not fit, and its name. */
      more: (count: number) => `+${count} weitere`,
      moreOn: (count: number, day: string) =>
        count === 1 ? `1 weiterer Eintrag am ${day}` : `${count} weitere Einträge am ${day}`,
      /**
       * The key that writes a new record on a day, or at a time of it: „Neu“, or the page's word
       * for it (`newLabel`, „Neuer Termin am …“).
       */
      newOn: (day: string, label = "Neu") => `${label} am ${day}`,
      newAt: (day: string, time: string, label = "Neu") => `${label} am ${day} um ${time}`,
      /** The strip over a week's hours for the records that have a day and no time. */
      allDay: "Ganztägig",
      /** The key that lists the records the calendar cannot place, and that list's name. */
      undated: "Ohne Termin",
      undatedList: "Einträge ohne Termin",
      /** What a match in the search dock does in a calendar: shows the period its day lies in. */
      show: "Zeigen",
      /** The entry of a record's menu that opens its date. */
      moveOn: "Verschieben auf …",
      movedTo: (title: string, day: string) => `„${title}“ steht jetzt am ${day}.`,
      movedToAt: (title: string, day: string, time: string) =>
        `„${title}“ steht jetzt am ${day} um ${time}.`,
      /** Why „Kalender“ cannot be chosen, under the layout. */
      noDate: "Die Einträge haben kein Datum.",
      /** In today's cell while the calendar holds nothing. */
      emptyHint: "Ein Klick auf einen Tag legt einen Eintrag an.",
      /** Under the calendar of a date with a time: the field's name, and the key that closes. */
      time: "Uhrzeit",
      done: "Fertig",
      /** Under that field while „Fertig“ waits: a time the page refuses on this day, and none. */
      timeRefused: (time: string) => `Wähle eine andere Uhrzeit als ${time}.`,
      timeMissing: "Gib eine Uhrzeit ein.",
    },
  },
  cta: {
    send: "Nachricht senden",
    sentTitle: "Die Nachricht wurde gesendet.",
    failedText: "Die Nachricht wurde nicht gesendet. Bitte versuche es noch einmal.",
  },
  dialog: {
    close: "Schließen",
  },
  choiceDialog: {
    cancel: "Abbrechen",
  },
  confirmDialog: {
    cancel: "Abbrechen",
  },
  actionBar: {
    clear: "Auswahl aufheben",
    label: "Auswahl",
    /** The word after the count. */
    count: "ausgewählt",
  },
  saveBar: {
    /** What the bar says while the form differs from what is stored. */
    message: "Ungespeicherte Änderungen",
    discard: "Verwerfen",
    save: "Speichern",
  },
  command: {
    label: "Befehle",
    choose: "Auswählen",
    move: "Bewegen",
    back: "Zurück",
    close: "Schließen",
  },
  mediaPreview: {
    open: "PDF öffnen",
  },
  /** Also the words of a `CursorPager`: its name, `next` and `first`. */
  pagination: {
    label: "Seiten",
    page: "Seite {page}",
    position: "Seite {page} von {pages}",
    previous: "Vorherige Seite",
    next: "Nächste Seite",
    /** The way back to the start of a list that is paged by a token, not by number. */
    first: "Erste Seite",
  },
  themeSwitch: {
    label: "Erscheinungsbild",
    themes: {
      system: "System",
      light: "Hell",
      dark: "Dunkel",
    },
  },
  breadcrumbs: {
    more: "Weitere Orte",
    /** The navigation's name (an attribute: a Server Component passes it). */
    label: "Pfad",
  },
  conversation: {
    label: "Unterhaltung",
    latest: "Neueste",
  },
  attachment: {
    /**
     * The name of the key that takes a file away. `said` is what a screen reader has read of
     * the file before the verb since there was a key (its name, in a chip also its size or
     * status), and German keeps it; a language that puts the verb first names the file alone.
     */
    remove: (name: string, said: string) => `${said} entfernen`,
    status: {
      uploading: "Wird hochgeladen",
      done: "Hochgeladen",
      error: "Fehlgeschlagen",
    },
    /** The word for a kind of file where its name has no extension to show. */
    kinds: {
      pdf: "PDF",
      image: "Bild",
      sheet: "Tabelle",
      csv: "CSV",
      document: "Dokument",
      archive: "Archiv",
      audio: "Audio",
      video: "Video",
      file: "Datei",
    },
  },
  trace: {
    status: {
      pending: "Steht aus",
      running: "Läuft",
      done: "Erledigt",
      error: "Fehlgeschlagen",
    },
  },
  timeline: {
    /** What came of an entry, where there is no figure: no more than chance, or nobody can say. */
    chance: "im Rahmen des Zufalls",
    unknown: "lässt sich nicht sagen",
    /** Another entry stands for what these days brought. */
    shared: (other: string) => `selbe Tage wie „${other}“`,
    /** How far the measuring is. */
    measuring: (day: number, of: number) =>
      day === 0 ? "noch kein Tag gemessen" : `Tag ${day} von ${of}`,
    /** The entries folded between two others, always two or more. */
    run: (entries: number) => `${entries} weitere ohne eigenes Ergebnis`,
    /** The same where the list begins with them. */
    runFirst: (entries: number) => `${entries} ohne eigenes Ergebnis`,
  },
  impact: {
    /**
     * How many of all events moved the figure, in one sentence, and how often it moved with nothing
     * noted for it (which is no event).
     */
    answer: (moved: number, events: number, unnoted: number, uncounted: number) => {
      const often = unnoted === 1 ? "einmal" : `${unnoted}-mal`;
      const all = unnoted + uncounted;
      // No event is counted, and yet one has a name there: it was entered.
      if (events === 0 && uncounted > 0)
        return `${all === 1 ? "Einmal" : `${all}-mal`} hat sich etwas bewegt.`;
      if (events === 0)
        return unnoted === 0
          ? "Nichts eingetragen."
          : `Nichts eingetragen, aber ${often} hat sich etwas bewegt.`;
      const without = unnoted === 0 ? "." : `, ${often} ist nichts vermerkt.`;
      if (moved === 0)
        return events === 1
          ? `Bei dem einzigen Ereignis ist keine Wirkung zu sehen${without}`
          : `Bei keinem von ${events} Ereignissen ist eine Wirkung zu sehen${without}`;
      if (events === 1) return `Das einzige Ereignis hat etwas bewegt${without}`;
      if (moved === events)
        return `${events === 2 ? "Beide" : `Alle ${events}`} Ereignisse haben etwas bewegt${without}`;
      return moved === 1
        ? `Eines von ${events} Ereignissen hat etwas bewegt${without}`
        : `${moved} von ${events} Ereignissen haben etwas bewegt${without}`;
    },
    /** Under the sum of all of it, and, with a capital, before it as the last row of a list. */
    together: (way: "more" | "less" | "even") =>
      way === "even"
        ? "zusammen wie üblich"
        : `zusammen ${way === "less" ? "weniger" : "mehr"} als üblich`,
    /**
     * The same where nothing may say which way it went. A noun, as „zusammen“ would read on into the
     * „wie üblich“ that may stand right under it.
     */
    sum: "Summe",
    /** At the line all of it is held against. */
    usual: "wie üblich",
    /**
     * Between the count of the steps without words in the drawing and what they came to. `alone` where
     * no step has any.
     */
    steps: (count: number, alone: boolean): string =>
      `${alone ? "" : "weitere "}${count === 1 ? "Stufe mit" : "Stufen mit zusammen"}`,
    /** After the count of what moved nothing: beside what did, and where nothing did. */
    others: (count: number): string => (count === 1 ? "anderes" : "andere"),
    events: (count: number): string => (count === 1 ? "Ereignis" : "Ereignisse"),
    /** What came of so many of them, joined by commas. */
    chance: (count: number) => `${count} im Rahmen des Zufalls`,
    shared: (count: number) => `${count} an denselben Tagen wie ein anderes`,
    measuring: (count: number) => `${count} ${count === 1 ? "wird" : "werden"} noch gezählt`,
    unknown: (count: number) => `${count} mit zu wenig Daten`,
    /** What came of one of them, after its name; no more than chance is `timeline.chance`. */
    one: {
      shared: "an denselben Tagen wie ein anderes",
      measuring: "wird noch gezählt",
      unknown: "zu wenig Daten",
    },
    /** The heading of those without a kind, in a list by kinds. */
    noKind: "Ohne Art",
    /**
     * After a count of more that moved it, up to the largest of them: „15 weitere, bis +272 €“. Without
     * that one where the figures are hidden.
     */
    more: (most?: string) => (most === undefined ? "weitere" : `weitere, bis ${most}`),
    /** The start all lines share, a while after it, and over how long an event brought its figure. */
    start: "Beginn",
    after: germanSpans("nach"),
    within: germanSpans("in"),
    hint: "Mit den Pfeiltasten durch die Ereignisse gehen.",
  },
  otpField: {
    /** The name of each box after the first. */
    slot: (position: number, total: number) => `Ziffer ${position} von ${total}`,
  },
  numberField: {
    decrement: "Verringern",
    increment: "Erhöhen",
    /** What a screen reader says the field is (`aria-roledescription`). */
    role: "Zahlenfeld",
    /** What a number outside the field's limits is told, where the caller gave no words. */
    limits: {
      between: (min: string, max: string) => `Gib eine Zahl zwischen ${min} und ${max} ein.`,
      from: (min: string) => `Gib eine Zahl ab ${min} ein.`,
      until: (max: string) => `Gib eine Zahl bis ${max} ein.`,
    },
    /** What a number between two steps is told. */
    whole: "Gib eine ganze Zahl ein.",
    step: (step: string) => `Gib eine Zahl in Schritten von ${step} ein.`,
    stepFrom: (step: string, min: string) =>
      `Gib eine Zahl in Schritten von ${step} ab ${min} ein.`,
  },
  avatar: {
    /** What a presence dot is called. */
    presence: {
      online: "Online",
      away: "Abwesend",
      offline: "Offline",
    },
  },
  callout: {
    /** The title of each tone when the caller gives none. */
    note: "Hinweis",
    tip: "Tipp",
    important: "Wichtig",
    warning: "Warnung",
    caution: "Vorsicht",
  },
  link: {
    /** Said after a link that leaves the site. */
    external: "öffnet in einem neuen Tab",
  },
  pager: {
    /** The navigation's name (an attribute: a Server Component passes it). */
    label: "Weitere Seiten",
    next: "Nächste Seite",
    previous: "Vorherige Seite",
  },
  playerControls: {
    /** The first key, by what a press does: it plays, or it pauses. */
    play: "Abspielen",
    pause: "Anhalten",
    restart: "Von vorn",
    /** The name of the speeds. */
    speed: "Tempo",
    /** The key that skips the stretches where nothing happens. */
    skip: "Leerlauf überspringen",
    /** The name of the scrubber. */
    position: "Stelle der Wiedergabe",
    /** What the scrubber says it stands at: „0:42 von 3:10“. */
    at: (now: string, total: string) => `${now} von ${total}`,
  },
  audioPlayer: {
    /** Under the bar, when the browser cannot load or play the clip. */
    failed: "Die Aufnahme lässt sich nicht abspielen.",
  },
  diffView: {
    /** A file's kind of change, in its badge. */
    added: "Neu",
    removed: "Entfernt",
    changed: "Geändert",
    /** The unchanged lines folded between two hunks. */
    folded: (lines: number) =>
      lines === 1 ? "Eine unveränderte Zeile" : `${lines} unveränderte Zeilen`,
    /** A changed file whose lines are the same: only its final line break came or went. */
    onlyNewline: "Nur der Zeilenumbruch am Ende hat sich geändert.",
    /** An empty file that was added or removed. */
    emptyFile: "Die Datei ist leer.",
  },
  parameterList: {
    required: "erforderlich",
    optional: "optional",
    default: "Standard:",
  },
  bands: {
    /**
     * What a band's tone means where the page gave it no word: for assistive tech, and in the
     * filter and the groups of a `DatabaseView`.
     */
    success: "Gut",
    warning: "Mittel",
    danger: "Schlecht",
    neutral: "Neutral",
  },
  rating: {
    /** What a row of stars says to assistive tech; `value` is written in the page's language. */
    given: (value: string, max: number) => `${value} von ${max} ${max === 1 ? "Stern" : "Sternen"}`,
    /** The same in figures, where a row of so many stars has no room: beside a match in a dock. */
    figure: (value: string, max: number) => `${value} von ${max}`,
    none: "Keine Bewertung",
  },
  rank: {
    /** Before the number, where nothing else on the page says that it is a place. */
    word: "Platz",
    /** What assistive tech hears of a place; the numbers come written in the page's language. */
    place: (place: string, of: string) => `Platz ${place} von ${of}`,
    /** In the place's stead where one is only known to stand past the end of the list. */
    beyond: (of: string) => `hinter Platz ${of}`,
    unknown: "unbekannt",
    placeUnknown: "Platz unbekannt",
    /** The best place within reach, or the best and the last of several. */
    reach: (best: string, last?: string) =>
      last === undefined ? `Platz ${best} erreichbar` : `Platz ${best} bis ${last} erreichbar`,
  },
  ofHundred: {
    /** What the figure is out of, where each mark is one thing: „5 von 9“. */
    of: (whole: string) => `von ${whole}`,
    /** The same where a mark stands for more than one: „35 von je 100“. */
    ofEvery: (whole: string) => `von je ${whole}`,
    /** In the figure's place where it is less than one of a hundred. */
    under: "Unter 1",
    /** The same in the legend, beside the name of what there is so little of. */
    lessThanOne: "unter 1",
    /** The real figures under such a rate. */
    exact: (value: string, of: string) => `genau ${value} von ${of}`,
    /** In its place where the figure is more than what it is out of: „386 von 340“ is no mistake. */
    moreThan: (more: string, of: string) => `${more} mehr als ${of}`,
    /** In the figure's place where nobody knows it. */
    unknown: "Nicht bekannt",
    /** Under it: what nobody knows, read on with the caller's words. */
    howMany: (of: string) => `Wie viele von ${of}`,
    /** The same where that figure is hidden, or not known either. */
    howManyOfThem: "Wie viele von den",
    /** Said by itself where the things are too few to conclude anything from. */
    tooFew: "Zu wenige für eine Aussage",
  },
  scoreRing: {
    /** In the ring of a score that was not measured, and what assistive tech hears there. */
    none: "k.\u00a0A.",
    notMeasured: "Nicht gemessen",
    /**
     * After the score and its band, for assistive tech, how it moved against the earlier one:
     * „74, Mittel, um 5 Punkte gestiegen“. `points` is written without its sign.
     */
    change: (trend: "up" | "down" | "flat", points: string, single: boolean): string =>
      trend === "flat"
        ? "unverändert"
        : `um ${points} ${single ? "Punkt" : "Punkte"} ${trend === "up" ? "gestiegen" : "gesunken"}`,
  },
  masked: {
    /** What assistive tech hears in the place of a value that is masked (a privacy mode). */
    hidden: "Ausgeblendet",
  },
  stat: {
    /** Which way a change went, for assistive tech. */
    up: "Gestiegen",
    down: "Gesunken",
    flat: "Unverändert",
    /** What a figure that is still on its way says to assistive tech. */
    loading: "Wird geladen",
  },
  writtenSummary: {
    /** A run in progress. */
    writing: "Wird geschrieben",
    /** Who wrote the text, in its foot. */
    writtenBy: (name: string) => `Geschrieben von ${name}`,
    /** The text is older than the numbers it speaks of. */
    stale: "Vor den neuesten Zahlen",
  },
  steps: {
    /** Where a step stands, for assistive tech. */
    done: "Erledigt",
    current: "Aktueller Schritt",
    upcoming: "Steht aus",
  },
  anchorHeading: {
    /** The link beside a heading (an attribute: a Server Component passes it). */
    label: "Link zu diesem Abschnitt",
  },
  chip: {
    /** The key that removes a chip (an attribute: a Server Component passes it). */
    remove: "Entfernen",
  },
  fileThumbStack: {
    /** The name of a stack of files (an attribute: a Server Component passes it). */
    count: (count: number) => (count === 1 ? "1 Datei" : `${count} Dateien`),
  },
  colorSwatchGroup: {
    /** What assistive tech calls the palette when the caller names none. */
    label: "Farbe",
  },
  colorField: {
    invalid: "Gib eine Farbe als Hex-Wert ein, zum Beispiel #5b4fcf.",
    /** The placeholder, around an example the field would read. */
    example: (example: string) => `z. B. ${example}`,
    /** The line under the field: the ratio against the other colour, and whether text reads. */
    contrastEnough: (ratio: string) => `Kontrast ${ratio} : 1, reicht für Text`,
    contrastLow: (ratio: string) => `Kontrast ${ratio} : 1, zu wenig für Text`,
  },
  picker: {
    /** The key at the end of a date field, and the key that closes its sheet. */
    open: "Kalender öffnen",
    done: "Fertig",
  },
  calendar: {
    /** What a day's name carries for assistive tech: "Heute, Samstag, 14. November 2026". */
    today: "Heute",
    selected: "ausgewählt",
    /**
     * A calendar that only shows a range (`readOnly`): the name of a month's grid, around the
     * month („November 2026, Vorschau“), and what a day in the range carries after its name
     * („Mittwoch, 18. November 2026, im Zeitraum“). Justin's words, 2026-12-15.
     */
    preview: (month: string) => `${month}, Vorschau`,
    shown: "im Zeitraum",
    /** The keys beside the year over a grid of months. */
    previousYear: "Zum vorherigen Jahr",
    nextYear: "Zum nächsten Jahr",
  },
  dateField: {
    /**
     * Around an example the field would read. It comes from the formatter of the language
     * (30.11.2026, in English 11/30/2026), as the days in `limits` do.
     */
    invalid: (example: string) => `Gib ein Datum ein, zum Beispiel ${example}.`,
    invalidWithTime: (example: string) => `Gib Datum und Uhrzeit ein, zum Beispiel ${example}.`,
    limits: {
      between: (min: string, max: string) => `Wähle ein Datum zwischen dem ${min} und dem ${max}.`,
      from: (min: string) => `Wähle ein Datum ab dem ${min}.`,
      until: (max: string) => `Wähle ein Datum bis zum ${max}.`,
    },
    /** The placeholder, around an example the field would read. */
    example: (example: string) => `z. B. ${example}`,
    /** The name of the sheet with the calendar. */
    sheet: "Datum wählen",
    sheetWithTime: "Datum und Uhrzeit wählen",
    time: "Uhrzeit",
  },
  timeField: {
    invalid: (example: string) => `Gib eine Uhrzeit ein, zum Beispiel ${example}.`,
    between: (min: string, max: string) => `Wähle eine Uhrzeit zwischen ${min} und ${max}.`,
    from: (min: string) => `Wähle eine Uhrzeit ab ${min}.`,
    until: (max: string) => `Wähle eine Uhrzeit bis ${max}.`,
    example: (example: string) => `z. B. ${example}`,
    /** The name of the list of times. */
    list: "Uhrzeiten",
  },
  fileDropArea: {
    /** What the picture under the pointer says for this many dragged items. */
    items: (count: number) => (count === 1 ? "1 Datei" : `${count} Dateien`),
  },
  selectField: {
    /** Shown in the select while nothing is chosen. */
    placeholder: "Bitte wählen",
  },
  field: {
    /** The quiet mark beside the label of a field that may be left empty. */
    optional: "Optional",
    /** What assistive tech hears with that field's help, in place of the mark it skips. */
    optionalNote: "Optional.",
  },
  sideNavTree: {
    /** The name of the chevron that folds a row's children. */
    toggle: "Unterordner",
  },
  tracker: {
    /** What assistive tech calls the strip. */
    role: "Verlauf",
    /** Said after the strip's name: how the keyboard moves through it. */
    hint: "Mit den Pfeiltasten durch die Einträge gehen.",
    status: {
      success: "In Ordnung",
      warning: "Gestört",
      danger: "Ausgefallen",
      none: "Keine Daten",
    },
  },
  shortcut: {
    /**
     * Written on the keys of a `Shortcut` (and of a menu row's `shortcut`) where a keyboard that
     * is not Apple's prints a word: „Strg K“, „Entf“. An Apple keyboard's symbols (⌘ ⌥ ⌦) are
     * no words and stay out of the table.
     */
    caps: {
      ctrl: "Strg",
      alt: "Alt",
      delete: "Entf",
      esc: "Esc",
      space: "Leertaste",
    },
    /** What assistive tech hears for each key of a `Shortcut`: „Steuerung K“. */
    names: {
      /** ⌘, `mod` on an Apple keyboard. */
      command: "Befehlstaste",
      /** ⌃, `ctrl` on an Apple keyboard. */
      control: "Control",
      /** ⌥, `alt` on an Apple keyboard. */
      option: "Wahltaste",
      /** Strg, `mod` and `ctrl` on every other keyboard. */
      ctrl: "Steuerung",
      alt: "Alt",
      shift: "Umschalttaste",
      enter: "Eingabetaste",
      esc: "Escape",
      tab: "Tabulatortaste",
      space: "Leertaste",
      backspace: "Rücktaste",
      delete: "Entfernen",
      up: "Pfeil nach oben",
      down: "Pfeil nach unten",
      left: "Pfeil nach links",
      right: "Pfeil nach rechts",
      plus: "Plus",
    },
  },
  shortcutList: {
    /** Between two shortcuts that do the same: „J oder ↓“. */
    or: "oder",
  },
  relativeTime: {
    /**
     * What `formatRelativeTime` and `RelativeTime` say for a moment under a minute ago, and
     * under a minute ahead, where `Intl` has no word of its own but „jetzt“.
     */
    justNow: "gerade eben",
    soon: "gleich",
  },
};

/** The shape of a table: what every language has to say. */
export type Messages = typeof german;

export const de: Messages = german;

export const en: Messages = {
  message: {
    good: "Good answer",
    bad: "Bad answer",
    stopped: "The answer was stopped.",
    retry: "Try again",
    user: "You",
    assistant: "AI",
    either: (good, bad) => `${good} or ${bad}`,
  },
  promptInput: {
    label: "Message to the AI",
    send: "Send",
    stop: "Stop",
    attachments: "Attachments",
    attach: "Attach file",
    add: "Add",
    chosen: "Added",
    remove: (name) => `Remove ${name}`,
  },
  siteHeader: {
    close: "Close menu",
  },
  sidebar: {
    close: "Close",
    trigger: "Sidebar",
    back: "Back",
  },
  searchField: {
    clear: "Clear search",
  },
  searchDock: {
    label: "Search",
    placeholder: "Search",
    open: "Open search",
    clearText: "Clear text",
    clearAll: "Clear search",
    found: "found",
    groupFilters: "Filters",
    groupRecent: "Recent searches",
    groupItems: "Results",
    quickFilters: "Quick filters",
    filters: "Active filters",
    filtersHint: (count) =>
      `${count === 1 ? "One filter" : `${count} filters`} on. At the start of the field, the left arrow key leads to the filters.`,
    quote: (text) => `“${text}”`,
    pill: (search) => `Open search: ${search}`,
  },
  banner: {
    close: "Close notice",
    tone: {
      info: "Note",
      success: "Done",
      warning: "Warning",
      danger: "Error",
    },
  },
  charts: {
    empty: "There are no values for this period yet.",
    change: "Change",
    less: "Less",
    more: "More",
    of: "of",
    ofTarget: "of target",
    underShare: (least) => `under ${least}`,
    chart: "Chart",
    calendar: "Calendar",
    hintValues: "Use the arrow keys to move through the values.",
    hintMarkers:
      "Use Page Up and Page Down to move between events, and Space to open all of a day.",
    hintOpen: "Use Space to open all events of a day.",
    hintSteps: "Use the arrow keys to move through the steps.",
    hintRows: "Use the arrow keys to move through the rows.",
    hintDays: "Use the arrow keys to move through the days.",
    hintCells: "Use the arrow keys to move through the cells.",
    total: "Total",
    running: "Running total",
    time: "Time",
    markers: "Events",
    markersCount: (count) => `${count} events`,
    details: "More details",
    quiet: "No value",
    missing: "No data",
    usualLevel: (from) => (from ? `usual, from ${from}` : "usual"),
    usualAt: (value) => `usually ${value}`,
    againstUsual: "against the usual",
    asUsual: "as usual",
    allAsUsual: (from) => (from ? `as usual, from ${from}` : "as usual"),
    soFar: "so far",
    stretches: "Unusual periods",
    nothingNoted: "Nothing noted",
    weekFrom: (day) => `Week of ${day}`,
    until: "to",
    andOthers: (count) => `and ${count} more`,
    way: {
      today: "Today",
      now: "Now",
      about: "about",
      ahead: "if it goes on like this",
      span: (low, high) => `${low} to ${high}`,
      possible: "possible",
      riseToday: "today",
      riseNow: "now",
      atEnd: "in the end",
      by: (day) => `by ${day}`,
      missing: "Expected to be short by",
      tooMuch: "Expected to be over by",
      above: "Expected above the goal by",
      below: "Expected below the goal by",
      missingToday: "Short today by",
      tooMuchToday: "Over today by",
      aboveToday: "Above the goal today by",
      belowToday: "Below the goal today by",
      met: "Expected to be",
      atGoal: "at the goal",
      left: (figure) => `then still short by ${figure}`,
      leftOver: (figure) => `then still over by ${figure}`,
      enough: "which reaches the goal",
      reachedOn: "reached on",
      reachedAboutOn: "reached around",
      reached: "reached",
      reachedAbout: "reached around",
      unsaid: "Where it is heading cannot be said yet.",
      places: (count) => (count === 1 ? "place" : "places"),
      onePlace: (words) => words,
    },
    category: "Category",
    step: "Step",
    row: "Row",
    ratePrevious: "of the previous step",
    rateFirst: "of the first step",
    rateNone: "not a share of the previous step",
    rateOf: (step) => `of “${step}”`,
    rateUnknown: "share not known",
    countUnknown: "not known",
    usual: "of the usual",
    widthApart: "The width shows the share of the usual, not the count.",
    widthsApart: "Where a share of the usual is given, the width shows that share, not the count.",
    marked: "Weakest step",
    door: "Entry",
    joined: "Combined",
    notJoined: (joined = "Combined") => `not counted in ${joined}`,
    origin: "of which",
    doors: "Entries",
    ends: "In the end",
    left: (step) => `Did not go on after “${step}”`,
    asFarAs: (step) => `as far as “${step}”`,
    goOn: "went on",
    gone: "did not go on",
    notCounted: "not counted in",
    streamApart: "The thickness of the stream shows the share of the usual, not the count.",
    streamsApart:
      "Where a share of the usual is given, the thickness of the stream shows that share, not the count.",
    hintFlows: "Use the arrow keys to follow the flow, Enter to pin it.",
    from: "From",
    to: "To",
    flow: "Amount",
    others: (count) => `${count} more`,
    pinned: "Pinned",
    released: "Released",
    most: "Peak",
    notYet: "Not yet",
    reached: "reached",
    notPart: "Not included",
    stepsOpen: (count: number) => (count === 1 ? "1 step to take" : `${count} steps to take`),
    map: "World map",
    mostCountry: "Most",
    hintCountries: "Use the arrow keys to move through the countries.",
    hintCountriesOpen: "Use the arrow keys to move through the countries, Enter to open one.",
    country: "Country",
    amount: "Value",
    offMap: "Not on the map",
    nowhere: "No country is known for these values.",
    wholeMap: "Whole world",
    framedMap: "Zoom in",
    rate: {
      above: "clearly higher",
      below: "clearly lower",
      within: "within chance",
      usual: "usual",
      few: "too few counted",
      unknown: "not known",
      counting: "still counting",
      alone: "Nothing to compare with yet",
      per: "for",
      period: "Period",
      share: "Share",
      rate: "Rate",
      counted: "Counted",
      compared: "Against the usual",
    },
  },
  expectation: {
    tells: (size, day) => `${size} would show from ${day}`,
    never: (days) => (days === 1 ? "Would not show in one day" : `Would not show in ${days} days`),
    needs: (days) => `only after ${days} days`,
    soFar: (size) => `${size} so far`,
    within: "no more than chance",
    beyond: "more than chance",
    against: "against what was expected",
    came: "It came true",
    missed: "It did not come true",
    opposite: "The opposite came true",
    untold: "Could not be told",
    alike: "about as much as expected",
    more: "more than expected",
    less: "less than expected",
    tooSmall: (size, days) =>
      `the expected ${size} is too little for ${days === 1 ? "one day" : `${days} days`}`,
    tooFew: (size, days, isOver) =>
      `the expected ${size} is too little for ${isOver ? "" : "at most "}${days === 1 ? "one counted day" : `${days} counted days`}`,
    either: "chance or the expectation, both are possible",
    noChance: "chance not known",
    leastChance: "chance not known exactly",
    chanceAtLeast: (size) => `chance, at least ${size}`,
    atLeast: (size) => `at least ${size}`,
    judgedFrom: (day) => `judged from ${day}`,
    tellsShort: (day) => `Would show from ${day}`,
    neverShort: "Would not show",
    neverLater: "would not show",
    oppositeShort: "Opposite",
    tellsIn: (size, day, days) =>
      `${size} would show from ${day}, ${days === 1 ? "tomorrow" : `in ${days} days`}`,
    tellsEarly: (size, day) => `from ${day}, ${size} would show`,
    tellsLate: (size, day) => `${size} would show from ${day}`,
    tellsBare: (size, day) => `${size} would show from ${day}`,
    tellsBareEarly: (size, day) => `from ${day}, ${size} would show`,
    told: (size, day) => `${size} would have shown from ${day}`,
    toldEarly: (size, day) => `from ${day}, ${size} would have shown`,
    toldLate: (size, day) => `${size} would have shown from ${day}`,
    toldBare: (size, day) => `${size} would have shown from ${day}`,
    toldBareEarly: (size, day) => `from ${day}, ${size} would have shown`,
    since: (day) => `clear since ${day}`,
    sinceTurned: (day) => `from ${day} on it is clear`,
    onDay: (day, n) => `${day}, day ${n}`,
    addedUp: (day) => `added up through ${day}`,
    expected: (size) => `${size} expected`,
    measured: (size) => `${size} measured`,
    leads: (size) => `${size} if this holds`,
    before: "as before",
    chance: (size) => `by chance up to ${size}`,
    today: "Today",
    notCounted: (days) => (days === 1 ? "1 day not counted" : `${days} days not counted`),
    by: (day, n) => `By ${day}, day ${n}`,
    eitherWay: (size) => `±${size}`,
    byChance: "possible by chance",
    change: "so far",
    wouldTell: "would show",
    wouldNotTell: "would not show yet",
    uncounted: "not counted",
  },
  withinLimits: {
    good: "good",
    fair: "fair",
    poor: "poor",
    under: "too low",
    over: "too high",
    slightly: "slightly",
    far: "far",
    above: "over",
    below: "under",
    upTo: "up to",
    from: "from",
    to: "to",
    noLimit: "no limit",
    noLimits: "no limits",
    counting: "still counting",
    unrated: "not rated",
  },
  shortfall: {
    goal: "Goal",
    upTo: "up to",
    about: "about",
    unknown: "unknown",
    and: "and",
    step: "step",
    steps: "steps",
    more: "more",
    moreOne: "more",
    together: "together",
    ofThem: "of them chosen",
    noneKnown: "effect unknown",
    without: "without steps",
    withOne: "with the chosen step",
    withMany: "with the chosen steps",
    withKnown: "without the unknown ones",
    withThis: "with this step",
    withThese: "with these steps",
    then: "then",
    of: "of",
    toGoal: "to the goal",
    places: (count) => (count === 1 ? "place" : "places"),
    ofPlaces: (count) => (count === 1 ? "place" : "places"),
    onePlace: (words) => words,
    roughly: (words) =>
      words.replace("or more", "or so").replace("at least", "about").replace("exactly", "roughly"),
    missingAll: {
      under: "or more missing, even with every step",
      brief: "missing with every step",
      before: "still missing with all steps: at least",
      short: "missing with all: at least",
      least: "missing with all:",
    },
    missingOne: {
      under: "or more missing, even with this step",
      brief: "missing with this step",
      before: "missing after it: at least",
      short: "missing after it: at least",
      least: "missing after it:",
    },
    missingKnown: {
      under: "missing without the unknown ones",
      brief: "missing without the unknown ones",
      before: "missing with the known ones:",
      short: "missing with the known:",
      least: "missing with the known:",
    },
    missing: {
      under: "missing",
      brief: "missing",
      before: "missing to the goal:",
      short: "missing:",
      least: "missing:",
    },
    enough: "Can be enough",
    enoughFor: "exactly up to the goal",
    above: "more than needed",
    aboveGoal: "above the goal",
    reached: "Goal reached",
    reachedBy: "even without steps",
  },
  outliers: {
    others: "The others",
    chance: "What chance allows",
    lower: "lower",
    higher: "higher",
    rate: "Rate",
    worth: "Difference",
    thickness: (worth) => `Thickness: ${worth}`,
    size: (worth) => `Size: ${worth}`,
    instead: (others) => `vs ${others}`,
    many: (count, unit) =>
      `many${unit === undefined ? "" : ` ${unit}`}${count === undefined ? "" : `, up to ${count}`}`,
    few: (count, unit) =>
      `few${unit === undefined ? "" : ` ${unit}`}${count === undefined ? "" : `, from ${count}`}`,
    tooFew: (unit) => (unit === undefined ? "too few" : `too few ${unit}`),
    unknown: "not known",
    incomplete: "not final",
    within: "Within chance",
    unjudged: "Can’t be judged",
    withinCount: (count) => `${count} within chance`,
    unjudgedCount: (count) => `${count} can’t be judged`,
    nobody: "Nothing differs more than chance allows.",
    alone: "There is nothing else to compare it with.",
    more: (count) => `Show ${count} more`,
    all: (count) => `Show all ${count}`,
    fewer: "Show fewer",
    points: "pts",
  },
  trackRecord: {
    worked: "Worked",
    of: (judged) => `of ${judged}`,
    sum: "In total",
    usual: "Usual",
    chance: "Within chance",
    worse: "Backfired",
    ownRange: "With a range of its own",
    range: (low, high) => `${low} to ${high}`,
    wouldBeChance: "would be chance",
    unjudged: "No verdict yet",
    never: "not tried yet",
    outcomes: {
      worked: "worked",
      chance: "could be chance",
      worse: "backfired",
      few: "too little data",
      open: "still counting",
      unknown: "not known",
    },
    tries: (count) => `${count} tries`,
    openCount: (count) => `${count} still counting`,
    fewCount: (count) => `${count} with too little data`,
    unknownCount: (count) => `${count} not known`,
    tried: "Try",
    date: "Day",
    value: "Against the usual",
    outcome: "Result",
    hint: "Use the arrow keys to move through the tries.",
    hintOpen: "Use the arrow keys to move through the tries, Enter to open one.",
  },
  sources: {
    title: "Sources",
    newTab: "opens in a new tab",
    label: (number, title) => `Source ${number}: ${title}`,
  },
  tableOfContents: {
    title: "On this page",
  },
  dateRangeField: {
    presets: "Presets",
    invalid: (example) => `Enter a date range, for example ${example}.`,
    invalidWithTime: (example) => `Enter a start and an end, for example ${example}.`,
    sheet: "Choose a date range",
    from: "From",
    to: "to",
    lastDays: (count) => `Last ${count} days`,
    invalidMonths: (example) => `Enter a month or a range, for example ${example}.`,
    invalidMonth: (example) => `Enter a month, for example ${example}.`,
    monthLimits: {
      between: (min, max) => `Choose a month between ${min} and ${max}.`,
      from: (min) => `Choose a month from ${min} on.`,
      until: (max) => `Choose a month up to ${max}.`,
    },
    invalidPreset: "Choose one of the ranges in the list.",
    openPresets: "Open list",
    steps: "Date range",
    previous: "Previous period",
    next: "Next period",
    previousMonth: "Previous month",
    nextMonth: "Next month",
  },
  fileGrid: {
    loading: "The files are loading.",
  },
  fileTile: {
    retry: "Try again",
    cancelName: (name) => `Cancel uploading ${name}`,
    folder: "Folder",
    status: {
      uploading: "Uploading",
      done: "Uploaded",
      error: "Failed",
    },
  },
  storedSecretField: {
    saved: "Saved",
    stored: "Set",
    ending: "ends in",
    replace: "Replace",
    reveal: "Show",
    hide: "Hide",
  },
  fileUpload: {
    title: "Drag files here",
    dropTitle: "Drop to add them",
    button: "Choose files",
    retry: "Try again",
    remove: (name) => `Remove ${name}`,
    status: {
      waiting: "Waiting",
      uploading: "Uploading",
      done: "Uploaded",
      error: "Failed",
    },
    of: "of",
  },
  drawer: {
    close: "Close",
  },
  detailPane: {
    label: "Details",
    resize: "Width of the side pane",
  },
  secretField: {
    reveal: "Show",
    hide: "Hide",
    copy: "Copy",
    copied: "Copied",
    copiedMessage: "Copied to the clipboard.",
    failed: "Selected",
    failedMessage: (keys) => `Not copied. The value is selected and can be copied with ${keys}.`,
  },
  quote: {
    copy: "Copy text",
    copiedMessage: "The text was copied.",
    failedMessage: (keys) =>
      `The text was not copied. It is selected and can be copied with ${keys}.`,
  },
  toast: {
    close: "Close",
    label: "Notifications",
  },
  copy: {
    copiedMessage: "Copied to the clipboard.",
    copy: "Copy",
    copied: "Copied",
    selected: "Selected",
    failed: "Not copied",
    selectedMessage: (keys) => `Not copied. The text is selected and can be copied with ${keys}.`,
    failedMessage: "Not copied. The browser refused access to the clipboard.",
    keys: "Ctrl+C",
  },
  combobox: {
    clear: "Clear selection",
    open: "Open list",
    chips: "Selected",
    empty: "Nothing found.",
    list: "Suggestions",
    create: (label) => `Create “${label}”`,
    remove: (name) => `Remove ${name}`,
    chipsHint: (count) =>
      `${count} selected. At the start of the field, the left arrow key leads to the chosen entries.`,
  },
  select: {
    search: "Search the list",
    searchPlaceholder: "Search",
    empty: "Nothing found.",
    list: "Options",
  },
  codeBlock: {
    wrap: "Wrap lines",
    download: "Download",
    downloaded: "Downloaded",
    downloadedMessage: "The file was downloaded.",
    copy: "Copy code",
    copiedMessage: "The code was copied.",
    failedMessage: (keys) =>
      `The code was not copied. It is selected and can be copied with ${keys}.`,
    label: "Code",
    fold: (hidden) => (hidden === 1 ? "1 more line" : `${hidden} more lines`),
    added: "added",
    removed: "removed",
  },
  editableName: {
    label: "Name",
  },
  tokenField: {
    empty: "Nothing found.",
    list: "Values",
    hint: (trigger) => `Type ${trigger} to insert a value.`,
  },
  databaseView: {
    changePoints: (amount) => `${amount}\u00a0pts`,
    points: (single) => (single ? "point" : "points"),
    sortChangeAscending: "Biggest drop first",
    sortChangeDescending: "Biggest rise first",
    valuePending: "Loading",
    views: "Views",
    search: "Search entries",
    searchPlaceholder: "Search",
    found: (count) => (count === 1 ? "1 result" : `${count} results`),
    hits: (count) => (count === 1 ? "result" : "results"),
    applied: "Search, filters and sort",
    nothingFound: (query) => `Nothing found for “${query}”.`,
    noMatch: "No entry matches the filters.",
    filter: "Filter",
    clearFilters: "Remove all filters",
    yes: "Yes",
    no: "No",
    sort: "Sort",
    manual: "Own order",
    ascending: "Ascending",
    descending: "Descending",
    title: "Title",
    sortAscending: "Sort ascending",
    sortDescending: "Sort descending",
    hideProperty: "Hide property",
    columnWidth: (column) => `Width of column “${column}”`,
    columnAutomatic: "Automatic",
    columnPixels: (px) => `${px} pixels`,
    actions: "Actions",
    options: "View",
    layout: "Layout",
    layouts: { list: "List", board: "Board", table: "Table", calendar: "Calendar" },
    groupBy: "Group by",
    noGroups: "No grouping",
    properties: "Properties",
    hiddenGroups: "Hidden groups",
    new: "New",
    newIn: (group, label = "New") => `${label} in “${group}”`,
    titlePlaceholder: "Enter a title",
    untitled: "Untitled",
    noValue: "Not set",
    stars: (count) => (count === 1 ? "1 star" : `${count} stars`),
    noBand: "Other values",
    known: "With a value",
    add: (property) => `Add ${String(property).toLowerCase()}`,
    open: "Open",
    unread: "Unread",
    openLink: "Open link",
    more: "More actions",
    rename: "Rename",
    duplicate: "Duplicate",
    delete: "Delete",
    duplicateSome: (count, of) => `Duplicate ${count} of ${of}`,
    deleteSome: (count, of) => `Delete ${count} of ${of}`,
    choose: "Select",
    moveTo: "Move to",
    assign: "Assign",
    details: "Properties of “{title}”",
    hideGroup: "Hide group",
    fold: (group) => `Collapse “${group}”`,
    showMore: (count) => `Show ${count} more`,
    emptyTitle: "No entries yet.",
    emptyText: "What is created shows up here.",
    emptyColumn: "Nothing in this column.",
    loading: "The entries are loading.",
    clear: "Remove",
    today: "Today",
    tomorrow: "Tomorrow",
    nextWeek: "In a week",
    save: "Apply",
    moved: (title, group, place, count) =>
      `“${title}” is now in “${group}”, at position ${place} of ${count}.`,
    movedHere: (title, place, count) => `“${title}” is now at position ${place} of ${count}.`,
    movedMany: (count, group) => `${count} entries are now in “${group}”.`,
    atEdge: "It cannot go any further.",
    cancelled: (title) => `Not moved. “${title}” is back in its place.`,
    refused: "The change could not be saved.",
    deleted: (count) => (count === 1 ? "1 entry deleted." : `${count} entries deleted.`),
    notDeleted: (count) =>
      count === 1
        ? "1 entry stays: it cannot be deleted."
        : `${count} entries stay: they cannot be deleted.`,
    moveHint: "Alt and the arrow keys move the entry.",
    carrying: (count) => (count === 1 ? "1 entry" : `${count} entries`),
    newView: "New view",
    newViewIn: (database) => `New view in “${database}”`,
    viewName: "Name",
    createView: "Create",
    renameView: "Rename view",
    viewMenu: (view) => `View “${view}”`,
    viewCopy: (view) => `${view} (copy)`,
    lastView: "One view always stays.",
    viewCreated: (view) => `View “${view}” created.`,
    viewDeleted: (view) => `View “${view}” deleted.`,
    calendar: {
      dateBy: "Date by",
      span: "Period",
      spans: { month: "Month", week: "Week", day: "Day" },
      turn: "Move through the calendar",
      previous: { month: "Previous month", week: "Previous week", day: "Previous day" },
      next: { month: "Next month", week: "Next week", day: "Next day" },
      today: "Today",
      week: (week) => `W${week}`,
      weekLong: (week) => `Week ${week}`,
      openWeek: (week) => `Open week ${week}`,
      openDay: (day) => `Open ${day}`,
      entries: (count) =>
        count === 0 ? "no entries" : count === 1 ? "1 entry" : `${count} entries`,
      more: (count) => `+${count} more`,
      moreOn: (count, day) =>
        count === 1 ? `1 more entry on ${day}` : `${count} more entries on ${day}`,
      newOn: (day, label = "New") => `${label} on ${day}`,
      newAt: (day, time, label = "New") => `${label} on ${day} at ${time}`,
      allDay: "All day",
      undated: "No date",
      undatedList: "Entries without a date",
      show: "Show",
      moveOn: "Move to …",
      movedTo: (title, day) => `“${title}” is now on ${day}.`,
      movedToAt: (title, day, time) => `“${title}” is now on ${day} at ${time}.`,
      noDate: "The entries have no date.",
      emptyHint: "Click a day to create an entry.",
      time: "Time",
      done: "Done",
      timeRefused: (time) => `Choose a time other than ${time}.`,
      timeMissing: "Enter a time.",
    },
  },
  cta: {
    send: "Send message",
    sentTitle: "The message was sent.",
    failedText: "The message was not sent. Try again.",
  },
  dialog: {
    close: "Close",
  },
  choiceDialog: {
    cancel: "Cancel",
  },
  confirmDialog: {
    cancel: "Cancel",
  },
  actionBar: {
    clear: "Clear selection",
    label: "Selection",
    count: "selected",
  },
  saveBar: {
    message: "Unsaved changes",
    discard: "Discard",
    save: "Save",
  },
  command: {
    label: "Commands",
    choose: "Select",
    move: "Navigate",
    back: "Back",
    close: "Close",
  },
  mediaPreview: {
    open: "Open PDF",
  },
  pagination: {
    label: "Pages",
    page: "Page {page}",
    position: "Page {page} of {pages}",
    previous: "Previous page",
    next: "Next page",
    first: "First page",
  },
  themeSwitch: {
    label: "Appearance",
    themes: {
      system: "System",
      light: "Light",
      dark: "Dark",
    },
  },
  breadcrumbs: {
    more: "More places",
    label: "Path",
  },
  conversation: {
    label: "Conversation",
    latest: "Latest",
  },
  attachment: {
    remove: (name) => `Remove ${name}`,
    status: {
      uploading: "Uploading",
      done: "Uploaded",
      error: "Failed",
    },
    kinds: {
      pdf: "PDF",
      image: "Image",
      sheet: "Spreadsheet",
      csv: "CSV",
      document: "Document",
      archive: "Archive",
      audio: "Audio",
      video: "Video",
      file: "File",
    },
  },
  trace: {
    status: {
      pending: "Pending",
      running: "Running",
      done: "Done",
      error: "Failed",
    },
  },
  timeline: {
    chance: "within chance",
    unknown: "no way to tell",
    shared: (other) => `same days as “${other}”`,
    measuring: (day, of) => (day === 0 ? "no day measured yet" : `day ${day} of ${of}`),
    run: (entries) => `${entries} more without a result of their own`,
    runFirst: (entries) => `${entries} without a result of their own`,
  },
  impact: {
    answer: (moved, events, unnoted, uncounted) => {
      const all = unnoted + uncounted;
      if (events === 0 && uncounted > 0) return `It moved ${all === 1 ? "once" : `${all} times`}.`;
      if (events === 0)
        return unnoted === 0
          ? "Nothing entered."
          : `Nothing entered, yet it moved ${unnoted === 1 ? "once" : `${unnoted} times`}.`;
      const without =
        unnoted === 0
          ? "."
          : `, and ${unnoted === 1 ? "one change has" : `${unnoted} changes have`} no note.`;
      if (moved === 0)
        return events === 1
          ? `The only event shows no effect${without}`
          : `None of ${events} events shows an effect${without}`;
      if (events === 1) return `The only event moved something${without}`;
      if (moved === events)
        return `${events === 2 ? "Both" : `All ${events}`} events moved something${without}`;
      return `${moved} of ${events} events moved something${without}`;
    },
    together: (way) =>
      way === "even"
        ? "as usual in total"
        : `${way === "less" ? "less" : "more"} than usual in total`,
    sum: "Sum",
    usual: "as usual",
    steps: (count, alone) =>
      `${alone ? "" : "more "}${count === 1 ? "step of" : "steps adding up to"}`,
    others: (count) => (count === 1 ? "other" : "others"),
    events: (count) => (count === 1 ? "event" : "events"),
    chance: (count) => `${count} within chance`,
    shared: (count) => `${count} on the same days as another`,
    measuring: (count) => `${count} still being counted`,
    unknown: (count) => `${count} with too little data`,
    one: {
      shared: "on the same days as another",
      measuring: "still being counted",
      unknown: "too little data",
    },
    noKind: "No kind",
    more: (most) => (most === undefined ? "more" : `more, up to ${most}`),
    start: "Start",
    after: englishSpans("after"),
    within: englishSpans("in"),
    hint: "Use the arrow keys to move through the events.",
  },
  otpField: {
    slot: (position, total) => `Digit ${position} of ${total}`,
  },
  numberField: {
    decrement: "Decrease",
    increment: "Increase",
    role: "Number field",
    limits: {
      between: (min, max) => `Enter a number between ${min} and ${max}.`,
      from: (min) => `Enter a number of ${min} or more.`,
      until: (max) => `Enter a number up to ${max}.`,
    },
    whole: "Enter a whole number.",
    step: (step) => `Enter a number in steps of ${step}.`,
    stepFrom: (step, min) => `Enter a number in steps of ${step} from ${min} on.`,
  },
  avatar: {
    presence: {
      online: "Online",
      away: "Away",
      offline: "Offline",
    },
  },
  callout: {
    note: "Note",
    tip: "Tip",
    important: "Important",
    warning: "Warning",
    caution: "Caution",
  },
  link: {
    external: "opens in a new tab",
  },
  pager: {
    label: "More pages",
    next: "Next page",
    previous: "Previous page",
  },
  playerControls: {
    play: "Play",
    pause: "Pause",
    restart: "Start over",
    speed: "Speed",
    skip: "Skip idle time",
    position: "Playback position",
    at: (now, total) => `${now} of ${total}`,
  },
  audioPlayer: {
    failed: "The recording cannot be played.",
  },
  diffView: {
    added: "Added",
    removed: "Removed",
    changed: "Changed",
    folded: (lines) => (lines === 1 ? "One unchanged line" : `${lines} unchanged lines`),
    onlyNewline: "Only the line break at the end changed.",
    emptyFile: "The file is empty.",
  },
  parameterList: {
    required: "required",
    optional: "optional",
    default: "Default:",
  },
  bands: {
    success: "Good",
    warning: "Fair",
    danger: "Poor",
    neutral: "Neutral",
  },
  rating: {
    given: (value, max) => `${value} out of ${max} ${max === 1 ? "star" : "stars"}`,
    figure: (value, max) => `${value} out of ${max}`,
    none: "No rating",
  },
  rank: {
    word: "Place",
    place: (place, of) => `Place ${place} of ${of}`,
    beyond: (of) => `beyond place ${of}`,
    unknown: "unknown",
    placeUnknown: "Place unknown",
    reach: (best, last) =>
      last === undefined ? `Place ${best} within reach` : `Places ${best} to ${last} within reach`,
  },
  ofHundred: {
    of: (whole) => `of ${whole}`,
    ofEvery: (whole) => `of every ${whole}`,
    under: "Under 1",
    lessThanOne: "under 1",
    exact: (value, of) => `exactly ${value} of ${of}`,
    moreThan: (more, of) => `${more} more than ${of}`,
    unknown: "Not known",
    howMany: (of) => `How many of ${of}`,
    howManyOfThem: "How many of the",
    tooFew: "Too few to tell",
  },
  scoreRing: {
    none: "n/a",
    notMeasured: "Not measured",
    change: (trend, points, single) =>
      trend === "flat" ? "unchanged" : `${trend} ${points} ${single ? "point" : "points"}`,
  },
  masked: {
    hidden: "Hidden",
  },
  stat: {
    up: "Up",
    down: "Down",
    flat: "Unchanged",
    loading: "Loading",
  },
  writtenSummary: {
    writing: "Writing",
    writtenBy: (name: string) => `Written by ${name}`,
    stale: "Before the latest numbers",
  },
  steps: {
    done: "Done",
    current: "Current step",
    upcoming: "Upcoming",
  },
  anchorHeading: {
    label: "Link to this section",
  },
  chip: {
    remove: "Remove",
  },
  fileThumbStack: {
    count: (count) => (count === 1 ? "1 file" : `${count} files`),
  },
  colorSwatchGroup: {
    label: "Color",
  },
  colorField: {
    invalid: "Enter a color as a hex value, for example #5b4fcf.",
    example: (example: string) => `e.g. ${example}`,
    contrastEnough: (ratio: string) => `Contrast ${ratio}:1, enough for text`,
    contrastLow: (ratio: string) => `Contrast ${ratio}:1, too low for text`,
  },
  picker: {
    open: "Open calendar",
    done: "Done",
  },
  calendar: {
    today: "Today",
    selected: "selected",
    preview: (month) => `${month}, preview`,
    shown: "in the range",
    previousYear: "Go to the previous year",
    nextYear: "Go to the next year",
  },
  dateField: {
    invalid: (example) => `Enter a date, for example ${example}.`,
    invalidWithTime: (example) => `Enter a date and a time, for example ${example}.`,
    limits: {
      between: (min, max) => `Choose a date between ${min} and ${max}.`,
      from: (min) => `Choose a date from ${min} on.`,
      until: (max) => `Choose a date up to ${max}.`,
    },
    example: (example) => `e.g. ${example}`,
    sheet: "Choose a date",
    sheetWithTime: "Choose a date and a time",
    time: "Time",
  },
  timeField: {
    invalid: (example) => `Enter a time, for example ${example}.`,
    between: (min, max) => `Choose a time between ${min} and ${max}.`,
    from: (min) => `Choose a time from ${min} on.`,
    until: (max) => `Choose a time up to ${max}.`,
    example: (example) => `e.g. ${example}`,
    list: "Times",
  },
  fileDropArea: {
    items: (count) => (count === 1 ? "1 file" : `${count} files`),
  },
  selectField: {
    placeholder: "Please choose",
  },
  field: {
    optional: "Optional",
    optionalNote: "Optional.",
  },
  sideNavTree: {
    toggle: "Subfolders",
  },
  tracker: {
    role: "History",
    hint: "Use the arrow keys to move through the entries.",
    status: {
      success: "Operational",
      warning: "Degraded",
      danger: "Down",
      none: "No data",
    },
  },
  shortcut: {
    caps: {
      ctrl: "Ctrl",
      alt: "Alt",
      delete: "Del",
      esc: "Esc",
      space: "Space",
    },
    names: {
      command: "Command",
      control: "Control",
      option: "Option",
      ctrl: "Control",
      alt: "Alt",
      shift: "Shift",
      enter: "Enter",
      esc: "Escape",
      tab: "Tab",
      space: "Space",
      backspace: "Backspace",
      delete: "Delete",
      up: "Up arrow",
      down: "Down arrow",
      left: "Left arrow",
      right: "Right arrow",
      plus: "Plus",
    },
  },
  shortcutList: {
    or: "or",
  },
  relativeTime: {
    justNow: "just now",
    soon: "soon",
  },
};

const tables: Record<Locale, Messages> = { de, en };

/** The table of a language, for a Server Component that passes words down as props. */
export function getMessages(locale: Locale): Messages {
  return tables[locale];
}
