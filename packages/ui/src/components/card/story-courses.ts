import type { MotifName } from "./story-motif";

// What the stories of a card that opens show: the winter programme of an evening school. All invented.

export type Course = {
  key: string;
  title: string;
  /** One sentence on what happens there. */
  text?: string;
  /** When: the card's last line. */
  when: string;
  motif?: MotifName;
};

export const courses: readonly Course[] = [
  {
    key: "stuehle",
    title: "Stühle flechten mit Binsen",
    text: "Sie bringen einen alten Stuhl mit und nehmen ihn mit neuem Sitz nach Hause.",
    when: "Sechs Abende ab 14. Januar",
    motif: "weave",
  },
  {
    key: "reparieren",
    title: "Lampen, Toaster und Radios gefahrlos öffnen und selbst wieder in Gang bringen",
    text: "Mit Messgerät und Lötkolben, ohne Vorkenntnisse.",
    when: "Zwei Samstage im Februar",
    motif: "lamp",
  },
  {
    key: "chor",
    title: "Chor",
    text: "Wir singen, was alle kennen. Noten lesen muss niemand.",
    when: "Jeden Dienstag um 19 Uhr",
    motif: "voices",
  },
  {
    key: "brot",
    title: "Brot aus Sauerteig",
    text: "Den Ansatz füttern Sie eine Woche lang zu Hause.",
    when: "Samstag, 25. Januar",
    motif: "dough",
  },
  {
    key: "steuer",
    title: "Die erste Steuererklärung nach der Rente",
    when: "Drei Vormittage im März",
  },
  {
    key: "sterne",
    title: "Den Winterhimmel lesen lernen",
    text: "Bei Wolken treffen wir uns im Saal und üben an der Karte, bei klarem Himmel auf dem Dach.",
    when: "Fünf Abende bei Neumond",
    motif: "sky",
  },
  {
    key: "italienisch",
    title: "Italienisch für die Reise",
    text: "Bestellen, fragen, danken.",
    when: "Zehn Montage ab 13. Januar",
  },
  {
    key: "obst",
    title: "Obstbäume schneiden",
    text: "In den Gärten am Kanal, bei jedem Wetter außer Eisregen.",
    when: "Samstag, 15. Februar",
  },
  {
    key: "brief",
    title: "Briefe in alter Schrift entziffern",
    text: "Bringen Sie mit, was auf dem Dachboden lag.",
    when: "Vier Donnerstage ab 6. Februar",
  },
  {
    key: "naehen",
    title: "Nähen: vom Bettlaken zur Schürze",
    text: "Maschinen stehen bereit.",
    when: "Fünf Mittwoche ab 5. Februar",
  },
  {
    key: "schach",
    title: "Schach am Vormittag",
    when: "Jeden Freitag um 10 Uhr",
  },
  {
    key: "erste-hilfe",
    title: "Erste Hilfe am Kind",
    text: "Eine Puppe zum Üben für je zwei Teilnehmende, Betreuung für die Kleinen im Nebenraum.",
    when: "Sonntag, 9. März",
  },
];
