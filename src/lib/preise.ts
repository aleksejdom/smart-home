// Preiskalkulator. Alle Preise entstehen aus Stunden mal Stundensatz, Endpreise in Euro ohne Geräte.
// Kleinunternehmer nach § 19 UStG, deshalb kommt keine Umsatzsteuer dazu.
// Zum Anpassen reicht meist die erste Zahl. Stand: Dezember 2026.
export const SAETZE = {
  stunde: 65,
  planung: { Wohnung: 3, Haus: 5, Unternehmen: 9 },
  grund: { 'Noch nichts': 5, KNX: 5, 'Gira X1': 1, 'Home Assistant': 1, 'Weiß ich nicht': 5 },
  jeRaum: { Licht: 0.5, Heizung: 0.5, Jalousien: 0.5 },
  pauschal: { Energieverbrauch: 4, 'Tür und Kamera': 3 },
  bestand: { 'Noch nichts': 1, KNX: 0.7, 'Gira X1': 0.5, 'Home Assistant': 0.5, 'Weiß ich nicht': 1 },
  oberflaeche: { grund: 5, jeRaum: 0.5, wand: 3 },
  abRaum: 10, // ab dem 11. Raum wiederholt sich vieles
  danach: 0.6,
  spanne: 1.25,
};

export const GEBAEUDE = ['Wohnung', 'Haus', 'Unternehmen'] as const;
export const WUENSCHE = ['Licht', 'Heizung', 'Jalousien', 'Energieverbrauch', 'Tür und Kamera'] as const;
export const SYSTEME = ['Noch nichts', 'KNX', 'Gira X1', 'Home Assistant', 'Weiß ich nicht'] as const;
export const BEDIENUNG = ['Handy und Tablet', 'Dazu ein Wandbildschirm'] as const;
export const RAEUME_MAX = 40;

export interface Auswahl {
  gebaeude: (typeof GEBAEUDE)[number];
  wuensche: (typeof WUENSCHE)[number][];
  system: (typeof SYSTEME)[number];
  bedienung: (typeof BEDIENUNG)[number];
  raeume: number;
}

/** Stunden für Planung, Einrichtung und Oberfläche */
export function stunden(a: Auswahl, S = SAETZE): [number, number, number] {
  const raeume = Math.min(a.raeume, S.abRaum) + Math.max(0, a.raeume - S.abRaum) * S.danach;
  const summe = (werte: Partial<Record<string, number>>) => a.wuensche.reduce((s, w) => s + (werte[w] ?? 0), 0);
  return [
    S.planung[a.gebaeude],
    S.grund[a.system] + summe(S.jeRaum) * raeume * S.bestand[a.system] + summe(S.pauschal),
    S.oberflaeche.grund + S.oberflaeche.jeRaum * raeume + (a.bedienung === 'Dazu ein Wandbildschirm' ? S.oberflaeche.wand : 0),
  ];
}

export function richtpreis(a: Auswahl, S = SAETZE) {
  const teile = stunden(a, S).map(h => h * S.stunde);
  const summe = teile.reduce((x, y) => x + y, 0);
  const auf50 = (n: number) => Math.round(n / 50) * 50;
  return { teile, summe, von: auf50(summe), bis: auf50(summe * S.spanne) };
}

export const euro = (n: number) => Math.round(n).toLocaleString('de-DE');
