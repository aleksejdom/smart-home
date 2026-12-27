import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';

const site = process.env.SITE_URL || 'http://localhost:4321';

// Alle Seiten werden beim Bauen erzeugt. Nur das Anfrageformular läuft auf dem Server.
export default defineConfig({
  site,
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  trailingSlash: 'always',
  build: { inlineStylesheets: 'auto' },
  integrations: [sitemap({ filter: page => !/\/(danke|impressum|datenschutz)\/$/.test(page) })],
});
