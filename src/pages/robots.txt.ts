import type { APIRoute } from 'astro';
import { INDEXIERBAR } from '../data/site';

// Auf der Testadresse sperrt „noindex“ auf jeder Seite. Das wirkt nur, wenn Suchmaschinen die Seite lesen dürfen,
// deshalb steht hier auch dann kein Verbot. KI-Crawler sind ausdrücklich erlaubt.
export const GET: APIRoute = ({ site }) => new Response(
  INDEXIERBAR
    ? `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${new URL('/sitemap-index.xml', site)}\n`
    : `# Testadresse. Alle Seiten tragen noindex und kommen nicht in die Suche.\nUser-agent: *\nAllow: /\n`,
);
