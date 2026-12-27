# HausVisu

Website für Gebäudesteuerung und Visualisierung im Raum Stuttgart. Gebaut mit Astro, TypeScript, GSAP und Three.js, gehostet mit Docker in Coolify.

## Entwickeln

```sh
npm install
npm run dev      # http://localhost:4321
npm run check    # Typen prüfen
npm run build && npm start
```

## Wo steht was?

| Was | Wo |
| --- | --- |
| Telefon, Adresse, Navigation | `src/data/site.ts` |
| Preise des Rechners | `src/lib/preise.ts`, meist reicht `stunde` |
| Texte | `src/pages/` und `src/components/` |
| Farben und Schriften | `src/styles/global.css` |
| 3D-Haus und Drehregler | `src/3d/` |
| Versand der Anfragen | `src/pages/api/anfrage.ts` |

## Einstellungen in Coolify

Alle Variablen stehen in `.env.example`. Zugangsdaten gehören nur in Coolify, nie ins Repo.

- `SITE_URL` und `INDEXIERBAR` wirken beim Bauen. Nach einer Änderung neu bereitstellen.
- Solange `INDEXIERBAR` nicht `true` ist, trägt jede Seite `noindex`.
- Ohne `SMTP_*` und `ANFRAGE_AN` bietet das Formular an, die ausgefüllte Anfrage als E-Mail zu öffnen.
