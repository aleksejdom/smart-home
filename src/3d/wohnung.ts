// Wohnung von oben mit Terrasse. Ein Raum lässt sich antippen, dann fährt die Kamera hinein.
import type { Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, SpriteMaterial } from 'three';
import { baukasten } from './baukasten';
import { buehne, textur, ziehen } from './buehne';
import { gsap, D } from '../scripts/util';
// Foto-Texturen mit Normal Maps von Poly Haven (CC0), auf 512 px verkleinert
import marmorD from '../assets/texturen/marmor-d.webp?url';
import marmorN from '../assets/texturen/marmor-n.webp?url';
import moebelD from '../assets/texturen/moebel-d.webp?url';
import moebelN from '../assets/texturen/moebel-n.webp?url';
import putzN from '../assets/texturen/putz-n.webp?url';
import rasenD from '../assets/texturen/rasen-d.webp?url';
import rasenN from '../assets/texturen/rasen-n.webp?url';
import steinD from '../assets/texturen/stein-d.webp?url';
import steinN from '../assets/texturen/stein-n.webp?url';
import asphaltD from '../assets/texturen/asphalt-d.webp?url';
import asphaltN from '../assets/texturen/asphalt-n.webp?url';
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

    M.kante.color.set('#dcd6d2');
    const N = { wand: new T.MeshStandardMaterial({ color: '#fbeee8', roughness: 0.9, normalMap: foto(putzN, 2, 1), normalScale: new T.Vector2(0.7, 0.7) }), stein: stoff('#d6d0ca', 0.9), hof: belegt('#8a8690', 0.9, asphaltD, asphaltN, 2, 2, 1.2), rasen: belegt('#86b565', 1, rasenD, rasenN, 7, 5, 1.2), kappe: stoff('#f3ece6', 0.7), sofa: stoff('#d9d2ca', 0.95), sand: stoff('#d8c7b0', 0.9), stahl: stoff('#b9bcc6', 0.3, 0.9), hecke: stoff('#4b7a4d', 0.9), deck: belegt('#f4ede4', 0.62, steinD, steinN, 0.9, 1.55, 1.1), fliese: belegt('#dfeff0', 0.26, marmorD, marmorN, 2, 3), kueche: belegt('#fff4ec', 0.3, marmorD, marmorN, 2, 2), auto: lack('#f7f1ef', 0.3), wasser: lack('#27b3c4', 0.05, { emissive: '#18b7c9', emissiveIntensity: 0.15, map: wasserBild }), scheibe: new T.MeshPhysicalMaterial({ color: '#cfe6f2', roughness: 0.05, transparent: true, opacity: 0.22 }) };
    // Grundstück: Platte, Rasen, Einfahrt, Hecken, Bäume
    kiste(g, -0.9, -0.42, -0.9, 14.1, 0.3, 10.5, M.kante, 0.09); kiste(g, -0.7, -0.14, -0.7, 13.7, 0.1, 10.1, N.rasen, 0.04);
    kiste(g, 0, -0.1, 6.2, 2.9, 0.09, 3.1, N.hof, 0.02); for (let i = 0; i < 4; i++) kiste(g, 3.35, -0.08, 6.5 + i * 0.68, 0.95, 0.07, 0.52, N.stein, 0.03);
    // Bepflanzung am Rand: Palmen, Fächerbüsche und rote Stauden, von unten warm angestrahlt
    const blatt = (color: string) => new T.MeshStandardMaterial({ color, roughness: 0.75, side: T.DoubleSide, normalMap: foto(rasenN, 1, 1), normalScale: new T.Vector2(0.8, 0.8) });
    const laub = [blatt('#55873a'), blatt('#6f9f45'), blatt('#3f6f33')], rotlaub = [blatt('#c22f3a'), blatt('#e25a45')];
    const rinde = new T.MeshStandardMaterial({ color: '#9a8468', roughness: 1, map: foto(moebelD, 1, 4, true), normalMap: foto(rasenN, 1, 4), normalScale: new T.Vector2(1.4, 1.4) });
    /** Palmwedel: gefiedertes Blatt, das erst steigt und dann nach außen hängt */
    const wedel = (m: MeshStandardMaterial, x: number, y: number, z: number, lang: number, breit: number, steig: number, dreh: number) => {
      const f = new T.PlaneGeometry(1, 1, 14, 2), o = f.attributes.position;
      for (let v = 0; v < o.count; v++) {
        const t = o.getX(v) + 0.5, q = o.getY(v) * 2, zacke = Math.round(t * 14) % 2 ? 1 : 0.5, w = Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.06)) ** 0.6 * (q ? zacke : 1);
        o.setXYZ(v, t * lang * (1 - 0.12 * t), lang * (steig * t - 0.95 * t * t) - Math.abs(q) * breit * 0.32 * w, (q * breit * w) / 2);
      }
      f.computeVertexNormals(); f.rotateY(dreh); legen(g, m, f, x, y, z);
    };
    const garten: [number, number][] = [];
    const palme = (x: number, z: number, hoch: number, neig = 0.25, wohin = 0) => {
      const st = new T.CylinderGeometry(0.045, 0.085, hoch, 10, 10), o = st.attributes.position; st.translate(0, hoch / 2, 0);
      for (let v = 0; v < o.count; v++) { const t = o.getY(v) / hoch, dick = 1 + Math.sin(t * 34) * 0.09 + (t < 0.12 ? (0.12 - t) * 3 : 0); o.setXYZ(v, o.getX(v) * dick + neig * t * t * Math.cos(wohin), o.getY(v), o.getZ(v) * dick - neig * t * t * Math.sin(wohin)); }
      st.computeVertexNormals(); legen(g, rinde, st, x, -0.06, z);
      const ox = x + neig * Math.cos(wohin), oz = z - neig * Math.sin(wohin), oy = hoch - 0.08;
      kugel(g, ox, oy, oz, 0.085, rinde, 1.2);
      for (let k = 0; k < 15; k++) { const unten = k % 3 === 2; wedel(laub[k % 3], ox, oy, oz, hoch * (0.5 + zufall() * 0.14) * (unten ? 0.9 : 1), 0.3, unten ? 0.25 + zufall() * 0.15 : 0.6 + zufall() * 0.45, (k / 15) * Math.PI * 2 + zufall() * 0.3); }
      garten.push([x, z]);
    };
    /** Fächerbusch ohne Stamm */
    const busch = (x: number, z: number, gr = 1) => { for (let k = 0; k < 9; k++) wedel(laub[(k + 1) % 3], x, -0.04, z, (0.42 + zufall() * 0.16) * gr, 0.16 * gr, 0.9 + zufall() * 0.7, (k / 9) * Math.PI * 2 + zufall() * 0.4); };
    /** Staude mit spitzen Blättern, rot oder grün */
    const staude = (x: number, z: number, farben: MeshStandardMaterial[], gr = 1) => {
      for (let k = 0; k < 16; k++) { const lang = (0.3 + zufall() * 0.16) * gr, sp = new T.ConeGeometry(0.03 * gr, lang, 5); sp.translate(0, lang / 2, 0); sp.rotateZ(-(0.15 + (k % 4) * 0.27)); sp.rotateY((k / 16) * Math.PI * 2 + zufall() * 0.5); legen(g, farben[k % farben.length], sp, x, -0.04, z); }
    };
    // hinten, links, rechts
    [[1.6, 1.5], [5.2, 1.75], [8.6, 1.45], [11.3, 1.8]].forEach(([x, h], i) => palme(x, -0.42, h, 0.22, 1.2 + i * 0.3));
    for (let i = 0; i < 24; i++) { const x = -0.3 + i * 0.56; if (i % 6 === 2) staude(x, -0.4, rotlaub, 0.9); else if (i % 2) busch(x, -0.42, 0.85 + (i % 3) * 0.1); else staude(x, -0.42, laub, 1); }
    [[0.9, 1.55], [3.4, 1.8], [5.5, 1.4]].forEach(([z, h]) => palme(-0.42, z, h, 0.3, Math.PI));
    for (let i = 0; i < 11; i++) { const z = 0.2 + i * 0.55; if (i % 2) busch(-0.42, z, 0.8); else staude(-0.44, z, i % 4 ? laub : rotlaub, 0.9); }
    [[0.6, 1.7], [2.9, 1.45], [5.1, 1.85], [6.9, 1.5]].forEach(([z, h]) => palme(12.72, z, h, 0.3, 0));
    for (let i = 0; i < 17; i++) { const z = -0.1 + i * 0.52; if (i % 3 === 1) staude(12.7, z, rotlaub, 1.05); else if (i % 3) busch(12.72, z, 0.9); else staude(12.74, z, laub, 1); }
    // vorn im Rasen
    palme(5.5, 8.3, 1.7, 0.3, -1.2); palme(8.7, 8.8, 1.45, 0.25, -1.8); palme(11.5, 8.4, 1.9, 0.35, -0.6); palme(12.3, 7.7, 1.4, 0.25, 0.2);
    for (const [x, z] of [[10.6, 8.9], [12.2, 8.9], [7.6, 9], [6.3, 8.9]]) staude(x, z, rotlaub, 1.15); for (const [x, z] of [[9.7, 8.6], [11.9, 9.1], [4.8, 8.9], [7, 8.4]]) busch(x, z, 1);
    for (let i = 0; i < 9; i++) (i % 3 === 1 ? busch(4.9 + i * 0.42, 6.62, 0.6) : staude(4.9 + i * 0.42, 6.62, i % 3 ? laub : rotlaub, 0.7));
    // Zwei Autos in der Einfahrt: Karosserie aus dem Seitenprofil gezogen, Scheiben, Räder, Lichter
    const scheibe = stoff('#0b0f15', 0.38), reifen = stoff('#16141a', 0.85), felge = stoff('#c9ccd4', 0.3, 1), vorn = new T.MeshBasicMaterial({ color: '#fff6dc' }), hinten = new T.MeshBasicMaterial({ color: '#ff3b30' });
    const profil = (punkte: number[][], breit: number, x: number, z: number, m: MeshStandardMaterial, kante = 0.05) => {
      const f = new T.Shape(); punkte.forEach(([a, b, c, d], i) => (i ? (c === undefined ? f.lineTo(a, b) : f.quadraticCurveTo(a, b, c, d)) : f.moveTo(a, b)));
      const k = new T.ExtrudeGeometry(f, { depth: breit - kante * 2, bevelEnabled: true, bevelThickness: kante, bevelSize: kante * 0.8, bevelSegments: 5, curveSegments: 14 });
      k.rotateY(-Math.PI / 2); legen(g, m, k, x + breit - kante, 0, z);
    };
    const auto = (x: number, z: number, farbe: MeshStandardMaterial, hoch = 0) => {
      const B = 1.06, d = 0.72 + hoch; boden(g, x, z, B, 2.3);
      profil([[0.03, 0.17], [0.01, 0.3], [0, 0.4, 0.1, 0.45], [0.66, 0.52], [0.7, 0.53, 0.74, 0.55], [1.04, d - 0.02], [1.1, d + 0.02, 1.2, d + 0.02], [1.78, d + 0.01], [1.9, d, 1.96, d - 0.06], [2.14, 0.54], [2.24, 0.52, 2.26, 0.44], [2.27, 0.17]], B, x, z, farbe);
      // Seitenfenster etwas breiter als die Karosserie, Front- und Heckscheibe etwas schmaler und länger
      profil([[0.86, 0.56], [1.1, d - 0.04], [1.8, d - 0.05], [2.02, 0.56]], B + 0.012, x - 0.006, z, scheibe, 0.02);
      profil([[0.7, 0.56], [1.03, d + 0.02], [1.1, d - 0.02], [1.85, d - 0.02], [1.95, d + 0.016], [2.18, 0.56]], B - 0.16, x + 0.08, z, scheibe, 0.02);
      for (const a of [x - 0.01, x + B - 0.15]) for (const b of [z + 0.42, z + 1.82]) { const r = new T.CylinderGeometry(0.2, 0.2, 0.16, 28); r.rotateZ(Math.PI / 2); legen(g, reifen, r, a + 0.08, 0.14, b); const n = new T.CylinderGeometry(0.11, 0.11, 0.17, 20); n.rotateZ(Math.PI / 2); legen(g, felge, n, a + 0.08, 0.14, b); }
      for (const a of [x + 0.09, x + B - 0.33]) { kiste(g, a, 0.36, z - 0.012, 0.24, 0.06, 0.03, vorn, 0.01); kiste(g, a, 0.4, z + 2.262, 0.24, 0.05, 0.03, hinten, 0.01); }
      kiste(g, x + 0.3, 0.22, z - 0.01, B - 0.6, 0.1, 0.03, M.schwarz, 0.01);
    };
    auto(0.22, 6.72, N.auto, 0.03); auto(1.62, 6.78, lack('#17161c', 0.22));
    kiste(g, 0.35, 0.4, 6.24, 0.22, 0.34, 0.09, M.schwarz, 0.03); kiste(g, 0.4, 0.6, 6.33, 0.12, 0.035, 0.01, M.gelb, 0.004);

    // Böden
    const flaechen: Mesh[] = [], platte = (i: number, m: MeshStandardMaterial) => {
      const [x, z, w, d] = RAEUME[i], p = new T.Mesh(new T.BoxGeometry(w, 0.05, d), m); p.position.set(x + w / 2, -0.02, z + d / 2); p.receiveShadow = true; g.add(p); flaechen[i] = p;
    };
    const holz = belegt('#fbf4ea', 0.4, steinD, steinN, 1.6, 0.8, 0.9); for (const m of [N.sofa, N.sand]) { m.normalMap = foto(stoffN, 3, 3); m.normalScale = new T.Vector2(0.9, 0.9); }
    platte(0, holz); platte(1, N.kueche); platte(2, holz); platte(3, N.fliese); platte(4, N.deck); kiste(g, 0, -0.045, 3, 2.2, 0.05, 3.2, N.stein, 0.005);
    kiste(g, -0.2, -0.12, -0.2, 9, 0.095, 6.6, M.kante, 0.03);

    // Wände, Fenster, Jalousien
    const wand = (x: number, z: number, w: number, d: number, h = H, y = 0) => { kiste(g, x, y, z, w, h, d, N.wand, 0.02); if (h === H) kiste(g, x - 0.004, H - 0.012, z - 0.004, w + 0.008, 0.03, d + 0.008, N.kappe, 0.004); };
    // Jalousie als eine Fläche mit gemalten Lamellen: einzelne dünne Lamellen flimmern, sobald sie schmaler als ein Bildpunkt werden
    const lamellenBild = textur(T, 16, 64, x => { const v = x.createLinearGradient(0, 0, 0, 64); v.addColorStop(0, '#ffffff'); v.addColorStop(0.72, '#f1e4dc'); v.addColorStop(0.86, '#b9a9a6'); v.addColorStop(1, '#8d7c80'); x.fillStyle = v; x.fillRect(0, 0, 16, 64); });
    const jalousien: { teil: Mesh; bild: typeof lamellenBild; hoch: number }[][] = RAEUME.map(() => []);
    const fenster = (raum: number, x: number, z: number, w: number, unten: number) => {
      const h = H - unten; if (unten) wand(x, z, w, 0.16, unten); else kiste(g, x, -0.03, z, w, 0.034, 0.16, N.stein, 0.004);
      kiste(g, x + 0.01, unten + 0.012, z + 0.055, w - 0.02, h - 0.09, 0.03, N.scheibe, 0.005); kiste(g, x, H - 0.07, z, w, 0.07, 0.16, M.weiss, 0.015); kiste(g, x + w / 2 - 0.02, unten, z + 0.04, 0.04, h - 0.05, 0.07, M.weiss, 0.01);
      const bild = lamellenBild.clone(); bild.wrapT = T.RepeatWrapping; bild.needsUpdate = true;
      const form = new T.BoxGeometry(w - 0.04, 1, 0.035); form.translate(0, -0.5, 0);
      const teil = new T.Mesh(form, new T.MeshStandardMaterial({ map: bild, roughness: 0.7 })); teil.position.set(x + w / 2, H - 0.075, z + (z > 3 ? 0.12 : 0.13)); g.add(teil);
      jalousien[raum].push({ teil, bild, hoch: h - 0.08 });
    };
    // hinten
    wand(-0.16, -0.16, 0.96, 0.16); fenster(2, 0.8, -0.16, 1.8, 0.4); wand(2.6, -0.16, 1.3, 0.16); fenster(3, 3.9, -0.16, 1, 0.55); wand(4.9, -0.16, 1.1, 0.16); fenster(1, 6, -0.16, 2, 0.62); wand(8, -0.16, 0.76, 0.16);
    // links, rechts, vorn
    wand(-0.16, 0, 0.16, 6.36); wand(8.6, 0, 0.16, 3.4); kiste(g, 8.65, 0.01, 3.4, 0.03, H - 0.07, 2.6, N.scheibe, 0.005); kiste(g, 8.6, -0.03, 3.4, 0.16, 0.034, 2.6, N.stein, 0.004); kiste(g, 8.6, H - 0.07, 3.4, 0.16, 0.07, 2.6, M.weiss, 0.015); wand(8.6, 6, 0.16, 0.36);
    wand(0, 6.2, 1.1, 0.16); kiste(g, 1.12, 0, 6.24, 0.72, 0.98, 0.07, M.petrol, 0.02); kugel(g, 1.72, 0.48, 6.34, 0.03, M.metall); wand(1.86, 6.2, 0.84, 0.16); fenster(0, 2.7, 6.2, 2.7, 0); wand(5.4, 6.2, 0.4, 0.16); fenster(0, 5.8, 6.2, 2.5, 0); wand(8.3, 6.2, 0.3, 0.16);
    // innen, mit Durchgängen
    wand(3.35, 0, 0.1, 3); wand(5.35, 0, 0.1, 3); wand(0, 2.95, 1.3, 0.1); wand(2.1, 2.95, 1.7, 0.1); wand(4.6, 2.95, 1.1, 0.1); wand(2.15, 3, 0.1, 1.1); wand(2.15, 5, 0.1, 1.2);

    // Wohnen
    belag(3.05, 3.7, 2.9, 1.95, stoffbild(teppichBild('#efe9e2', '#ddd5cc', '#b9aea2'))); belag(6.2, 3.75, 2.1, 1.75, stoffbild(teppichBild('#9a9591', '#827d7a', '#cfc9c3'))); boden(g, 3.3, 5.05, 2.3, 0.9);
    kiste(g, 3.3, 0.06, 5.05, 2.3, 0.18, 0.9, N.sofa, 0.06); kiste(g, 3.3, 0.08, 5.7, 2.3, 0.52, 0.25, N.sofa, 0.1); for (const x of [3.3, 5.42]) kiste(g, x, 0.08, 5.05, 0.18, 0.36, 0.9, N.sofa, 0.08);
    for (const x of [3.49, 4.46]) { kiste(g, x, 0.21, 5.05, 0.95, 0.15, 0.7, N.sofa, 0.07); kiste(g, x + 0.04, 0.32, 5.55, 0.87, 0.26, 0.19, N.sofa, 0.08); } kiste(g, 3.55, 0.34, 5.4, 0.32, 0.26, 0.13, M.gelb, 0.06); kiste(g, 5.02, 0.34, 5.4, 0.32, 0.26, 0.13, M.petrol, 0.06);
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
    kiste(g, 0.28, 0.03, 0.08, 0.38, 0.32, 0.36, M.holz); kiste(g, 2.76, 0.03, 0.08, 0.38, 0.32, 0.36, M.holz); kiste(g, 0.03, 0.03, 1.2, 0.4, 0.98, 1.6, M.hell, 0.03); belag(0.7, 2.05, 2.1, 0.8, stoffbild(teppichBild('#9a9591', '#827d7a', '#cfc9c3'))); for (const x of [0.47, 2.95]) { rund(g, x, 0.35, 0.26, 0.03, 0.05, 0.05, M.nuss); rund(g, x, 0.4, 0.26, 0.06, 0.09, 0.11, M.gelb); } kiste(g, 1.3, 0.4, 1.05, 0.5, 0.03, 0.34, M.hell, 0.01);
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
    for (let i = 0; i < 9; i++) kiste(markise, 0, 0, i * 0.28, 1.9, 0.03, 0.28, i % 2 ? M.weiss : N.sand, 0.005);

    // Poolstrahler unter Wasser und Gartenstrahler vor den Palmen
    const poolschein = new T.MeshBasicMaterial({ map: schein, color: '#b9f6ff', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
    { const f = [[9.75, 1], [9.75, 1.8], [9.75, 2.6], [11.65, 1], [11.65, 1.8], [11.65, 2.6]].map(([x, z]) => { const p = new T.PlaneGeometry(1.5, 1.1); p.rotateX(-Math.PI / 2); p.translate(x + (x < 10 ? 0.55 : -0.55), 0.052, z); return p; }); const n = new T.Mesh(T.mergeGeometries(f), poolschein); n.renderOrder = 3; g.add(n); }
    const poollicht = new T.PointLight('#6fe6f5', 0, 5, 1.4); poollicht.position.set(10.7, 0.7, 1.8); g.add(poollicht);
    const gartenschein = new T.MeshBasicMaterial({ map: schein, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
    { const f = garten.map(([x, z]) => { const p = new T.PlaneGeometry(1.7, 1.7); p.rotateX(-Math.PI / 2); p.translate(x, -0.03, z); return p; }); const n = new T.Mesh(T.mergeGeometries(f), gartenschein); n.renderOrder = 3; g.add(n); }
    garten.forEach(([x, z]) => rund(g, x + 0.22, -0.05, z + 0.18, 0.035, 0.045, 0.07, M.schwarz));
    const strahler = [[11.9, 8.1], [6.9, 8.6], [12.3, 3.2], [-0.2, 2.3]].map(([x, z]) => { const l = new T.PointLight('#ffb866', 0, 4.2, 1.3); l.position.set(x, 0.35, z); g.add(l); return l; });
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
    // Glas wirft keinen Schatten und schreibt keine Tiefe, sonst flimmert es vor Rahmen und Jalousien
    N.scheibe.depthWrite = false; g.traverse(o => { if ((o as Mesh).material === N.scheibe) { o.castShadow = false; o.receiveShadow = false; o.renderOrder = 4; } });

    // Filmische Belichtung: weichere Lichter, tiefere Schatten, Licht schräg von der Seite
    c.renderer.toneMapping = T.ACESFilmicToneMapping; c.renderer.toneMappingExposure = 1.05;
    const himmel = new T.HemisphereLight('#cfd2ff', '#4b3a52', 0.5), sonne = new T.DirectionalLight('#b9b4ff', 0.7), hell = { v: 0 };
    sonne.position.set(-5, 12, 10); sonne.target.position.set(6, 0, 4); sonne.castShadow = true; sonne.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 2048); sonne.shadow.radius = 6; sonne.shadow.blurSamples = 16; sonne.shadow.normalBias = 0.045; sonne.shadow.bias = -0.0009;
    Object.assign(sonne.shadow.camera, { left: -11, right: 11, top: 10, bottom: -10, far: 40 }); c.scene.add(himmel, sonne, sonne.target);
    const nacht = new T.Color('#7f8fff'), mittag = new T.Color('#fff0dc'), kalt = new T.Color('#1fa3b4'), warm = new T.Color('#ff5a36'), heizsicht = { v: 0 };
    const beleuchten = () => { const dunkel = 1 - hell.v; himmel.intensity = 0.13 + hell.v * 0.8; sonne.intensity = 1.05 + hell.v * 2.4; gartenschein.opacity = dunkel * 0.6; strahler.forEach(l => { l.intensity = dunkel * 5; }); malen(); sonne.color.lerpColors(nacht, mittag, hell.v); c.scene.environmentIntensity = 0.12 + hell.v * 0.45; c.dirty = true; };
    const malen = () => {
      raeume.forEach((r, i) => {
        r.boden.opacity = r.v.licht * 0.26; r.licht.intensity = r.v.licht * 14; r.punkte.forEach(p => { p.opacity = r.v.licht * 0.85; });
        r.heiz.color.lerpColors(kalt, warm, Math.max(0, Math.min(1, (r.v.heizung - 0.15) / 0.6))); r.heiz.opacity = i === 4 ? 0 : heizsicht.v * 0.5;
        jalousien[i].forEach(({ teil, bild, hoch }) => { const lang = hoch * Math.max(r.v.jalousie, 0.1); teil.scale.y = lang; bild.repeat.y = Math.max(1, Math.round(lang / 0.085)); });
      });
      markise.scale.x = Math.max(0.06, raeume[4].v.jalousie); { const p = (1 - hell.v) * (0.45 + raeume[4].v.licht * 0.55); N.wasser.emissiveIntensity = 0.1 + p * 0.75; poolschein.opacity = p * 0.8; poollicht.intensity = p * 9; } c.dirty = true;
    };
    beleuchten();

    // Kamera: ganze Wohnung oder ein Raum
    const kamera = new T.PerspectiveCamera(27, 1, 1.5, 90); c.camera = kamera;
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
