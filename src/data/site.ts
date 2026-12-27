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
  mail: 'hausvisu@gmail.com',
  whatsapp: 'https://wa.me/4915906372543',
} as const;

// Erst nach dem Livegang auf der finalen Domain dürfen Suchmaschinen die Seiten aufnehmen.
export const INDEXIERBAR = process.env.INDEXIERBAR === 'true';

export const NAV = [
  { name: 'Privathaus', href: '/privathaus/' },
  { name: 'Unternehmen', href: '/unternehmen/' },
  { name: 'KNX Visualisierung', href: '/knx-visualisierung/' },
] as const;
