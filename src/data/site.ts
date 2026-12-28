export const SITE = {
  name: 'HausVisu',
  region: 'Raum Stuttgart',
  inhaber: 'Aleksej Domowets',
  strasse: 'Arnoldstr. 16',
  plz: '70378',
  ort: 'Stuttgart',
  telefon: '0159 06372543',
  telefonLink: 'tel:+4915906372543',
  telefonIntl: '+4915906372543',
  mail: 'mail@hausvisu.de',
  whatsapp: 'https://wa.me/4915906372543',
} as const;

// Erst nach dem Livegang auf der finalen Domain dürfen Suchmaschinen die Seiten aufnehmen.
export const INDEXIERBAR = process.env.INDEXIERBAR === 'true';

// Mess-ID von Google Analytics (beginnt mit G-). Leer heißt: keine Messung, kein Banner.
export const GA_ID = /^G-[A-Z0-9]+$/.test(process.env.GA_ID ?? '') ? process.env.GA_ID! : '';

export const NAV = [
  { name: 'Privathaus', href: '/privathaus/' },
  { name: 'Unternehmen', href: '/unternehmen/' },
  { name: 'KNX Visualisierung', href: '/knx-visualisierung/' },
  { name: 'Senioren', href: '/senioren/' },
  { name: 'Elektrobetriebe', href: '/elektrobetriebe/' },
] as const;
