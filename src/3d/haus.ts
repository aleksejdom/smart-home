// Aufgeklapptes Haus. Räume lassen sich antippen, das Haus lässt sich drehen.
import type { BufferGeometry, Color, Group, Material, Mesh, MeshStandardMaterial, PointLight, SpriteMaterial } from 'three';
import { buehne, textur, ziehen } from './buehne';
import { gsap, D } from '../scripts/util';

export type Szenenname = 'start' | 'morgen' | 'mittag' | 'feierabend' | 'nacht';
interface Stimmung { raeume: boolean[]; jalousie: number; sonne: number; himmel: number; farbe: string; fenster: string; heizung: number }
const SZENEN: Record<Szenenname, Stimmung> = {
  start: { raeume: [true, false, false, true], jalousie: 0, sonne: 2.6, himmel: 1.9, farbe: '#fff0dc', fenster: '#ffd9b8', heizung: 21 },
  morgen: { raeume: [false, true, true, false], jalousie: 0, sonne: 2.6, himmel: 1.9, farbe: '#ffe6c8', fenster: '#ffe3c2', heizung: 21 },
  mittag: { raeume: [false, false, false, false], jalousie: 0.5, sonne: 3.4, himmel: 2.3, farbe: '#ffffff', fenster: '#cfe8f2', heizung: 18 },
  feierabend: { raeume: [true, true, false, false], jalousie: 0.25, sonne: 1.7, himmel: 1.35, farbe: '#ffb48a', fenster: '#ff9d73', heizung: 21 },
  nacht: { raeume: [false, false, false, false], jalousie: 1, sonne: 0.5, himmel: 0.85, farbe: '#a9a4ff', fenster: '#3a3370', heizung: 17 },
};
export interface Hausstand { raeume: boolean[]; jalousie: number; heizung: number }

export function haus(el: HTMLElement, geaendert: (s: Hausstand) => void) {
  const stand: Hausstand = { raeume: [...SZENEN.start.raeume], jalousie: 0, heizung: 21 };
  let uhr: number | undefined;
  let api: { stunde(h: number): void; anwenden(s?: Stimmung, dauer?: number): void } | undefined;
  const hub = { v: 0 }, dreh = { v: 0 };

  buehne(el, (c, T) => {
    const W = 6, Z = 4.2, H = 1.55, t = 0.12;
    const wurzel = new T.Group();
    const stoff = (color: string, roughness = 0.8, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
    const lack = (color: string, roughness: number, mehr = {}) => new T.MeshPhysicalMaterial({ color, roughness, clearcoat: 1, clearcoatRoughness: 0.12, ...mehr });

    // Gemalte Oberflächen: Dielen mit dunkleren Raumkanten, Solarzellen, weicher Bodenschatten, Lichtschein
    const dielen = textur(T, 512, 512, x => {
      x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 9; i++) for (let j = -1; j < 3; j++) {
        const y = j * 230 + ((i * 97) % 230), ton = 226 + ((i * 53 + j * 37 + 90) % 30);
        x.fillStyle = `rgb(${ton},${ton - 7},${ton - 13})`; x.fillRect(i * 57 + 1, y + 1, 55, 228);
        x.strokeStyle = 'rgba(90,50,40,.09)'; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(i * 57 + 8 + k * 12, y); x.bezierCurveTo(i * 57 + 14 + k * 11, y + 80, i * 57 + 4 + k * 12, y + 150, i * 57 + 10 + k * 12, y + 228); x.stroke(); }
      }
      for (const [w, h] of [[150, 0], [0, 150]]) { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(50,20,45,.5)'); g.addColorStop(1, 'rgba(50,20,45,0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); }
    });
    const zellen = textur(T, 256, 256, x => {
      x.fillStyle = '#d9d2e6'; x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const g = x.createLinearGradient(0, j * 42, 0, j * 42 + 42); g.addColorStop(0, '#33285c'); g.addColorStop(1, '#231a42'); x.fillStyle = g; x.beginPath(); x.roundRect(i * 42 + 4, j * 42 + 4, 39, 39, 5); x.fill(); }
      x.fillStyle = '#8d82b4'; for (let i = 0; i < 6; i++) for (const d of [15, 30]) x.fillRect(i * 42 + 2 + d, 0, 1, 256);
    });
    const weich = textur(T, 128, 128, x => { x.shadowColor = '#2c1024'; x.shadowBlur = 26; x.shadowOffsetX = 300; x.fillRect(-274, 26, 76, 76); });
    const schein = textur(T, 128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,226,160,.95)'); g.addColorStop(0.25, 'rgba(255,205,120,.38)'); g.addColorStop(1, 'rgba(255,190,100,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
    const tafel = textur(T, 128, 96, x => { const g = x.createLinearGradient(0, 0, 128, 96); g.addColorStop(0, '#0e6a70'); g.addColorStop(1, '#8c3f63'); x.fillStyle = g; x.fillRect(0, 0, 128, 96); x.strokeStyle = '#ffd25e'; x.lineWidth = 8; x.beginPath(); x.arc(42, 48, 22, 2.4, 6.6); x.stroke(); x.fillStyle = '#fff1ea'; for (const y of [22, 44, 66]) x.fillRect(80, y, 34, 10); });

    const M = {
      schale: stoff('#fff6f0', 0.7), kante: stoff('#e9d3ca', 0.8), pflaume: stoff('#4a2b50', 0.6), rot: stoff('#e0523b', 0.9), rotdunkel: stoff('#b93d2c', 0.9), gelb: stoff('#ffcf5c', 0.9), petrol: stoff('#1d6a6e', 0.9),
      holz: stoff('#c98d5f', 0.55), nuss: stoff('#8a5a43', 0.5), hell: stoff('#f6e4dc', 0.6), weiss: stoff('#ffffff', 0.85), teppich: stoff('#f3d9cd', 1), teppich2: stoff('#27706f', 1),
      metall: stoff('#d9d4dc', 0.25, 1), schwarz: lack('#1b1022', 0.2), blatt: stoff('#5f9160', 0.75), blatt2: stoff('#7fae6e', 0.75), topf: stoff('#fff1ea', 0.5),
      solar: lack('#ffffff', 0.25, { map: zellen, metalness: 0.2 }), glas: lack('#cfe3ee', 0.08, { emissive: '#cfe3ee', emissiveIntensity: 0.35 }), lamelle: stoff('#fff1e8', 0.6), heiz: stoff('#ffffff', 0.45),
      tafel: new T.MeshBasicMaterial({ map: tafel }), schatten: new T.MeshBasicMaterial({ map: weich, transparent: true, opacity: 0.5, depthWrite: false }),
    };

    // Alles Unbewegte wird je Gruppe und Material zu einem Netz zusammengefasst, das hält das Handy schnell
    const sammlung = new Map<Group, Map<Material, BufferGeometry[]>>();
    const legen = (g: Group, m: Material, form: BufferGeometry, x: number, y: number, z: number) => {
      form.translate(x, y, z); if (form.index) form = form.toNonIndexed();
      let nach = sammlung.get(g); if (!nach) sammlung.set(g, (nach = new Map()));
      nach.set(m, [...(nach.get(m) ?? []), form]);
    };
    const kiste = (g: Group, x: number, y: number, z: number, w: number, h: number, d: number, m: Material, r = 0.03) =>
      // Sehr dünne Teile brauchen keine Rundung, das spart Rechenzeit am Handy
      legen(g, m, Math.min(w, h, d) < 0.045 ? new T.BoxGeometry(w, h, d) : new T.RoundedBoxGeometry(w, h, d, 2, Math.min(r, Math.min(w, h, d) * 0.49)), x + w / 2, y + h / 2, z + d / 2);
    const rund = (g: Group, x: number, y: number, z: number, oben: number, unten: number, h: number, m: Material) => legen(g, m, new T.CylinderGeometry(oben, unten, h, 28), x, y + h / 2, z);
    const kugel = (g: Group, x: number, y: number, z: number, r: number, m: Material, flach = 1) => { const k = new T.SphereGeometry(r, 20, 14); k.scale(1, flach, 1); legen(g, m, k, x, y, z); };
    const boden = (g: Group, x: number, z: number, w: number, d: number) => { const p = new T.PlaneGeometry(w * 1.65, d * 1.65); p.rotateX(-Math.PI / 2); legen(g, M.schatten, p, x + w / 2 + 0.04, 0.032, z + d / 2 + 0.04); };
    const tisch = (g: Group, x: number, z: number, w: number, d: number, h: number, m: Material) => {
      boden(g, x, z, w, d); kiste(g, x, h, z, w, 0.06, d, m);
      for (const [a, b] of [[0.08, 0.08], [w - 0.08, 0.08], [0.08, d - 0.08], [w - 0.08, d - 0.08]]) rund(g, x + a, 0, z + b, 0.032, 0.022, h, m);
    };
    const stuhl = (g: Group, x: number, z: number, m: Material, hinten: 1 | -1) => {
      boden(g, x, z, 0.36, 0.36); kiste(g, x, 0.26, z, 0.36, 0.07, 0.36, m); kiste(g, x + 0.02, 0.36, hinten > 0 ? z + 0.31 : z, 0.32, 0.32, 0.05, m, 0.025);
      for (const [a, b] of [[0.05, 0.05], [0.31, 0.05], [0.05, 0.31], [0.31, 0.31]]) rund(g, x + a, 0, z + b, 0.018, 0.014, 0.27, M.nuss);
    };
    const pflanze = (g: Group, x: number, z: number, h = 1) => {
      boden(g, x - 0.15, z - 0.15, 0.3, 0.3); rund(g, x, 0, z, 0.14, 0.1, 0.24, M.topf); rund(g, x, 0.2, z, 0.015, 0.02, 0.25 * h, M.nuss);
      [[0, 0.52, 0, 0.17], [0.1, 0.42, 0.07, 0.13], [-0.1, 0.44, 0.05, 0.12], [0.02, 0.42, -0.11, 0.12], [0.03, 0.66, 0.03, 0.11]].forEach(([a, b, c, r], i) => kugel(g, x + a, 0.05 + b * h, z + c, r, i % 2 ? M.blatt2 : M.blatt, 1.15));
    };

    type Flaeche = Mesh<BufferGeometry, MeshStandardMaterial>;
    interface Raum { boden: MeshStandardMaterial; wand: MeshStandardMaterial; lampe: MeshStandardMaterial; schein: SpriteMaterial; licht: PointLight; v: number }
    const raeume: Raum[] = [], jalousien: Group[] = [], treffer: Flaeche[] = [], nummer = new Map<Flaeche, number>();
    const flaeche = (g: Group, x: number, y: number, z: number, w: number, h: number, d: number, m: MeshStandardMaterial, raum: number) => {
      const k: Flaeche = new T.Mesh(new T.BoxGeometry(w, h, d), m);
      k.position.set(x + w / 2, y + h / 2, z + d / 2); k.castShadow = k.receiveShadow = true; g.add(k); treffer.push(k); nummer.set(k, raum);
    };

    function etage(y: number, erster: number, mitte: number) {
      const g = new T.Group(); g.position.y = y; wurzel.add(g);
      kiste(g, -t - 0.03, -0.2, -t - 0.03, W + t + 0.06, 0.2, Z + t + 0.06, M.schale, 0.045);
      ([[0, mitte, erster], [mitte, W, erster + 1]] as const).forEach(([a, b, k]) => {
        const holz = new T.MeshStandardMaterial({ color: '#b98798', roughness: 0.6, map: dielen }), wand = stoff('#a3708a', 0.95), w0 = a + 0.75, w1 = b - 0.75;
        flaeche(g, a, 0, 0, b - a, 0.02, Z, holz, k);
        // Rückwand mit Fensteröffnung
        ([[a, 0, w0 - a, H], [w1, 0, b - w1, H], [w0, 0, w1 - w0, 0.5], [w0, 1.3, w1 - w0, H - 1.3]] as const)
          .forEach(([x, yy, w, h]) => flaeche(g, x, yy, -t, w, h, t, wand, k));
        kiste(g, a + 0.01, 0.02, 0, b - a - 0.02, 0.07, 0.025, M.schale, 0.01);
        kiste(g, w0, 0.5, -0.09, w1 - w0, 0.8, 0.03, M.glas, 0.005);
        // Rahmen, Sprosse, Fensterbank
        kiste(g, w0 - 0.04, 0.46, -0.05, 0.06, 0.88, 0.09, M.weiss, 0.015); kiste(g, w1 - 0.02, 0.46, -0.05, 0.06, 0.88, 0.09, M.weiss, 0.015);
        kiste(g, w0, 1.27, -0.05, w1 - w0, 0.06, 0.09, M.weiss, 0.015); kiste(g, (w0 + w1) / 2 - 0.02, 0.5, -0.07, 0.04, 0.8, 0.05, M.weiss, 0.01);
        kiste(g, w0 - 0.09, 0.45, -0.04, w1 - w0 + 0.18, 0.045, 0.17, M.weiss, 0.015);
        // Heizkörper, in der Küche steht dort die Zeile
        if (k !== 1) { const n = Math.floor((w1 - w0) / 0.09); for (let i = 0; i < n; i++) kiste(g, w0 + i * 0.09 + 0.02, 0.1, 0.02, 0.065, 0.29, 0.07, M.heiz, 0.025); }
        const jal = new T.Group(); jal.position.set(w0, 1.3, 0.06); g.add(jal);
        for (let i = 0; i < 9; i++) { const l = new T.Mesh(new T.BoxGeometry(w1 - w0, 0.074, 0.018), M.lamelle); l.position.x = (w1 - w0) / 2; l.rotation.x = -0.28; l.castShadow = l.receiveShadow = true; jal.add(l); }
        jalousien.push(jal);
        if (a === 0) { flaeche(g, -t, 0, 0, t, H, Z, wand, k); kiste(g, 0, 0.02, 0, 0.025, 0.07, Z - 0.02, M.schale, 0.01); }
        // Pendelleuchte
        const cx = (a + b) / 2, lampe = stoff('#6b3f63', 0.35), glut = new T.SpriteMaterial({ map: schein, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 });
        const birne = new T.Mesh(new T.SphereGeometry(0.17, 32, 24), lampe); birne.position.set(cx, 1.05, 2.2); g.add(birne);
        rund(g, cx, 1.2, 2.2, 0.05, 0.065, 0.07, M.metall); rund(g, cx, 1.25, 2.2, 0.01, 0.01, H - 1.25, M.pflaume);
        const hof = new T.Sprite(glut); hof.position.copy(birne.position); hof.scale.setScalar(1.7); g.add(hof);
        const licht = new T.PointLight('#ffc27a', 0, 5.5, 1.5); licht.position.set(cx, 0.98, 2.2); g.add(licht);
        raeume[k] = { boden: holz, wand, lampe, schein: glut, licht, v: 0 };
      });
      kiste(g, mitte - 0.05, 0, 0, 0.1, H, 1.7, M.schale, 0.02);
      return g;
    }
    const unten = etage(0, 0, 3.1), oben = etage(H + 0.2, 2, 3.1), dach = new T.Group(); wurzel.add(dach);

    // Wohnen: Sofa, Teppich, Couchtisch, Bedientafel an der Wand
    boden(unten, 0.12, 0.6, 0.95, 2.2); kiste(unten, 0.95, 0.02, 0.75, 1.6, 0.025, 1.95, M.teppich, 0.012);
    kiste(unten, 0.12, 0.08, 0.6, 0.98, 0.2, 2.2, M.rotdunkel, 0.06); kiste(unten, 0.1, 0.1, 0.6, 0.26, 0.68, 2.2, M.rot, 0.1);
    for (const z of [0.6, 2.62]) kiste(unten, 0.12, 0.1, z, 0.98, 0.42, 0.18, M.rot, 0.08);
    for (const z of [0.79, 1.71]) { kiste(unten, 0.32, 0.26, z, 0.8, 0.17, 0.91, M.rot, 0.07); kiste(unten, 0.32, 0.4, z + 0.04, 0.2, 0.36, 0.83, M.rot, 0.09); }
    kiste(unten, 0.5, 0.42, 0.84, 0.13, 0.3, 0.32, M.gelb, 0.06); kiste(unten, 0.5, 0.42, 2.26, 0.13, 0.3, 0.32, M.petrol, 0.06);
    boden(unten, 1.45, 1.4, 0.8, 0.8); rund(unten, 1.85, 0.26, 1.75, 0.42, 0.42, 0.05, M.holz); rund(unten, 1.85, 0.04, 1.75, 0.05, 0.05, 0.23, M.nuss); rund(unten, 1.85, 0.045, 1.75, 0.22, 0.24, 0.03, M.nuss);
    kiste(unten, 1.68, 0.31, 1.6, 0.24, 0.03, 0.17, M.petrol, 0.01); rund(unten, 2.02, 0.31, 1.85, 0.05, 0.04, 0.09, M.weiss);
    pflanze(unten, 2.68, 3.6, 1.25); pflanze(unten, 0.4, 3.72, 0.8);
    kiste(unten, 0, 0.66, 3.05, 0.035, 0.36, 0.48, M.schwarz, 0.015);
    { const p = new T.PlaneGeometry(0.43, 0.31); p.rotateY(Math.PI / 2); legen(unten, M.tafel, p, 0.039, 0.84, 3.29); }
    // Küche: Zeile mit Fugen, Spüle, Kochfeld, Kühlschrank, Esstisch
    boden(unten, 3.75, 0.05, 2.15, 0.62); kiste(unten, 3.8, 0.06, 0.05, 2.1, 0.5, 0.56, M.petrol, 0.02); kiste(unten, 3.77, 0.56, 0.03, 2.16, 0.05, 0.62, M.schale, 0.015);
    for (let i = 0; i < 4; i++) { kiste(unten, 3.83 + i * 0.52, 0.09, 0.6, 0.49, 0.44, 0.025, M.petrol, 0.012); kiste(unten, 3.98 + i * 0.52, 0.46, 0.625, 0.19, 0.02, 0.02, M.metall, 0.008); }
    kiste(unten, 4.95, 0.605, 0.12, 0.6, 0.012, 0.42, M.schwarz, 0.005); kiste(unten, 4.05, 0.603, 0.14, 0.5, 0.012, 0.34, M.metall, 0.005); rund(unten, 4.3, 0.6, 0.12, 0.014, 0.018, 0.22, M.metall); kiste(unten, 4.288, 0.8, 0.11, 0.024, 0.024, 0.17, M.metall, 0.01);
    rund(unten, 5.12, 0.617, 0.32, 0.09, 0.09, 0.11, M.metall); kugel(unten, 4.72, 0.67, 0.28, 0.055, M.rot); kugel(unten, 4.82, 0.665, 0.36, 0.05, M.gelb);
    boden(unten, 3.18, 0.08, 0.56, 0.62); kiste(unten, 3.17, 0.02, 0.05, 0.56, 1.28, 0.62, M.hell, 0.05); kiste(unten, 3.185, 0.82, 0.655, 0.53, 0.012, 0.02, M.kante, 0.004); kiste(unten, 3.25, 0.55, 0.67, 0.025, 0.2, 0.03, M.metall, 0.01); kiste(unten, 3.25, 0.9, 0.67, 0.025, 0.2, 0.03, M.metall, 0.01);
    tisch(unten, 3.95, 2, 1.35, 0.85, 0.44, M.holz); rund(unten, 4.62, 0.5, 2.42, 0.17, 0.1, 0.07, M.weiss); [[4.56, 2.4], [4.68, 2.38], [4.62, 2.5]].forEach(([x, z], i) => kugel(unten, x, 0.58, z, 0.06, [M.rot, M.gelb, M.blatt][i]));
    stuhl(unten, 4.12, 2.95, M.rot, 1); stuhl(unten, 4.76, 2.95, M.rot, 1); stuhl(unten, 4.12, 1.55, M.rot, -1); stuhl(unten, 4.76, 1.55, M.rot, -1);
    // Schlafen: Bett, Nachttisch, Kommode, Bild
    boden(oben, 0.1, 0.55, 2.3, 1.75); kiste(oben, 0.02, 0.05, 0.5, 0.12, 0.78, 1.75, M.nuss, 0.05); kiste(oben, 0.12, 0.08, 0.58, 2.1, 0.17, 1.6, M.nuss, 0.04); kiste(oben, 0.14, 0.22, 0.6, 2.05, 0.19, 1.56, M.weiss, 0.08);
    for (const z of [0.68, 1.42]) kiste(oben, 0.2, 0.37, z, 0.42, 0.15, 0.66, M.weiss, 0.07);
    kiste(oben, 0.82, 0.25, 0.555, 1.4, 0.21, 1.65, M.rot, 0.08); kiste(oben, 0.72, 0.39, 0.56, 0.32, 0.09, 1.64, M.hell, 0.045); kiste(oben, 1.72, 0.41, 0.55, 0.34, 0.07, 1.66, M.gelb, 0.035);
    boden(oben, 0.08, 2.4, 0.42, 0.42); kiste(oben, 0.05, 0.04, 2.38, 0.42, 0.36, 0.42, M.holz); rund(oben, 0.25, 0.4, 2.58, 0.035, 0.05, 0.13, M.metall); rund(oben, 0.25, 0.5, 2.58, 0.08, 0.13, 0.15, M.hell);
    boden(oben, 0.05, 3.05, 0.5, 1); kiste(oben, 0.03, 0.05, 3.02, 0.46, 0.5, 1.02, M.holz); for (const y of [0.09, 0.32]) for (const z of [3.06, 3.55]) { kiste(oben, 0.475, y, z, 0.025, 0.2, 0.45, M.holz, 0.01); kugel(oben, 0.51, y + 0.1, z + 0.22, 0.018, M.metall); }
    kiste(oben, 0, 0.82, 3.2, 0.03, 0.5, 0.66, M.nuss, 0.01); kiste(oben, 0.02, 0.86, 3.24, 0.02, 0.42, 0.58, M.gelb, 0.005); kiste(oben, 0.03, 0.86, 3.24, 0.015, 0.2, 0.58, M.rot, 0.005);
    kiste(oben, 1.1, 0.02, 2.5, 1.5, 0.022, 1.15, M.teppich2, 0.011); pflanze(oben, 2.7, 0.42, 1.1);
    // Büro: Schreibtisch, Bildschirm, Drehstuhl, Regal mit Büchern
    tisch(oben, 3.75, 0.3, 1.85, 0.78, 0.5, M.holz); kiste(oben, 4.25, 0.68, 0.45, 0.85, 0.5, 0.04, M.schwarz, 0.018); rund(oben, 4.67, 0.56, 0.46, 0.025, 0.025, 0.16, M.metall); rund(oben, 4.67, 0.56, 0.47, 0.14, 0.15, 0.015, M.metall);
    { const p = new T.PlaneGeometry(0.79, 0.44); legen(oben, M.tafel, p, 4.675, 0.93, 0.493); }
    kiste(oben, 4.42, 0.56, 0.75, 0.48, 0.02, 0.16, M.weiss, 0.008); rund(oben, 5.35, 0.56, 0.6, 0.045, 0.04, 0.1, M.rot);
    boden(oben, 4.4, 1.25, 0.56, 0.56); rund(oben, 4.68, 0.03, 1.5, 0.05, 0.24, 0.05, M.schwarz); rund(oben, 4.68, 0.06, 1.5, 0.025, 0.025, 0.24, M.metall); kiste(oben, 4.42, 0.29, 1.25, 0.52, 0.1, 0.5, M.rot, 0.05); kiste(oben, 4.45, 0.42, 1.68, 0.46, 0.46, 0.08, M.rot, 0.04);
    boden(oben, 5.45, 2.4, 0.42, 1.5); for (let i = 0; i < 4; i++) kiste(oben, 5.45, 0.04 + i * 0.3, 2.4, 0.42, 0.04, 1.5, M.hell, 0.01); for (const z of [2.4, 3.12, 3.86]) kiste(oben, 5.45, 0.04, z, 0.42, 0.94, 0.04, M.hell, 0.01);
    [M.rot, M.gelb, M.petrol, M.weiss, M.pflaume, M.rot, M.holz, M.gelb, M.petrol].forEach((m, i) => { kiste(oben, 5.52, 0.08, 2.47 + i * 0.066, 0.28, 0.19 + (i % 3) * 0.02, 0.055, m, 0.008); kiste(oben, 5.52, 0.68, 3.2 + i * 0.066, 0.28, 0.21 - (i % 3) * 0.02, 0.055, m, 0.008); });
    kiste(oben, 3.9, 0.02, 2.2, 1.3, 0.022, 1.5, M.teppich, 0.011); pflanze(oben, 3.45, 3.75, 1);

    // Dach mit Attika und Solarmodulen
    kiste(dach, -t - 0.06, 0, -t - 0.06, W + t + 0.12, 0.17, Z + t + 0.12, M.schale, 0.05);
    const solar = new T.Group(); dach.add(solar);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const m = new T.Group(); m.position.set(0.28 + i * 1.84, 0.34, 0.3 + j * 1.9); m.rotation.x = 0.1; solar.add(m);
      kiste(m, 0, 0, 0, 1.7, 0.06, 1.6, M.metall, 0.02);
      const p = new T.PlaneGeometry(1.62, 1.52); p.rotateX(-Math.PI / 2); legen(m, M.solar, p, 0.85, 0.064, 0.8);
      for (const x of [0.25, 1.4]) kiste(dach, 0.28 + i * 1.84 + x, 0.15, 0.4 + j * 1.9, 0.05, 0.19, 0.05, M.metall, 0.01);
    }
    // Sockel mit Büschen
    const sockel = new T.Group(); wurzel.add(sockel);
    kiste(sockel, -0.5, -0.42, -0.5, W + 0.95, 0.2, Z + 0.95, M.kante, 0.07);
    [[6.22, 0.5, 0.2], [6.24, 0.95, 0.15], [6.2, 3.2, 0.17], [1.2, 4.41, 0.16], [0.8, 4.4, 0.2]].forEach(([x, z, r], i) => kugel(sockel, x, -0.2 + r * 0.7, z, r, i % 2 ? M.blatt2 : M.blatt, 0.9));

    sammlung.forEach((nach, g) => nach.forEach((formen, m) => {
      const n = new T.Mesh(T.mergeGeometries(formen), m), flach = m === M.schatten;
      n.castShadow = !flach; n.receiveShadow = !flach; if (flach) n.renderOrder = 1; g.add(n);
    }));

    const grund = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: 0.2, color: '#2c1830' }));
    grund.rotation.x = -Math.PI / 2; grund.position.y = -0.43; grund.receiveShadow = true; c.scene.add(grund);
    wurzel.position.set(-W / 2, 0, -Z / 2);
    const teller = new T.Group(); teller.add(wurzel); c.scene.add(teller);

    const himmel = new T.HemisphereLight('#ffffff', '#d99a94', 1.9), sonne = new T.DirectionalLight('#fff0dc', 2.6);
    sonne.position.set(6, 11, 7); sonne.castShadow = true; sonne.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 2048); sonne.shadow.radius = 4; sonne.shadow.bias = -0.0008; sonne.shadow.normalBias = 0.03;
    Object.assign(sonne.shadow.camera, { left: -10, right: 10, top: 11, bottom: -10, far: 34 });
    c.scene.add(himmel, sonne);

    const kamera = new T.OrthographicCamera(); c.camera = kamera;
    const ziel = new T.Vector3();
    c.resize = (w, h) => {
      const a = w / h, hoch = Math.max(10.5, 9.1 / a);
      Object.assign(kamera, { top: hoch / 2, bottom: -hoch / 2, left: (-hoch * a) / 2, right: (hoch * a) / 2, near: -20, far: 60 });
      kamera.updateProjectionMatrix();
    };
    const stellen = () => {
      oben.position.y = H + 0.2 + hub.v * 1.25; dach.position.y = 2 * (H + 0.2) - 0.2 + hub.v * 2.75;
      teller.rotation.y = dreh.v; ziel.y = 1.75 + hub.v * 1.15;
      kamera.position.set(10, 9.2 + ziel.y, 10); kamera.lookAt(ziel); c.dirty = true;
    };
    const F = (x: string): Color => new T.Color(x);
    const bodenAus = F('#b58a80'), bodenAn = F('#f0b873'), wandAus = F('#9c6b88'), wandAn = F('#ffdca0'), lampeAus = F('#d8bfc9'), lampeAn = F('#fff6d8');
    const malen = (r: Raum) => {
      r.boden.color.lerpColors(bodenAus, bodenAn, r.v); r.wand.color.lerpColors(wandAus, wandAn, r.v); r.lampe.color.lerpColors(lampeAus, lampeAn, r.v);
      r.lampe.emissive.copy(lampeAn).multiplyScalar(r.v * 0.8); r.licht.intensity = 5 * r.v; r.schein.opacity = r.v * 0.8; c.dirty = true;
    };
    const jal = { v: 0 };
    const jalousie = () => { jalousien.forEach(b => b.children.forEach((l, i) => { l.position.y = -0.088 * (i + 1) * Math.max(jal.v, 0.12) + 0.04; })); c.dirty = true; };
    const neu = () => { c.dirty = true; };
    jalousie(); stellen(); raeume.forEach(malen);

    api = {
      stunde(h) { const a = ((h - 6) / 12) * Math.PI, y = Math.max(0, Math.sin(a)); gsap.to(sonne.position, { x: Math.cos(a) * -5 + 3, y: 9 + y * 4, duration: D(0.5), overwrite: true, onUpdate: neu }); },
      anwenden(s, dauer = 0.8) {
        raeume.forEach((r, i) => gsap.to(r, { v: stand.raeume[i] ? 1 : 0, duration: D(dauer * 0.6), delay: D(s ? i * 0.07 : 0), overwrite: true, onUpdate: () => malen(r) }));
        gsap.to(jal, { v: stand.jalousie, duration: D(dauer), overwrite: true, onUpdate: jalousie });
        if (!s) return;
        const k = F(s.farbe), f = F(s.fenster), warm = F('#ffffff').lerp(F('#ff9a78'), (s.heizung - 17) / 4);
        gsap.to(M.glas.color, { r: f.r, g: f.g, b: f.b, duration: D(dauer), overwrite: true, onUpdate: () => { M.glas.emissive.copy(M.glas.color); } });
        gsap.to(M.heiz.color, { r: warm.r, g: warm.g, b: warm.b, duration: D(dauer), overwrite: true });
        gsap.to(sonne, { intensity: s.sonne, duration: D(dauer), overwrite: true, onUpdate: neu });
        gsap.to(himmel, { intensity: s.himmel * 0.62, duration: D(dauer), overwrite: true, onUpdate: () => { c.scene.environmentIntensity = himmel.intensity * 0.42; } });
        gsap.to(sonne.color, { r: k.r, g: k.g, b: k.b, duration: D(dauer), overwrite: true });
      },
    };
    c.enter = () => {
      api!.anwenden(SZENEN[name]); if (uhr != null) api!.stunde(uhr);
      gsap.fromTo(hub, { v: 0 }, { v: 1, duration: D(1.5), ease: 'expo.inOut', onUpdate: stellen });
      gsap.fromTo(dreh, { v: -0.5 }, { v: 0, duration: D(1.7), ease: 'expo.out', onUpdate: stellen });
    };

    const strahl = new T.Raycaster(), p = new T.Vector2();
    const raumBei = (e: PointerEvent) => {
      const b = el.getBoundingClientRect(); p.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
      strahl.setFromCamera(p, kamera);
      const erster = strahl.intersectObjects(treffer)[0];
      return erster && nummer.get(erster.object as Flaeche);
    };
    ziehen(el, {
      bewegen: dx => { gsap.killTweensOf(dreh); dreh.v = Math.max(-0.62, Math.min(0.62, dreh.v + dx * 0.006)); stellen(); },
      tippen: e => { const k = raumBei(e); if (k != null) schalten(k); },
      ende: () => { gsap.to(dreh, { v: 0, duration: D(1.6), delay: D(1.2), ease: 'power3.inOut', onUpdate: stellen }); },
    });
    el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) el.style.cursor = raumBei(e) != null ? 'pointer' : 'grab'; });
  });

  let name: Szenenname = 'start';
  const melden = () => geaendert(stand);
  function schalten(k: number) { stand.raeume[k] = !stand.raeume[k]; api?.anwenden(); melden(); }
  function szene(n: Szenenname) {
    const s = SZENEN[(name = n)];
    stand.raeume = [...s.raeume]; stand.jalousie = s.jalousie; stand.heizung = s.heizung;
    api?.anwenden(s, 1); melden();
  }
  melden();
  return { schalten, szene, stunde(h: number) { uhr = h; api?.stunde(h); } };
}
