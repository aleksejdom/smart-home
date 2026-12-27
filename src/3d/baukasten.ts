// Materialien und Möbel, aus denen Haus und Wohnung gebaut sind
import type { BufferGeometry, Group, Material } from 'three';
import { textur, type Three } from './buehne';

export function baukasten(T: Three) {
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
  const weich = textur(T, 128, 128, x => { x.shadowColor = '#2c1024'; x.shadowBlur = 26; x.shadowOffsetX = 300; x.fillRect(-274, 26, 76, 76); });
  const schein = textur(T, 128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,226,160,.95)'); g.addColorStop(0.25, 'rgba(255,205,120,.38)'); g.addColorStop(1, 'rgba(255,190,100,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const tafel = textur(T, 128, 96, x => { const g = x.createLinearGradient(0, 0, 128, 96); g.addColorStop(0, '#0e6a70'); g.addColorStop(1, '#8c3f63'); x.fillStyle = g; x.fillRect(0, 0, 128, 96); x.strokeStyle = '#ffd25e'; x.lineWidth = 8; x.beginPath(); x.arc(42, 48, 22, 2.4, 6.6); x.stroke(); x.fillStyle = '#fff1ea'; for (const y of [22, 44, 66]) x.fillRect(80, y, 34, 10); });

  const M = {
    schale: stoff('#fff6f0', 0.7), kante: stoff('#e9d3ca', 0.8), pflaume: stoff('#4a2b50', 0.6), rot: stoff('#e0523b', 0.9), rotdunkel: stoff('#b93d2c', 0.9), gelb: stoff('#ffcf5c', 0.9), petrol: stoff('#1d6a6e', 0.9),
    holz: stoff('#c98d5f', 0.55), nuss: stoff('#8a5a43', 0.5), hell: stoff('#f6e4dc', 0.6), weiss: stoff('#ffffff', 0.85), teppich: stoff('#f3d9cd', 1), teppich2: stoff('#27706f', 1),
    metall: stoff('#d9d4dc', 0.25, 1), schwarz: lack('#1b1022', 0.2), blatt: stoff('#5f9160', 0.75), blatt2: stoff('#7fae6e', 0.75), topf: stoff('#fff1ea', 0.5),
    glas: lack('#cfe3ee', 0.08, { emissive: '#cfe3ee', emissiveIntensity: 0.35 }), lamelle: stoff('#fff1e8', 0.6), heiz: stoff('#ffffff', 0.45),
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
    legen(g, m, Math.min(w, h, d) < 0.045 ? new T.BoxGeometry(w, h, d) : new T.RoundedBoxGeometry(w, h, d, 4, Math.min(r, Math.min(w, h, d) * 0.49)), x + w / 2, y + h / 2, z + d / 2);
  const rund = (g: Group, x: number, y: number, z: number, oben: number, unten: number, h: number, m: Material) => legen(g, m, new T.CylinderGeometry(oben, unten, h, 40), x, y + h / 2, z);
  const kugel = (g: Group, x: number, y: number, z: number, r: number, m: Material, flach = 1) => { const k = new T.SphereGeometry(r, 28, 20); k.scale(1, flach, 1); legen(g, m, k, x, y, z); };
  /** Hohle Form mit Rand: Wanne, Becken, Schüssel. Eckig mit runden Ecken oder oval. */
  const ring = (g: Group, x: number, y: number, z: number, w: number, d: number, h: number, rand: number, m: Material, r = 0.1, oval = false) => {
    const form = (b: number, t: number, e: number) => {
      const f = new T.Shape(), a = b / 2, c = t / 2;
      if (oval) return f.absellipse(0, 0, a, c, 0, Math.PI * 2);
      f.moveTo(-a + e, -c); f.lineTo(a - e, -c); f.quadraticCurveTo(a, -c, a, -c + e); f.lineTo(a, c - e); f.quadraticCurveTo(a, c, a - e, c); f.lineTo(-a + e, c); f.quadraticCurveTo(-a, c, -a, c - e); f.lineTo(-a, -c + e); f.quadraticCurveTo(-a, -c, -a + e, -c);
      return f;
    };
    const aussen = form(w, d, r); aussen.holes.push(form(w - rand * 2, d - rand * 2, Math.max(0.01, r - rand)));
    const koerper = new T.ExtrudeGeometry(aussen, { depth: h - 0.024, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 4, curveSegments: 24 });
    koerper.rotateX(-Math.PI / 2); legen(g, m, koerper, x + w / 2, y + 0.012, z + d / 2);
  };
  /** Flache ovale Scheibe: Wasser, Deckel, Tischplatte */
  const oval = (g: Group, x: number, y: number, z: number, w: number, d: number, h: number, m: Material) => { const f = new T.CylinderGeometry(0.5, 0.5, h, 40); f.scale(w, 1, d); legen(g, m, f, x + w / 2, y + h / 2, z + d / 2); };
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

  const fertig = () => {
    sammlung.forEach((nach, g) => nach.forEach((formen, m) => {
      const n = new T.Mesh(T.mergeGeometries(formen), m), flach = m === M.schatten;
      n.castShadow = !flach; n.receiveShadow = !flach; if (flach) n.renderOrder = 1; g.add(n);
    }));
  };
  return { stoff, lack, M, dielen, schein, legen, kiste, rund, kugel, ring, oval, boden, tisch, stuhl, pflanze, fertig };
}
