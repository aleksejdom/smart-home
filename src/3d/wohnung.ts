// Wohnung von oben mit Terrasse. Ein Raum lässt sich antippen, dann fährt die Kamera hinein.
import type { Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, SpriteMaterial } from 'three';
import { baukasten } from './baukasten';
import { buehne, textur, ziehen } from './buehne';
import { gsap, D } from '../scripts/util';
// Foto-Texturen mit Normal Maps von Poly Haven (CC0), auf 512 px verkleinert
import holzD from '../assets/texturen/holz-d.webp?url';
import holzN from '../assets/texturen/holz-n.webp?url';
import marmorD from '../assets/texturen/marmor-d.webp?url';
import marmorN from '../assets/texturen/marmor-n.webp?url';
import moebelD from '../assets/texturen/moebel-d.webp?url';
import moebelN from '../assets/texturen/moebel-n.webp?url';
import putzN from '../assets/texturen/putz-n.webp?url';
import rasenD from '../assets/texturen/rasen-d.webp?url';
import rasenN from '../assets/texturen/rasen-n.webp?url';
import stoffN from '../assets/texturen/stoff-n.webp?url';

export interface Werte { heizung: number; licht: number; jalousie: number }
/** x, z, Breite, Tiefe: Wohnen, Küche, Schlafen, Bad, Terrasse */
const RAEUME = [[2.2, 3, 6.4, 3.2], [5.4, 0, 3.2, 3], [0, 0, 3.4, 3], [3.4, 0, 2, 3], [8.75, 0, 3.6, 6.2]] as const;
const LAMPEN = [[[3.1, 3.3], [5.2, 3.3], [7.9, 5.6]], [[6.2, 0.3], [7.8, 0.3], [7.1, 1.9]], [[0.3, 0.42], [0.3, 2.55], [3, 0.4]], [[3.8, 0.3], [5, 0.3]], [[8.95, 0.5], [8.95, 3.5], [12.1, 3.9], [12.1, 6], [10.2, 6.05]]] as const;

export function wohnung(el: HTMLElement, waehlen: (raum: number) => void) {
  const stand: Werte[] = RAEUME.map(() => ({ heizung: 0.5, licht: 0, jalousie: 0 }));
  let gewaehlt = -1, waerme = false, tag = false, anwenden: ((dauer?: number) => void) | undefined, fahren: ((dauer?: number) => void) | undefined;

  buehne(el, (c, T) => {
    const H = 1.05, { stoff, lack, M, schein, legen, kiste, rund, kugel, ring, oval, boden, tisch, stuhl, pflanze, fertig } = baukasten(T);
    const g = new T.Group(); c.scene.add(g);

    // Gemalte Oberflächen: Teppiche, Wasser, dunklere Raumkanten
    let saat = 7; const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
    const teppichBild = (grund: string, rand: string, linie: string) => textur(T, 384, 256, x => {
      x.fillStyle = rand; x.fillRect(0, 0, 384, 256); x.fillStyle = grund; x.fillRect(14, 14, 356, 228);
      x.strokeStyle = linie; x.lineWidth = 3; x.strokeRect(28, 28, 328, 200); x.lineWidth = 1.5; x.strokeRect(38, 38, 308, 180);
      x.globalAlpha = 0.07; x.fillStyle = '#2c1830'; for (let i = 0; i < 128; i++) x.fillRect(0, i * 4, 384, 1.5); x.globalAlpha = 1;
      for (let i = 0; i < 40; i++) { x.fillStyle = rand; x.fillRect(4 + i * 9.5, 0, 3, 10); x.fillRect(4 + i * 9.5, 246, 3, 10); }
    });
    const wasserBild = textur(T, 256, 256, x => {
      x.fillStyle = '#c9eef2'; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 2.5; x.lineCap = 'round';
      for (let i = 0; i < 70; i++) { const a = zufall() * 256, b = zufall() * 256, l = 14 + zufall() * 26; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + l / 2, b + (zufall() - 0.5) * 16, a + l, b + (zufall() - 0.5) * 8); x.stroke(); }
      const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(0,60,90,0)'); g.addColorStop(1, 'rgba(0,60,90,.35)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    });
    const kantenBild = textur(T, 256, 256, x => {
      for (const [a, b, c, d] of [[0, 0, 0, 46], [0, 256, 0, 210], [0, 0, 46, 0], [256, 0, 210, 0]]) { const g = x.createLinearGradient(a, b, c, d); g.addColorStop(0, 'rgba(44,16,36,.5)'); g.addColorStop(1, 'rgba(44,16,36,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }
    });
    /** Flach aufliegendes Bild: Teppich oder Schatten in den Raumkanten */
    const belag = (x: number, z: number, w: number, d: number, m: MeshStandardMaterial | MeshBasicMaterial, y = 0.034) => { const n = new T.Mesh(new T.PlaneGeometry(w, d), m); n.rotation.x = -Math.PI / 2; n.position.set(x + w / 2, y, z + d / 2); n.receiveShadow = true; g.add(n); return n; };
    const stoffbild = (map: ReturnType<typeof textur>) => new T.MeshStandardMaterial({ map, roughness: 1 });

    // Foto-Texturen laden nach, das Modell steht schon vorher
    const lader = new T.TextureLoader(), foto = (url: string, x: number, y: number, farbe = false) => {
      const t = lader.load(url, () => { c.dirty = true; }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = 8; if (farbe) t.colorSpace = T.SRGBColorSpace; return t;
    };
    const belegt = (color: string, roughness: number, d: string, n: string, x: number, y: number, tiefe = 1) => new T.MeshStandardMaterial({ color, roughness, map: foto(d, x, y, true), normalMap: foto(n, x, y), normalScale: new T.Vector2(tiefe, tiefe) });
    // Stoff, Holz und Putz bekommen Struktur
    for (const m of [M.rot, M.rotdunkel, M.gelb, M.petrol, M.teppich, M.teppich2]) { m.normalMap = foto(stoffN, 3, 3); m.normalScale = new T.Vector2(0.9, 0.9); }
    for (const [m, farbe] of [[M.holz, '#f3cfa8'], [M.nuss, '#b98462']] as const) { m.map = foto(moebelD, 1, 1, true); m.normalMap = foto(moebelN, 1, 1); m.color.set(farbe); }

    const N = { wand: new T.MeshStandardMaterial({ color: '#fbeee8', roughness: 0.9, normalMap: foto(putzN, 2, 1), normalScale: new T.Vector2(0.7, 0.7) }), stein: stoff('#d9c6c4', 0.9), hof: stoff('#8d7a8c', 0.95), rasen: belegt('#b4dc8c', 1, rasenD, rasenN, 7, 5, 1.2), kappe: stoff('#6a4a6e', 0.7), stahl: stoff('#b9bcc6', 0.3, 0.9), hecke: stoff('#4b7a4d', 0.9), deck: belegt('#e2bd97', 0.7, holzD, holzN, 2, 4, 1.4), fliese: belegt('#dfeff0', 0.26, marmorD, marmorN, 2, 3), kueche: belegt('#fff4ec', 0.3, marmorD, marmorN, 2, 2), auto: lack('#f7f1ef', 0.3), wasser: lack('#27b3c4', 0.05, { emissive: '#18b7c9', emissiveIntensity: 0.15, map: wasserBild }), scheibe: new T.MeshPhysicalMaterial({ color: '#cfe6f2', roughness: 0.05, transparent: true, opacity: 0.22 }) };
    // Grundstück: Platte, Rasen, Einfahrt, Hecken, Bäume
    kiste(g, -0.9, -0.42, -0.9, 14.1, 0.3, 10.5, M.kante, 0.09); kiste(g, -0.7, -0.14, -0.7, 13.7, 0.1, 10.1, N.rasen, 0.04);
    kiste(g, 0, -0.1, 6.2, 2.9, 0.09, 3.1, N.hof, 0.02); for (let i = 0; i < 4; i++) kiste(g, 3.35, -0.08, 6.5 + i * 0.68, 0.95, 0.07, 0.52, N.stein, 0.03);
    for (let i = 0; i < 26; i++) kugel(g, -0.42 + i * 0.52, 0.12, -0.42, 0.29, i % 3 ? N.hecke : M.blatt, 1.05);
    for (let i = 1; i < 19; i++) { kugel(g, 12.72, 0.12, -0.42 + i * 0.52, 0.29, i % 3 ? N.hecke : M.blatt, 1.05); if (i < 12) kugel(g, -0.42, 0.1, -0.42 + i * 0.52, 0.24, i % 3 ? M.blatt : N.hecke, 1.05); }
    // Baum: Stamm mit Ästen, Krone aus vielen kleinen, unregelmäßigen Blattbüscheln in drei Grüntönen
    const laub = [stoff('#4f8a4a', 1), stoff('#6fa85c', 1), stoff('#3d7242', 1)]; for (const m of [...laub, M.blatt, M.blatt2, N.hecke]) { m.normalMap = foto(rasenN, 2, 2); m.normalScale = new T.Vector2(1.6, 1.6); }
    const rinde = new T.MeshStandardMaterial({ color: '#8a6a52', roughness: 1, map: foto(moebelD, 1, 3, true), normalMap: foto(rasenN, 1, 3), normalScale: new T.Vector2(1.2, 1.2) });
    const baum = (x: number, z: number, r: number) => {
      const hoch = 0.55 + r * 0.9; { const st = new T.CylinderGeometry(0.035 + r * 0.05, 0.07 + r * 0.09, hoch, 12); legen(g, rinde, st, x, -0.1 + hoch / 2, z); }
      for (let k = 0; k < 4; k++) { const w = k * 1.7 + r * 5, ast = new T.CylinderGeometry(0.012, 0.03 + r * 0.02, r * 0.9, 7); ast.translate(0, r * 0.45, 0); ast.rotateZ(0.75); ast.rotateY(w); legen(g, rinde, ast, x, hoch * 0.72 - 0.1, z); }
      for (let k = 0; k < 64; k++) {
        // Punkte in einer runden Krone, außen dichter, unten etwas flacher
        const w = zufall() * Math.PI * 2, h = zufall() * 2 - 1, kreis = Math.sqrt(1 - h * h), weit = 0.45 + 0.55 * Math.cbrt(zufall());
        const gr = r * (0.2 + zufall() * 0.16), b = new T.SphereGeometry(gr, 9, 7), ort = b.attributes.position;
        for (let v = 0; v < ort.count; v++) { const f = 1 + (Math.sin(ort.getX(v) * 37 + k) + Math.cos(ort.getZ(v) * 41 + k * 2) + Math.sin(ort.getY(v) * 29)) * 0.09; ort.setXYZ(v, ort.getX(v) * f, ort.getY(v) * f * 0.85, ort.getZ(v) * f); }
        b.computeVertexNormals();
        legen(g, laub[k % 3], b, x + Math.cos(w) * kreis * weit * r * 0.95, hoch + r * 0.55 + h * weit * r * (h < 0 ? 0.55 : 0.8), z + Math.sin(w) * kreis * weit * r * 0.95);
      }
    };
    baum(5.6, 8.1, 0.52); baum(11.4, 8.2, 0.62); baum(8.6, 8.7, 0.4);
    for (let i = 0; i < 9; i++) kugel(g, 4.9 + i * 0.42, 0.02, 6.62, 0.15 + (i % 3) * 0.02, [M.rot, M.blatt2, M.gelb][i % 3]);
    // Auto an der Wallbox
    boden(g, 0.8, 6.75, 1.15, 2.3); kiste(g, 0.8, 0.1, 6.75, 1.12, 0.3, 2.25, N.auto, 0.14); kiste(g, 0.89, 0.34, 7.15, 0.94, 0.28, 1.3, M.schwarz, 0.13); kiste(g, 0.95, 0.585, 7.35, 0.82, 0.05, 0.85, N.auto, 0.02);
    for (const x of [0.78, 1.8]) for (const z of [7.17, 8.52]) { const r = new T.CylinderGeometry(0.2, 0.2, 0.14, 24); r.rotateZ(Math.PI / 2); legen(g, M.schwarz, r, x + 0.07, 0.12, z); }
    for (const x of [0.88, 1.6]) kiste(g, x, 0.26, 8.97, 0.24, 0.06, 0.05, M.rot, 0.02);
    kiste(g, 0.35, 0.4, 6.24, 0.22, 0.34, 0.09, M.schwarz, 0.03); kiste(g, 0.4, 0.6, 6.33, 0.12, 0.035, 0.01, M.gelb, 0.004);

    // Böden
    const flaechen: Mesh[] = [], platte = (i: number, m: MeshStandardMaterial) => {
      const [x, z, w, d] = RAEUME[i], p = new T.Mesh(new T.BoxGeometry(w, 0.05, d), m); p.position.set(x + w / 2, -0.02, z + d / 2); p.receiveShadow = true; g.add(p); flaechen[i] = p;
    };
    const holz = belegt('#ffe2c8', 0.5, holzD, holzN, 3, 2, 1.1);
    platte(0, holz); platte(1, N.kueche); platte(2, holz); platte(3, N.fliese); platte(4, N.deck); kiste(g, 0, -0.045, 3, 2.2, 0.05, 3.2, N.stein, 0.005);
    kiste(g, -0.2, -0.12, -0.2, 9, 0.08, 6.6, M.kante, 0.03);

    // Wände, Fenster, Jalousien
    const wand = (x: number, z: number, w: number, d: number, h = H, y = 0) => { kiste(g, x, y, z, w, h, d, N.wand, 0.02); if (h === H) kiste(g, x - 0.004, H - 0.012, z - 0.004, w + 0.008, 0.03, d + 0.008, N.kappe, 0.004); };
    const jalousien: { teile: Mesh[]; hoch: number }[][] = RAEUME.map(() => []);
    const fenster = (raum: number, x: number, z: number, w: number, unten: number) => {
      const h = H - unten; if (unten) wand(x, z, w, 0.16, unten);
      kiste(g, x, unten, z + 0.06, w, h - 0.05, 0.03, N.scheibe, 0.005); kiste(g, x, H - 0.07, z, w, 0.07, 0.16, M.weiss, 0.015); kiste(g, x + w / 2 - 0.02, unten, z + 0.04, 0.04, h - 0.05, 0.07, M.weiss, 0.01);
      const n = Math.round(h / 0.085), teile = Array.from({ length: n }, () => { const l = new T.Mesh(new T.BoxGeometry(w - 0.04, 0.07, 0.018), M.lamelle); l.position.set(x + w / 2, 0, z + (z > 3 ? 0.12 : 0.13)); l.rotation.x = -0.3; l.castShadow = true; g.add(l); return l; });
      jalousien[raum].push({ teile, hoch: h - 0.08 });
    };
    // hinten
    wand(-0.16, -0.16, 0.96, 0.16); fenster(2, 0.8, -0.16, 1.8, 0.4); wand(2.6, -0.16, 1.3, 0.16); fenster(3, 3.9, -0.16, 1, 0.55); wand(4.9, -0.16, 1.1, 0.16); fenster(1, 6, -0.16, 2, 0.62); wand(8, -0.16, 0.76, 0.16);
    // links, rechts, vorn
    wand(-0.16, 0, 0.16, 6.36); wand(8.6, 0, 0.16, 3.4); kiste(g, 8.65, 0, 3.4, 0.03, H - 0.06, 2.6, N.scheibe, 0.005); kiste(g, 8.6, H - 0.07, 3.4, 0.16, 0.07, 2.6, M.weiss, 0.015); wand(8.6, 6, 0.16, 0.36);
    wand(0, 6.2, 1.1, 0.16); kiste(g, 1.12, 0, 6.24, 0.72, 0.98, 0.07, M.petrol, 0.02); kugel(g, 1.72, 0.48, 6.34, 0.03, M.metall); wand(1.86, 6.2, 0.84, 0.16); fenster(0, 2.7, 6.2, 2.7, 0); wand(5.4, 6.2, 0.4, 0.16); fenster(0, 5.8, 6.2, 2.5, 0); wand(8.3, 6.2, 0.3, 0.16);
    // innen, mit Durchgängen
    wand(3.35, 0, 0.1, 3); wand(5.35, 0, 0.1, 3); wand(0, 2.95, 1.3, 0.1); wand(2.1, 2.95, 1.7, 0.1); wand(4.6, 2.95, 1.1, 0.1); wand(2.15, 3, 0.1, 1.1); wand(2.15, 5, 0.1, 1.2);

    // Wohnen
    belag(3.05, 3.7, 2.9, 1.95, stoffbild(teppichBild('#f6e3d8', '#e9c9b8', '#c9705a'))); belag(6.2, 3.75, 2.1, 1.75, stoffbild(teppichBild('#2f7a79', '#1d5f62', '#8fd0c6'))); boden(g, 3.3, 5.05, 2.3, 0.9);
    kiste(g, 3.3, 0.06, 5.05, 2.3, 0.18, 0.9, M.rotdunkel, 0.06); kiste(g, 3.3, 0.08, 5.7, 2.3, 0.52, 0.25, M.rot, 0.1); for (const x of [3.3, 5.42]) kiste(g, x, 0.08, 5.05, 0.18, 0.36, 0.9, M.rot, 0.08);
    for (const x of [3.49, 4.46]) { kiste(g, x, 0.21, 5.05, 0.95, 0.15, 0.7, M.rot, 0.07); kiste(g, x + 0.04, 0.32, 5.55, 0.87, 0.26, 0.19, M.rot, 0.08); } kiste(g, 3.55, 0.34, 5.4, 0.32, 0.26, 0.13, M.gelb, 0.06); kiste(g, 5.02, 0.34, 5.4, 0.32, 0.26, 0.13, M.petrol, 0.06);
    boden(g, 4.05, 4.2, 0.8, 0.55); rund(g, 4.45, 0.2, 4.45, 0.4, 0.4, 0.045, M.holz); rund(g, 4.45, 0.02, 4.45, 0.05, 0.2, 0.18, M.nuss); kiste(g, 4.3, 0.245, 4.32, 0.24, 0.025, 0.16, M.petrol, 0.01);
    kiste(g, 3.5, 0.05, 3.08, 1.9, 0.24, 0.34, M.nuss, 0.03); kiste(g, 3.8, 0.36, 3.12, 1.3, 0.62, 0.04, M.schwarz, 0.015); { const p = new T.PlaneGeometry(1.24, 0.56); legen(g, M.tafel, p, 4.45, 0.67, 3.165); }
    tisch(g, 6.5, 4.15, 1.5, 0.85, 0.42, M.holz); for (const x of [6.65, 7.4]) { stuhl(g, x, 3.72, M.petrol, -1); stuhl(g, x, 5.08, M.petrol, 1); } rund(g, 7.25, 0.48, 4.57, 0.15, 0.09, 0.06, M.weiss); kugel(g, 7.21, 0.56, 4.55, 0.055, M.rot); kugel(g, 7.31, 0.56, 4.6, 0.055, M.gelb);
    // Stehlampe, Bücher auf dem Sideboard, Hängelampe über dem Esstisch
    rund(g, 5.85, 0, 5.8, 0.1, 0.12, 0.03, M.schwarz); rund(g, 5.85, 0.03, 5.8, 0.012, 0.012, 0.72, M.schwarz); rund(g, 5.85, 0.72, 5.8, 0.1, 0.16, 0.18, M.gelb);
    [M.rot, M.petrol, M.gelb, M.weiss, M.pflaume, M.rot, M.petrol].forEach((m, i) => kiste(g, 0.06, 0.8, 3.38 + i * 0.075, 0.2, 0.2 + (i % 3) * 0.03, 0.06, m, 0.008)); rund(g, 0.2, 0.8, 4.3, 0.07, 0.05, 0.14, M.petrol); kugel(g, 0.2, 1, 4.3, 0.09, M.blatt2);
    rund(g, 7.25, 0.9, 4.57, 0.04, 0.13, 0.08, M.gelb); kiste(g, 4.75, 0.245, 4.5, 0.16, 0.05, 0.12, M.gelb, 0.01);
    pflanze(g, 2.6, 5.75, 1.1); pflanze(g, 8.25, 3.4, 1.2); pflanze(g, 0.35, 5.8, 1); kiste(g, 0.03, 0.05, 3.3, 0.34, 0.75, 1.3, M.holz, 0.03);
    // Küche
    kiste(g, 5.5, 0.04, 0.03, 3.05, 0.48, 0.55, M.petrol, 0.02); kiste(g, 5.48, 0.52, 0.02, 3.09, 0.045, 0.6, M.schale, 0.012); kiste(g, 7.55, 0.566, 0.1, 0.6, 0.012, 0.42, M.schwarz, 0.004); ring(g, 6.4, 0.5, 0.12, 0.6, 0.36, 0.075, 0.025, N.stahl, 0.06); kiste(g, 6.43, 0.5, 0.15, 0.54, 0.02, 0.3, N.stahl, 0.004); rund(g, 6.7, 0.56, 0.1, 0.014, 0.018, 0.2, M.metall); rund(g, 7.72, 0.578, 0.3, 0.09, 0.09, 0.1, M.metall);
    kiste(g, 5.5, 0.02, 0.03, 0.55, 1, 0.58, M.hell, 0.04); kiste(g, 5.98, 0.4, 0.61, 0.025, 0.4, 0.025, M.metall, 0.01);
    boden(g, 6.1, 1.5, 1.9, 0.75); kiste(g, 6.15, 0.02, 1.52, 1.8, 0.5, 0.68, M.holz, 0.03); kiste(g, 6.08, 0.52, 1.45, 1.94, 0.05, 0.82, M.schale, 0.015); rund(g, 6.6, 0.57, 1.85, 0.05, 0.04, 0.09, M.rot);
    for (const x of [6.3, 6.95, 7.6]) kiste(g, x, 0.4, 0.585, 0.3, 0.018, 0.018, N.stahl, 0.006); kiste(g, 7.5, 0.9, 0.04, 0.7, 0.07, 0.42, N.stahl, 0.02); for (const x of [6.55, 7.5]) rund(g, x, 0.88, 1.86, 0.04, 0.15, 0.1, M.gelb); kiste(g, 7.2, 0.572, 1.62, 0.36, 0.02, 0.24, M.nuss, 0.008); kugel(g, 7.3, 0.62, 1.74, 0.04, M.gelb); kugel(g, 7.38, 0.62, 1.7, 0.04, M.rot);
    for (const x of [6.45, 7.05, 7.65]) { rund(g, x, 0.36, 2.5, 0.15, 0.13, 0.06, M.rot); rund(g, x, 0, 2.5, 0.02, 0.1, 0.36, M.metall); }
    // Schlafen
    boden(g, 0.8, 0.15, 1.8, 2.2); kiste(g, 0.78, 0.04, 0.03, 1.84, 0.6, 0.1, M.nuss, 0.04); kiste(g, 0.84, 0.05, 0.12, 1.72, 0.17, 2.1, M.nuss, 0.04); kiste(g, 0.86, 0.19, 0.14, 1.68, 0.17, 2.05, M.weiss, 0.07);
    for (const x of [0.94, 1.74]) kiste(g, x, 0.33, 0.2, 0.7, 0.15, 0.42, M.weiss, 0.074); kiste(g, 1.14, 0.38, 0.5, 0.34, 0.13, 0.26, M.gelb, 0.064); kiste(g, 1.92, 0.38, 0.5, 0.34, 0.13, 0.26, M.petrol, 0.064); for (const [x, z] of [[0.88, 0.16], [2.5, 0.16], [0.88, 2.14], [2.5, 2.14]]) rund(g, x, 0, z, 0.03, 0.022, 0.07, M.nuss); kiste(g, 0.82, 0.21, 0.78, 1.76, 0.19, 1.42, M.rot, 0.07); kiste(g, 0.83, 0.34, 0.7, 1.74, 0.08, 0.3, M.hell, 0.04); kiste(g, 0.81, 0.36, 1.72, 1.78, 0.06, 0.32, M.gelb, 0.03);
    kiste(g, 0.28, 0.03, 0.08, 0.38, 0.32, 0.36, M.holz); kiste(g, 2.76, 0.03, 0.08, 0.38, 0.32, 0.36, M.holz); kiste(g, 0.03, 0.03, 1.2, 0.4, 0.98, 1.6, M.hell, 0.03); belag(0.7, 2.05, 2.1, 0.8, stoffbild(teppichBild('#2f7a79', '#1d5f62', '#8fd0c6'))); for (const x of [0.47, 2.95]) { rund(g, x, 0.35, 0.26, 0.03, 0.05, 0.05, M.nuss); rund(g, x, 0.4, 0.26, 0.06, 0.09, 0.11, M.gelb); } kiste(g, 1.3, 0.4, 1.05, 0.5, 0.03, 0.34, M.hell, 0.01);
    // Bad
    // Badewanne mit Rand, Wasser und Armatur
    boden(g, 3.5, 0.1, 0.8, 1.6); ring(g, 3.5, 0.02, 0.1, 0.8, 1.6, 0.44, 0.075, M.weiss, 0.24); kiste(g, 3.56, 0.02, 0.16, 0.68, 0.1, 1.48, M.weiss, 0.01); kiste(g, 3.57, 0.3, 0.17, 0.66, 0.02, 1.46, N.wasser, 0.004);
    rund(g, 3.9, 0.44, 0.14, 0.016, 0.02, 0.16, N.stahl); kiste(g, 3.885, 0.58, 0.14, 0.03, 0.025, 0.16, N.stahl, 0.01); for (const x of [3.76, 4.04]) rund(g, x, 0.455, 0.14, 0.022, 0.022, 0.03, N.stahl); kiste(g, 3.62, 0.462, 1.5, 0.56, 0.02, 0.12, M.holz, 0.008); rund(g, 3.75, 0.48, 1.56, 0.035, 0.03, 0.07, M.gelb); kiste(g, 3.95, 0.48, 1.52, 0.16, 0.035, 0.08, M.petrol, 0.012); kiste(g, 4.75, 0.2, 0.05, 0.6, 0.2, 0.42, M.holz, 0.02); kiste(g, 4.73, 0.4, 0.03, 0.62, 0.07, 0.46, M.weiss, 0.03); kiste(g, 4.8, 0.6, 0.02, 0.48, 0.4, 0.02, M.glas, 0.005);
    // WC: Schüssel, Brille, Deckel, Spülkasten mit Taste
    ring(g, 4.72, 0.02, 1.5, 0.48, 0.36, 0.3, 0.05, M.weiss, 0, true); oval(g, 4.76, 0.04, 1.53, 0.4, 0.3, 0.1, M.weiss); oval(g, 4.71, 0.32, 1.49, 0.5, 0.38, 0.025, M.hell); oval(g, 4.73, 0.345, 1.51, 0.46, 0.34, 0.02, M.weiss); kiste(g, 5.14, 0.05, 1.46, 0.2, 0.58, 0.44, M.weiss, 0.06); kiste(g, 5.19, 0.632, 1.62, 0.09, 0.012, 0.12, N.stahl, 0.005); kiste(g, 4.4, 0.01, 0.75, 0.5, 0.02, 0.7, M.gelb, 0.01); kiste(g, 3.45, 0.01, 1.95, 1, 0.04, 1, M.weiss, 0.01); kiste(g, 4.45, 0, 1.95, 0.025, 0.95, 1, N.scheibe, 0.004); rund(g, 3.95, 0.045, 2.45, 0.05, 0.05, 0.012, N.stahl); rund(g, 3.56, 0, 2.86, 0.014, 0.014, 0.98, N.stahl); rund(g, 3.62, 0.95, 2.8, 0.1, 0.1, 0.02, N.stahl);
    // Waschbecken als Schale mit Armatur
    ring(g, 4.82, 0.47, 0.1, 0.44, 0.32, 0.1, 0.028, M.weiss, 0, true); oval(g, 4.85, 0.47, 0.13, 0.38, 0.26, 0.02, M.hell); rund(g, 5.04, 0.47, 0.07, 0.013, 0.016, 0.17, N.stahl); kiste(g, 5.027, 0.62, 0.07, 0.026, 0.022, 0.12, N.stahl, 0.008); for (let i = 0; i < 3; i++) kiste(g, 5.14, 0.5 + i * 0.16, 2.2, 0.2, 0.05, 0.5, i % 2 ? M.petrol : M.gelb, 0.02);
    // Terrasse mit Pool, Liegen, Essplatz
    kiste(g, 9.45, -0.02, 0.35, 2.5, 0.06, 2.9, N.stein, 0.02); kiste(g, 9.6, 0, 0.5, 2.2, 0.05, 2.6, N.wasser, 0.01);
    for (const z of [3.75, 4.6]) { boden(g, 10.7, z, 1.4, 0.55); kiste(g, 10.7, 0.12, z, 1.05, 0.08, 0.55, M.weiss, 0.035); const l = new T.RoundedBoxGeometry(0.5, 0.08, 0.55, 2, 0.035); l.rotateZ(0.7); legen(g, M.weiss, l, 11.88, 0.29, z + 0.275); for (const x of [10.8, 11.6]) kiste(g, x, 0, z + 0.05, 0.05, 0.13, 0.45, M.nuss, 0.01); }
    for (const x of [9.9, 10.25]) { rund(g, x, 0, 3.2, 0.018, 0.018, 0.42, N.stahl); rund(g, x, 0, 3.02, 0.018, 0.018, 0.42, N.stahl); } kiste(g, 9.6, 0.01, 0.5, 2.2, 0.045, 0.3, M.weiss, 0.01);
    for (const z of [3.75, 4.6]) { kiste(g, 11.62, 0.3, z + 0.1, 0.22, 0.09, 0.35, M.gelb, 0.04); kiste(g, 10.75, 0.2, z + 0.06, 0.5, 0.02, 0.43, M.petrol, 0.008); }
    rund(g, 11.2, 0, 5.75, 0.3, 0.22, 0.16, M.schwarz); rund(g, 11.2, 0.15, 5.75, 0.26, 0.26, 0.02, M.gelb); for (const z of [3.5, 5.3]) { kiste(g, 12.05, 0, z - 2.9 > 0 ? z : z, 0.3, 0.32, 0.3, M.pflaume, 0.03); kugel(g, 12.2, 0.48, z + 0.15, 0.2, M.blatt2, 1.1); }
    tisch(g, 9.15, 4.2, 0.85, 1.1, 0.4, M.holz); stuhl(g, 9.4, 3.78, M.gelb, -1); stuhl(g, 9.4, 5.36, M.gelb, 1); pflanze(g, 9, 3.42, 1); pflanze(g, 12.1, 5.7, 1.1);
    const markise = new T.Group(); markise.position.set(8.7, 1.02, 3.55); markise.rotation.z = -0.1; g.add(markise);
    for (let i = 0; i < 9; i++) kiste(markise, 0, 0, i * 0.28, 1.9, 0.03, 0.28, i % 2 ? M.weiss : M.rot, 0.005);

    const kantenStoff = new T.MeshBasicMaterial({ map: kantenBild, transparent: true, opacity: 0.3, depthWrite: false }); RAEUME.slice(0, 4).forEach(([x, z, w, d]) => { belag(x, z, w, d, kantenStoff, 0.012).receiveShadow = false; });
    // Licht je Raum: warmer Schein auf dem Boden, Lampenpunkte, ein echtes Licht für die Möbel
    const teppich = textur(T, 128, 128, x => { x.shadowColor = '#ffb65c'; x.shadowBlur = 40; x.shadowOffsetX = 300; x.fillRect(-270, 30, 68, 68); });
    const raeume = RAEUME.map(([x, z, w, d], i) => {
      const liegend = (m: MeshBasicMaterial, y: number) => { const p = new T.Mesh(new T.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x + w / 2, y, z + d / 2); p.renderOrder = 2; g.add(p); return m; };
      const boden = liegend(new T.MeshBasicMaterial({ map: teppich, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }), 0.045);
      const heiz = liegend(new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), 0.05);
      const punkte = LAMPEN[i].map(([a, b]) => { const m = new T.SpriteMaterial({ map: schein, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 }), s = new T.Sprite(m); s.position.set(a, i === 4 ? 0.2 : 0.85, b); s.scale.setScalar(0.95); g.add(s); kugel(g, a, i === 4 ? 0.14 : 0.85, b, 0.05, M.weiss); return m; });
      const licht = new T.PointLight('#ffc27e', 0, Math.max(w, d) * 0.95, 1.2); licht.position.set(x + w / 2, 1.3, z + d / 2); g.add(licht);
      return { boden, heiz, punkte, licht, v: { ...stand[i] } } as { boden: MeshBasicMaterial; heiz: MeshBasicMaterial; punkte: SpriteMaterial[]; licht: PointLight; v: Werte };
    });
    // Rahmen um den gewählten Raum
    const rahmen: Group = new T.Group(), gelb = new T.MeshBasicMaterial({ color: '#ffd25e', toneMapped: false }), kanten = [0, 1, 2, 3].map(() => { const k = new T.Mesh(new T.BoxGeometry(1, 0.03, 1), gelb); rahmen.add(k); return k; }); g.add(rahmen);
    fertig();

    // Filmische Belichtung: weichere Lichter, tiefere Schatten, Licht schräg von der Seite
    c.renderer.toneMapping = T.ACESFilmicToneMapping; c.renderer.toneMappingExposure = 1.05;
    const himmel = new T.HemisphereLight('#d8d2ff', '#6b4560', 0.5), sonne = new T.DirectionalLight('#b9b4ff', 0.7), hell = { v: 0 };
    sonne.position.set(-5, 12, 10); sonne.target.position.set(6, 0, 4); sonne.castShadow = true; sonne.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 2048); sonne.shadow.radius = 6; sonne.shadow.blurSamples = 16; sonne.shadow.normalBias = 0.03; sonne.shadow.bias = -0.0006;
    Object.assign(sonne.shadow.camera, { left: -11, right: 11, top: 10, bottom: -10, far: 40 }); c.scene.add(himmel, sonne, sonne.target);
    const nacht = new T.Color('#8f9dff'), mittag = new T.Color('#fff0dc'), kalt = new T.Color('#1fa3b4'), warm = new T.Color('#ff5a36'), heizsicht = { v: 0 };
    const beleuchten = () => { himmel.intensity = 0.2 + hell.v * 0.75; sonne.intensity = 1.5 + hell.v * 2; sonne.color.lerpColors(nacht, mittag, hell.v); c.scene.environmentIntensity = 0.16 + hell.v * 0.4; c.dirty = true; };
    const malen = () => {
      raeume.forEach((r, i) => {
        r.boden.opacity = r.v.licht * 0.22; r.licht.intensity = r.v.licht * 12; r.punkte.forEach(p => { p.opacity = r.v.licht * 0.85; });
        r.heiz.color.lerpColors(kalt, warm, Math.max(0, Math.min(1, (r.v.heizung - 0.15) / 0.6))); r.heiz.opacity = i === 4 ? 0 : heizsicht.v * 0.5;
        jalousien[i].forEach(({ teile, hoch }) => teile.forEach((l, k) => { l.position.y = H - 0.09 - (k + 0.3) * (hoch / teile.length) * Math.max(r.v.jalousie, 0.1); }));
      });
      markise.scale.x = Math.max(0.06, raeume[4].v.jalousie); N.wasser.emissiveIntensity = 0.12 + raeume[4].v.licht * 0.6; c.dirty = true;
    };
    beleuchten(); malen();

    // Kamera: ganze Wohnung oder ein Raum
    const kamera = new T.PerspectiveCamera(27, 1, 0.1, 90); c.camera = kamera;
    const blick = { x: 6.1, z: 4.1, weit: 30, dreh: 0 };
    const ausrichten = () => {
      const f = blick.weit; kamera.position.set(blick.x + Math.sin(blick.dreh) * f * 0.55, f * 0.835, blick.z + Math.cos(blick.dreh) * f * 0.55); kamera.lookAt(blick.x, 0, blick.z); c.dirty = true;
    };
    const wohin = () => {
      const [x, z, w, d] = gewaehlt < 0 ? [-0.9, -0.9, 14.1, 10.5] : RAEUME[gewaehlt], luft = gewaehlt < 0 ? 1.04 : 1.22;
      return { x: x + w / 2, z: z + d / 2 + (gewaehlt < 0 ? 0.15 : 0), weit: (Math.max((w * luft) / kamera.aspect, (d * 0.86 + 0.6) * luft) / 2) / Math.tan((13.5 * Math.PI) / 180) + (gewaehlt < 0 ? d * 0.2 : 0.8) };
    };
    c.resize = (w, h) => { kamera.aspect = w / h; kamera.updateProjectionMatrix(); gsap.killTweensOf(blick); Object.assign(blick, wohin()); ausrichten(); };
    fahren = (dauer = 1.2) => {
      gsap.to(blick, { ...wohin(), dreh: 0, duration: D(dauer), ease: 'power3.inOut', overwrite: true, onUpdate: ausrichten });
      rahmen.visible = gewaehlt >= 0; if (gewaehlt < 0) return;
      const [x, z, w, d] = RAEUME[gewaehlt], s = 0.045;
      ([[x + w / 2, z, w, s], [x + w / 2, z + d, w, s], [x, z + d / 2, s, d], [x + w, z + d / 2, s, d]] as const).forEach(([a, b, e, f], i) => { kanten[i].position.set(a, H + 0.05, b); kanten[i].scale.set(e, 1, f); });
      if (gewaehlt === 4) kanten.forEach(k => { k.position.y = 0.03; });
    };
    anwenden = (dauer = 0.7) => {
      raeume.forEach((r, i) => gsap.to(r.v, { ...stand[i], duration: D(dauer), overwrite: true, onUpdate: malen }));
      gsap.to(heizsicht, { v: waerme ? 1 : 0, duration: D(dauer), overwrite: true, onUpdate: malen }); gsap.to(hell, { v: tag ? 1 : 0, duration: D(dauer * 1.4), overwrite: true, onUpdate: beleuchten });
    };
    rahmen.visible = false;
    c.enter = () => { anwenden!(1.4); fahren!(0); gsap.fromTo(blick, { dreh: -0.45, weit: blick.weit * 1.25 }, { ...wohin(), dreh: 0, duration: D(1.6), ease: 'power3.out', overwrite: true, onUpdate: ausrichten }); };

    const strahl = new T.Raycaster(), p = new T.Vector2();
    const raumBei = (e: PointerEvent) => { const b = el.getBoundingClientRect(); p.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2); strahl.setFromCamera(p, kamera); const t = strahl.intersectObjects(flaechen)[0]; return t ? flaechen.indexOf(t.object as Mesh) : -1; };
    ziehen(el, {
      bewegen: dx => { gsap.killTweensOf(blick); blick.dreh = Math.max(-0.75, Math.min(0.75, blick.dreh - dx * 0.006)); ausrichten(); },
      tippen: e => { const i = raumBei(e); if (i !== gewaehlt) waehlen(i); },
    });
    el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) el.style.cursor = raumBei(e) >= 0 ? 'pointer' : 'grab'; });
  });

  return {
    raum(i: number) { if (i !== gewaehlt) { gewaehlt = i; fahren?.(); } },
    zeigen(w: Werte[], heizsicht: boolean, istTag: boolean, dauer?: number) { w.forEach((x, i) => Object.assign(stand[i], x)); waerme = heizsicht; tag = istTag; anwenden?.(dauer); },
  };
}
