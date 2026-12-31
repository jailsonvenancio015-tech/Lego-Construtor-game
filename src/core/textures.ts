import * as THREE from 'three';
import { TEXTURES } from './catalog';

const canvasCache = new Map<number, HTMLCanvasElement>();
const textureCache = new Map<number, THREE.CanvasTexture>();
const bumpCache = new Map<number, THREE.CanvasTexture>();
const dataUrlCache = new Map<number, string>();
const materialCache = new Map<string, THREE.MeshStandardMaterial>();

let maxAnisotropy = 4;
export function setTextureMaxAnisotropy(val: number): void {
  maxAnisotropy = Math.max(1, val);
}

function seededRand(seed: number): () => number {
  let s = (seed * 97 + 13) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function renderTextureCanvas(index: number): HTMLCanvasElement {
  const existing = canvasCache.get(index);
  if (existing) return existing;

  const def = TEXTURES[index] ?? TEXTURES[0];
  const name = def.name;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;
  const r = seededRand(index + 1);

  const gray = (v: number, a = 1) => {
    const q = Math.max(0, Math.min(255, Math.round(v)));
    return `rgba(${q},${q},${q},${a})`;
  };
  const rect = (x: number, y: number, w: number, h: number, v: number, a = 1) => {
    g.fillStyle = gray(v, a);
    g.fillRect(x, y, w, h);
  };
  const circle = (x: number, y: number, rad: number, v: number, a = 1) => {
    g.fillStyle = gray(v, a);
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
  };
  const strokePath = (v: number, w: number, fn: () => void) => {
    g.strokeStyle = gray(v);
    g.lineWidth = w;
    g.beginPath();
    fn();
    g.stroke();
  };
  const poly = (pts: Array<[number, number]>, v: number, w = 3) => {
    strokePath(v, w, () => {
      pts.forEach((p, i) => (i === 0 ? g.moveTo(p[0], p[1]) : g.lineTo(p[0], p[1])));
    });
  };
  const noise = (count: number, lo: number, hi: number, sz: number) => {
    for (let i = 0; i < count; i++) {
      rect(r() * size, r() * size, sz, sz, lo + r() * (hi - lo));
    }
  };

  // Bright neutral base so multiplying by block color preserves rich hues without muddying
  rect(0, 0, size, size, 236);

  switch (name) {
    case 'Liso':
      rect(0, 0, size, size, 248);
      break;
    case 'Fosco':
      rect(0, 0, size, size, 238);
      noise(400, 222, 248, 2);
      break;
    case 'Verniz':
      rect(0, 0, size, size, 252);
      strokePath(255, 6, () => {
        g.moveTo(14, 72);
        g.lineTo(72, 14);
      });
      break;
    case 'Xadrez':
      rect(0, 0, 64, 64, 168);
      rect(64, 64, 64, 64, 168);
      break;
    case 'Listras':
      for (let i = 0; i < size; i += 32) rect(i, 0, 16, size, 178);
      break;
    case 'Bolinhas':
      for (let y = 16; y < size; y += 32) {
        for (let x = 16; x < size; x += 32) circle(x, y, 9, 168);
      }
      break;
    case 'Diagonal':
      for (let x = -size; x < size * 2; x += 32) poly([[x, size], [x + size, 0]], 172, 12);
      break;
    case 'Zigue-zague':
      for (let y = 10; y < size; y += 32) {
        const pts: Array<[number, number]> = [];
        for (let i = 0; i <= 8; i++) pts.push([i * 16, y + (i % 2) * 14]);
        poly(pts, 164, 6);
      }
      break;
    case 'Losangos':
      for (let x = -size; x < size * 2; x += 32) {
        poly([[x, 0], [x + size, size]], 170, 3);
        poly([[x, size], [x + size, 0]], 170, 3);
      }
      break;
    case 'Argyle':
      for (let x = 0; x <= size; x += 64) {
        for (let y = 0; y <= size; y += 64) {
          g.fillStyle = gray(158);
          g.beginPath();
          g.moveTo(x, y - 28);
          g.lineTo(x + 22, y);
          g.lineTo(x, y + 28);
          g.lineTo(x - 22, y);
          g.closePath();
          g.fill();
          poly([[x - 32, y - 32], [x + 32, y + 32]], 252, 2);
          poly([[x + 32, y - 32], [x - 32, y + 32]], 252, 2);
        }
      }
      break;
    case 'Madeira':
      for (let y = 0; y < size; y += 6) {
        strokePath(175 + r() * 52, 3, () => {
          g.moveTo(0, y);
          g.bezierCurveTo(42, y + r() * 10 - 5, 86, y + r() * 10 - 5, size, y);
        });
      }
      break;
    case 'Tábuas':
      for (let y = 0; y < size; y += 32) {
        rect(0, y, size, 3, 132);
        rect(((y / 32) % 2) * 64 + 28, y, 3, 32, 132);
        poly([[0, y + 14], [size, y + 10 + r() * 10]], 205, 1.5);
        poly([[0, y + 22], [size, y + 20 + r() * 8]], 215, 1);
      }
      break;
    case 'Tronco':
      noise(250, 175, 220, 4);
      for (let x = 6; x < size; x += 14) {
        poly([[x, 0], [x + r() * 10 - 5, 64], [x, size]], 125, 3 + r() * 3);
      }
      break;
    case 'Parquet':
      for (let x = 0; x < size; x += 32) {
        for (let y = 0; y < size; y += 32) {
          for (let i = 0; i < 32; i += 8) {
            if ((x + y) % 64) rect(x + i, y, 6, 30, 180 + r() * 62);
            else rect(x, y + i, 30, 6, 180 + r() * 62);
          }
        }
      }
      break;
    case 'Bambu':
      for (let x = 0; x < size; x += 32) {
        rect(x + 1, 0, 28, size, 218);
        rect(x + 6, 0, 6, size, 248);
        rect(x + 1, ((x * 3) % 92) + 14, 28, 5, 138);
      }
      break;
    case 'Palha':
      for (let i = 0; i < 320; i++) {
        const x = r() * size;
        const y = r() * size;
        poly([[x, y], [x + r() * 10 - 5, y + 20]], 155 + r() * 95, 2);
      }
      break;
    case 'Cortiça':
      noise(420, 175, 225, 4);
      for (let i = 0; i < 90; i++) circle(r() * size, r() * size, 2 + r() * 4, 135 + r() * 75);
      break;
    case 'Grama':
      noise(900, 155, 238, 3);
      for (let i = 0; i < 60; i++) {
        const x = r() * size;
        const y = r() * size;
        poly([[x, y + 8], [x + (r() - 0.5) * 6, y]], 245, 1.5);
      }
      break;
    case 'Folhas':
      for (let i = 0; i < 120; i++) circle(r() * size, r() * size, 6 + r() * 6, 145 + r() * 100);
      break;
    case 'Terra':
      noise(650, 125, 210, 5);
      for (let i = 0; i < 40; i++) circle(r() * size, r() * size, 3 + r() * 3, 115);
      break;
    case 'Areia':
      noise(850, 200, 248, 3);
      for (let y = 8; y < size; y += 24) {
        poly([[0, y], [64, y + 5], [128, y]], 210, 2);
      }
      break;
    case 'Neve':
      rect(0, 0, size, size, 245);
      noise(280, 225, 255, 4);
      break;
    case 'Cascalho':
      for (let i = 0; i < 150; i++) circle(r() * size, r() * size, 3 + r() * 6, 145 + r() * 100);
      break;
    case 'Seixos':
      rect(0, 0, size, size, 138);
      for (let x = 0; x < size; x += 22) {
        for (let y = 0; y < size; y += 22) {
          circle(x + 11 + (r() - 0.5) * 5, y + 11 + (r() - 0.5) * 5, 8 + r() * 2, 180 + r() * 68);
        }
      }
      break;
    case 'Musgo':
      noise(550, 135, 215, 6);
      for (let i = 0; i < 45; i++) circle(r() * size, r() * size, 5 + r() * 7, 175 + r() * 65, 0.7);
      break;
    case 'Nuvem':
      rect(0, 0, size, size, 220);
      for (let i = 0; i < 36; i++) circle(r() * size, r() * size, 10 + r() * 18, 232 + r() * 23, 0.6);
      break;
    case 'Tijolo':
    case 'Tijolo antigo': {
      const old = name === 'Tijolo antigo';
      rect(0, 0, size, size, old ? 185 : 220);
      for (let row = 0; row < 4; row++) {
        const y = row * 32;
        if (old) noise(45, 165, 235, 6);
        rect(0, y, size, 4, 142);
        const off = (row % 2) * 32;
        rect(off + 16, y, 4, 32, 142);
        rect((off + 80) % size, y, 4, 32, 142);
      }
      break;
    }
    case 'Pedra':
      noise(650, 162, 232, 6);
      break;
    case 'Pedra talhada':
      rect(0, 0, size, size, 222);
      noise(280, 196, 236, 4);
      rect(0, 0, size, 4, 148);
      rect(0, 64, size, 4, 148);
      rect(0, 0, 4, 64, 148);
      rect(64, 64, 4, 64, 148);
      break;
    case 'Concreto':
      noise(1200, 198, 238, 3);
      noise(60, 158, 195, 4);
      break;
    case 'Adobe':
      noise(600, 200, 238, 5);
      for (let y = 0; y < size; y += 42) {
        rect(0, y, size, 4, 148);
        rect(((y * 2) % 96) + 16, y, 4, 42, 148);
      }
      break;
    case 'Basalto':
      for (let x = 0; x < size; x += 26) {
        rect(x, 0, 22, size, 128 + r() * 75);
        rect(x, r() * 116, 22, 4, 88);
      }
      break;
    case 'Granito':
      rect(0, 0, size, size, 212);
      noise(900, 128, 250, 3);
      break;
    case 'Mármore':
      rect(0, 0, size, size, 246);
      for (let i = 0; i < 8; i++) {
        strokePath(162, 1.5 + r() * 2, () => {
          g.moveTo(r() * size, 0);
          g.bezierCurveTo(r() * size, 42, r() * size, 86, r() * size, size);
        });
      }
      break;
    case 'Quartzo':
      rect(0, 0, size, size, 248);
      noise(240, 232, 255, 8);
      for (let i = 0; i < 5; i++) poly([[r() * size, 0], [r() * size, 64], [r() * size, size]], 198, 1.5);
      break;
    case 'Paralelepípedo':
      rect(0, 0, size, size, 126);
      for (let y = 16; y < size; y += 32) {
        for (let x = 16; x < size + 24; x += 32) {
          circle(x - (y % 64 > 16 ? 16 : 0), y, 13.5, 185 + r() * 60);
        }
      }
      break;
    case 'Português':
      for (const [x, y] of [[0, 0], [size, 0], [0, size], [size, size], [64, 64]]) {
        circle(x, y, 28, 152);
        circle(x, y, 18, 248);
        circle(x, y, 8, 132);
      }
      break;
    case 'Telha':
      for (let y = 0; y < size; y += 32) {
        for (let x = -32; x < size + 32; x += 32) {
          strokePath(146, 3, () => g.arc(x + 16 + ((y / 32) % 2) * 16, y + 8, 17, 0, Math.PI));
        }
      }
      break;
    case 'Azulejo':
      for (let i = 0; i < size; i += 64) {
        rect(i, 0, 4, size, 165);
        rect(0, i, size, 4, 165);
        poly([[i + 16, 28], [i + 32, 14]], 255, 3);
      }
      break;
    case 'Mosaico':
      for (let y = 0; y < size; y += 16) {
        for (let x = 0; x < size; x += 16) {
          rect(x + 2, y + 2, 12, 12, 152 + r() * 98);
        }
      }
      break;
    case 'Asfalto':
      rect(0, 0, size, size, 182);
      noise(1200, 125, 225, 2);
      break;
    case 'Metal':
    case 'Aço escovado':
      for (let y = 0; y < size; y += 2) {
        rect(0, y, size, 2, name === 'Metal' ? 205 + r() * 44 : 210 + Math.sin(y * 0.4) * 18 + r() * 14);
      }
      break;
    case 'Ouro':
    case 'Cobre':
    case 'Bronze':
      for (let y = 0; y < size; y += 2) {
        rect(0, y, size, 2, 215 + 32 * Math.sin(y / 10 + r()));
      }
      break;
    case 'Ferrugem':
      noise(350, 122, 200, 8);
      noise(320, 165, 215, 3);
      break;
    case 'Rebites':
      rect(0, 0, size, size, 212);
      for (const x of [16, 112]) {
        for (const y of [16, 112]) {
          circle(x, y, 8, 138);
          circle(x - 2, y - 2, 5, 250);
        }
      }
      poly([[0, 64], [size, 64]], 155, 3);
      break;
    case 'Chapa xadrez':
      rect(0, 0, size, size, 190);
      for (let x = 0; x < size; x += 32) {
        for (let y = 0; y < size; y += 32) {
          if ((x + y) % 64) rect(x + 6, y + 12, 20, 7, 250);
          else rect(x + 12, y + 6, 7, 20, 250);
        }
      }
      break;
    case 'Hexaplaca':
      rect(0, 0, size, size, 130);
      for (let y = 0; y < size + 24; y += 32) {
        for (let x = 0; x < size + 24; x += 38) {
          const ox = x + (y % 64 ? 19 : 0);
          circle(ox, y, 16, 195);
          circle(ox, y, 10, 238);
        }
      }
      break;
    case 'Vidro':
    case 'Vidro fumê':
      rect(0, 0, size, size, 240);
      poly([[16, 82], [82, 16]], 255, 8);
      poly([[46, 106], [106, 46]], 255, 5);
      break;
    case 'Vitral':
      for (let x = 0; x < size; x += 32) {
        for (let y = 0; y < size; y += 32) {
          rect(x, y, 32, 32, 152 + r() * 98);
          poly([[x, y], [x + 32, y + 32]], 90, 2);
        }
      }
      for (let i = 0; i < size; i += 32) {
        rect(i, 0, 3, size, 70);
        rect(0, i, size, 3, 70);
      }
      break;
    case 'Gelo':
    case 'Geleira':
    case 'Cristal':
      rect(0, 0, size, size, 240);
      for (let i = 0; i < 10; i++) {
        poly([[r() * size, r() * size], [r() * size, r() * size]], name === 'Cristal' ? 190 : 255, 2 + r() * 3);
      }
      break;
    case 'Colmeia':
      for (let y = 0; y < size + 32; y += 28) {
        for (let x = 0; x < size + 32; x += 34) {
          const ox = x + ((Math.round(y / 28) % 2) * 17);
          strokePath(152, 3, () => {
            for (let i = 0; i < 7; i++) {
              const px = ox + Math.sin(i * 1.0472) * 16;
              const py = y + Math.cos(i * 1.0472) * 16;
              if (i === 0) g.moveTo(px, py);
              else g.lineTo(px, py);
            }
          });
        }
      }
      break;
    case 'Triângulos':
      for (let y = 0; y < size; y += 32) {
        for (let x = 0; x < size; x += 32) {
          g.fillStyle = gray(158 + r() * 90);
          g.beginPath();
          g.moveTo(x, y + 32);
          g.lineTo(x + 16, y);
          g.lineTo(x + 32, y + 32);
          g.closePath();
          g.fill();
        }
      }
      break;
    case 'Escamas':
      for (let y = 0; y < size + 24; y += 20) {
        for (let x = 0; x < size + 32; x += 32) {
          const ox = x + (y % 40 ? 16 : 0);
          circle(ox, y, 18, 155);
          circle(ox, y - 3, 16, 238);
        }
      }
      break;
    case 'Dragão':
      for (let y = 0; y < size + 24; y += 24) {
        for (let x = 0; x < size + 32; x += 32) {
          const ox = x + (y % 48 ? 16 : 0);
          poly([[ox - 16, y - 12], [ox, y + 12], [ox + 16, y - 12]], 132, 5);
        }
      }
      break;
    case 'Cobra':
      for (let x = 0; x < size; x += 16) {
        for (let y = 0; y < size; y += 16) {
          const ox = x + (y % 32 ? 8 : 0);
          poly([[ox, y - 7], [ox + 7, y + 4], [ox, y + 14], [ox - 7, y + 4], [ox, y - 7]], 142, 2);
        }
      }
      break;
    case 'Ondas':
      for (let y = 8; y < size; y += 24) {
        const pts: Array<[number, number]> = [];
        for (let i = 0; i <= 16; i++) pts.push([i * 8, y + Math.sin(i * 0.785) * 7]);
        poly(pts, 168, 3.5);
      }
      break;
    case 'Espiral': {
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < 100; i++) {
        pts.push([64 + Math.cos(i * 0.3) * i * 0.56, 64 + Math.sin(i * 0.3) * i * 0.56]);
      }
      poly(pts, 155, 5);
      break;
    }
    case 'Anéis':
      for (let i = 8; i < 62; i += 11) strokePath(158, 3.5, () => g.arc(64, 64, i, 0, Math.PI * 2));
      break;
    case 'Degraus':
      for (let i = 0; i < 64; i += 12) rect(i, i, size - i * 2, size - i * 2, 130 + i * 2.1);
      break;
    case 'Grade':
      for (let i = 8; i < size; i += 24) {
        rect(i, 0, 5, size, 125);
        rect(0, i, size, 5, 148);
      }
      break;
    case 'Persiana':
      for (let y = 0; y < size; y += 16) {
        rect(0, y, size, 10, 244);
        rect(0, y + 10, size, 6, 142);
      }
      break;
    case 'Corações':
      for (const [x, y] of [[32, 36], [96, 100]]) {
        circle(x - 10, y, 12, 158);
        circle(x + 10, y, 12, 158);
        g.fillStyle = gray(158);
        g.beginPath();
        g.moveTo(x - 22, y + 4);
        g.lineTo(x, y + 28);
        g.lineTo(x + 22, y + 4);
        g.closePath();
        g.fill();
      }
      break;
    case 'Estrelas':
      for (const [x, y] of [[32, 32], [96, 96], [96, 28], [28, 96]]) {
        const pts: Array<[number, number]> = [];
        for (let i = 0; i < 6; i++) pts.push([x + Math.sin(i * 2.513) * 16, y - Math.cos(i * 2.513) * 16]);
        poly(pts, 148, 3);
      }
      break;
    case 'Camuflagem':
      for (let i = 0; i < 32; i++) circle(r() * size, r() * size, 10 + r() * 16, 118 + Math.floor(r() * 3) * 48);
      break;
    case 'Teia':
      for (let i = 0; i < 8; i++) {
        poly([[64, 64], [64 + 64 * Math.cos(i * 0.785), 64 + 64 * Math.sin(i * 0.785)]], 140, 2);
      }
      for (let q = 14; q < 60; q += 14) {
        const pts: Array<[number, number]> = [];
        for (let i = 0; i <= 8; i++) pts.push([64 + q * Math.cos(i * 0.785), 64 + q * Math.sin(i * 0.785)]);
        poly(pts, 150, 2);
      }
      break;
    case 'Bolhas':
      for (let i = 0; i < 20; i++) {
        const x = r() * size;
        const y = r() * size;
        const q = 6 + r() * 14;
        circle(x, y, q, 162);
        circle(x, y, q - 2.5, 240);
        circle(x - q / 3, y - q / 3, q / 5, 255);
      }
      break;
    case 'Chevron':
      for (let y = 0; y < size + 32; y += 32) {
        poly([[0, y], [32, y - 16], [64, y], [96, y - 16], [128, y]], 158, 7);
      }
      break;
    case 'Labirinto':
      for (let x = 0; x < size; x += 16) {
        for (let y = 0; y < size; y += 16) {
          if (r() > 0.5) rect(x, y, 16, 4, 140);
          else rect(x, y, 4, 16, 140);
        }
      }
      break;
    case 'Carbono':
    case 'Carbono fino': {
      const step = name === 'Carbono' ? 16 : 8;
      for (let x = 0; x < size; x += step) {
        for (let y = 0; y < size; y += step) {
          rect(x, y, step, step, (x + y) % (step * 2) ? 132 : 185);
          rect(x + 1, y + 1, step - 2, step / 2, (x + y) % (step * 2) ? 158 : 210);
        }
      }
      break;
    }
    case 'Circuito':
      for (let i = 0; i < 14; i++) {
        const x = Math.floor(r() * 8) * 16;
        const y = Math.floor(r() * 8) * 16;
        poly([[x, y], [x + 28, y], [x + 42, y + 14]], 142, 3);
        circle(x, y, 5, 118);
      }
      break;
    case 'Chip':
      rect(0, 0, size, size, 128);
      for (let i = 16; i < size; i += 20) {
        rect(i, 8, 5, size - 16, 218);
        rect(8, i, size - 16, 5, 218);
      }
      rect(32, 32, 64, 64, 92);
      rect(44, 44, 40, 40, 188);
      break;
    case 'Pixel':
      for (let y = 0; y < size; y += 16) {
        for (let x = 0; x < size; x += 16) rect(x, y, 16, 16, 165 + r() * 85);
      }
      break;
    case 'Painel solar':
      rect(0, 0, size, size, 152);
      for (let i = 0; i < size; i += 32) {
        rect(i, 0, 3, size, 240);
        rect(0, i, size, 3, 240);
      }
      break;
    case 'Neon':
      rect(0, 0, size, size, 200);
      g.strokeStyle = '#ffffff';
      g.lineWidth = 10;
      g.strokeRect(18, 18, 92, 92);
      break;
    case 'Led matriz':
      rect(0, 0, size, size, 120);
      for (let x = 10; x < size; x += 18) {
        for (let y = 10; y < size; y += 18) {
          circle(x, y, 6, r() > 0.2 ? 250 : 140);
        }
      }
      break;
    case 'Lava':
      rect(0, 0, size, size, 165);
      noise(100, 205, 255, 14);
      break;
    case 'Magma':
      rect(0, 0, size, size, 118);
      for (let i = 0; i < 12; i++) {
        poly([[r() * size, r() * size], [r() * size, r() * size]], 252, 2 + r() * 4);
      }
      break;
    case 'Lanterna':
      rect(0, 0, size, size, 255);
      g.strokeStyle = gray(195);
      g.lineWidth = 8;
      g.strokeRect(4, 4, size - 8, size - 8);
      break;
    case 'Galáxia':
      rect(0, 0, size, size, 112);
      for (let i = 0; i < 80; i++) circle(r() * size, r() * size, 1 + r() * 2.5, 255);
      break;
    case 'Estrelado':
      rect(0, 0, size, size, 108);
      for (let i = 0; i < 42; i++) {
        const x = r() * size;
        const y = r() * size;
        const q = 2 + r() * 4;
        rect(x - q, y, q * 2 + 1, 2, 255);
        rect(x, y - q, 2, q * 2 + 1, 255);
      }
      break;
    case 'Tecido':
      for (let i = 0; i < size; i += 8) {
        rect(i, 0, 4, size, 218);
        rect(0, i, size, 4, 178, 0.55);
      }
      break;
    case 'Jeans':
      noise(700, 190, 232, 3);
      for (let i = -size; i < size * 2; i += 8) poly([[i, 0], [i + size, size]], 235, 2);
      break;
    case 'Couro':
      noise(480, 195, 238, 4);
      for (let i = 0; i < 36; i++) poly([[r() * size, r() * size], [r() * size, r() * size]], 205, 1);
      break;
    case 'Cesta':
      for (let y = 0; y < size; y += 32) {
        for (let x = 0; x < size; x += 32) {
          for (let i = 4; i < 32; i += 9) {
            if ((x + y) % 64) rect(x + i, y, 5, 32, 172);
            else rect(x, y + i, 32, 5, 172);
          }
        }
      }
      break;
    case 'Tela':
      rect(0, 0, size, size, 238);
      for (let i = 0; i < size; i += 8) {
        rect(i, 0, 2, size, 152);
        rect(0, i, size, 2, 152);
      }
      break;
    case 'Papelão':
      noise(280, 200, 230, 3);
      for (let x = 0; x < size; x += 12) {
        rect(x, 0, 4, size, 172);
        rect(x + 4, 0, 2, size, 238);
      }
      break;
    case 'Tartan':
      rect(0, 0, size, size, 218);
      for (let i = 0; i < size; i += 48) {
        rect(i, 0, 16, size, 145, 0.5);
        rect(0, i, size, 16, 145, 0.5);
        rect(i + 24, 0, 4, size, 255, 0.7);
        rect(0, i + 24, size, 4, 255, 0.7);
      }
      break;
    case 'Terrazzo':
      rect(0, 0, size, size, 240);
      for (let i = 0; i < 42; i++) {
        circle(r() * size, r() * size, 3 + r() * 6, 118 + r() * 110);
      }
      break;
    case 'Veludo':
      rect(0, 0, size, size, 200);
      noise(600, 175, 222, 2);
      break;
    case 'Seda':
      for (let y = 0; y < size; y += 2) {
        const v = 228 + Math.sin(y * 0.14) * 20;
        rect(0, y, size, 2, v);
      }
      break;
    case 'Linho':
      rect(0, 0, size, size, 232);
      for (let i = 0; i < size; i += 6) {
        rect(i, 0, 2, size, 198, 0.5);
        rect(0, i, size, 2, 188, 0.5);
      }
      break;
    case 'Camurça':
      noise(900, 190, 228, 3);
      break;
    case 'Tapete':
      rect(0, 0, size, size, 205);
      for (let y = 0; y < size; y += 8) {
        for (let x = 0; x < size; x += 8) {
          rect(x, y, 6, 6, (x + y) % 16 === 0 ? 175 : 230);
        }
      }
      break;
    case 'Tweed':
      rect(0, 0, size, size, 196);
      for (let i = 0; i < size; i += 8) {
        poly([[i, 0], [i + 8, 8], [i, 16]], 240, 2);
        poly([[i, 16], [i + 8, 24], [i, 32]], 150, 2);
        rect(i, 0, 1, size, 220, 0.45);
      }
      break;
    case 'Sisal':
      for (let y = 0; y < size; y += 6) rect(0, y, size, 4, y % 12 ? 195 : 228);
      for (let x = 0; x < size; x += 16) rect(x, 0, 2, size, 160, 0.6);
      break;
    case 'Rattan':
      rect(0, 0, size, size, 182);
      for (let y = 0; y < size; y += 16) {
        for (let x = 0; x < size; x += 16) {
          rect(x + 2, y + 2, 12, 5, 228);
          rect(x + 2, y + 9, 12, 5, 196);
        }
      }
      break;
    case 'Tijolo branco':
      rect(0, 0, size, size, 245);
      for (let row = 0; row < 4; row++) {
        const y = row * 32;
        rect(0, y, size, 3, 195);
        const off = (row % 2) * 32;
        rect(off + 16, y, 3, 32, 195);
        rect((off + 80) % size, y, 3, 32, 195);
      }
      break;
    case 'Madeira escura':
    case 'Madeira clara':
    case 'Cedro':
    case 'Carvalho':
    case 'Mogno':
      rect(0, 0, size, size, name === 'Madeira clara' ? 238 : name === 'Mogno' ? 196 : 214);
      for (let y = 0; y < size; y += 5) {
        strokePath(162 + r() * 68, 2.5, () => {
          g.moveTo(0, y);
          g.bezierCurveTo(40, y + r() * 8 - 4, 88, y + r() * 8 - 4, size, y);
        });
      }
      break;
    case 'Mármore preto':
    case 'Mármore verde':
    case 'Mármore rosa':
      rect(0, 0, size, size, 225);
      for (let i = 0; i < 8; i++) {
        poly([[r() * size, 0], [r() * size, size * 0.5], [r() * size, size]], 252, 1.5 + r() * 2.5);
        poly([[0, r() * size], [size * 0.5, r() * size], [size, r() * size]], 165, 1);
      }
      break;
    case 'Ardósia':
      noise(420, 170, 228, 8);
      for (let y = 0; y < size; y += 32) rect(0, y, size, 2, 138);
      break;
    case 'Terracota':
      noise(350, 200, 240, 4);
      for (let y = 0; y < size; y += 32) {
        rect(0, y, size, 2, 160);
        rect((y % 64) + 32, y, 2, 32, 160);
      }
      break;
    case 'Gesso':
      rect(0, 0, size, size, 244);
      noise(180, 232, 252, 5);
      break;
    case 'Reboco':
      noise(520, 205, 246, 5);
      break;
    case 'Calçada':
      rect(0, 0, size, size, 170);
      for (let y = 0; y < size; y += 32) {
        for (let x = 0; x < size; x += 32) {
          rect(x + 2, y + 2, 28, 28, 208 + r() * 34);
        }
      }
      break;
    case 'Piso madeira':
      for (let y = 0; y < size; y += 16) {
        rect(0, y, size, 15, 202 + r() * 44);
        rect(0, y + 15, size, 1, 138);
        rect(((y * 3) % 96) + 16, y, 2, 16, 148);
      }
      break;
    case 'Piso pedra':
      rect(0, 0, size, size, 152);
      for (let y = 0; y < size; y += 42) {
        for (let x = 0; x < size; x += 42) {
          rect(x + 3, y + 3, 36, 36, 196 + r() * 42);
        }
      }
      break;
    case 'Espelho':
    case 'Cromo':
    case 'Titânio':
    case 'Prata':
    case 'Latão':
    case 'Ouro rosa':
    case 'Aço inox':
      rect(0, 0, size, size, 242);
      for (let y = 0; y < size; y += 4) rect(0, y, size, 2, 224 + r() * 28, 0.35);
      strokePath(255, 8, () => {
        g.moveTo(8, 88);
        g.lineTo(88, 8);
      });
      break;
    case 'Ferro fundido':
      noise(650, 150, 205, 3);
      break;
    case 'Vidro azul':
    case 'Vidro verde':
    case 'Vidro âmbar':
    case 'Vidro fosco':
      rect(0, 0, size, size, 238);
      if (name === 'Vidro fosco') noise(360, 222, 248, 4);
      strokePath(255, 10, () => {
        g.moveTo(14, 78);
        g.lineTo(78, 14);
      });
      g.strokeStyle = gray(205);
      g.lineWidth = 4;
      g.strokeRect(2, 2, size - 4, size - 4);
      break;
    case 'Ônix':
    case 'Obsidiana':
      rect(0, 0, size, size, 198);
      for (let i = 0; i < 10; i++) poly([[r() * size, 0], [r() * size, size]], 245, 1.5);
      break;
    case 'Pérola':
      rect(0, 0, size, size, 242);
      for (let i = 0; i < 24; i++) circle(r() * size, r() * size, 10 + r() * 14, 255, 0.35);
      break;
    case 'Esmeralda':
    case 'Rubi':
    case 'Safira':
    case 'Ametista':
    case 'Turquesa':
      rect(0, 0, size, size, 225);
      poly([[0, 0], [size / 2, size / 2], [0, size]], 252, 2);
      poly([[size, 0], [size / 2, size / 2], [size, size]], 190, 2);
      poly([[0, 0], [size, size]], 255, 3);
      break;
    case 'Opala':
      rect(0, 0, size, size, 235);
      for (let i = 0; i < 28; i++) circle(r() * size, r() * size, 6 + r() * 12, 200 + r() * 55, 0.45);
      break;
    case 'Água clara':
    case 'Espuma':
      rect(0, 0, size, size, 226);
      for (let y = 10; y < size; y += 22) {
        poly([[0, y], [32, y + 6], [64, y - 4], [96, y + 6], [128, y]], 255, name === 'Espuma' ? 6 : 3);
      }
      break;
    case 'Lava azul':
    case 'Plasma':
    case 'Energia':
      rect(0, 0, size, size, 165);
      for (let i = 0; i < 16; i++) {
        poly([[r() * size, r() * size], [r() * size, r() * size]], 255, 3 + r() * 4);
      }
      noise(120, 210, 255, 8);
      break;
    case 'Holográfico':
    case 'Vaporwave':
      for (let y = 0; y < size; y += 8) rect(0, y, size, 8, 175 + Math.sin(y * 0.12) * 75);
      for (let i = 0; i < size; i += 32) rect(i, 0, 2, size, 255, 0.45);
      break;
    case 'Glitch':
      rect(0, 0, size, size, 195);
      for (let i = 0; i < 40; i++) rect(r() * size, r() * size, 8 + r() * 34, 4 + r() * 8, r() > 0.5 ? 255 : 120);
      break;
    case 'Art Déco':
      rect(0, 0, size, size, 195);
      for (let y = 0; y <= size; y += 32) {
        for (let x = 0; x <= size; x += 32) {
          strokePath(252, 2.5, () => g.arc(x, y, 22, Math.PI, 0));
          strokePath(252, 2, () => g.arc(x, y, 13, Math.PI, 0));
        }
      }
      break;
    case 'Grego':
      rect(0, 0, size, size, 232);
      for (let x = 0; x < size; x += 32) {
        poly([[x + 4, 28], [x + 4, 4], [x + 28, 4], [x + 28, 24], [x + 12, 24], [x + 12, 12], [x + 20, 12]], 135, 3);
        poly([[x + 4, 92], [x + 4, 68], [x + 28, 68], [x + 28, 88], [x + 12, 88], [x + 12, 76], [x + 20, 76]], 135, 3);
      }
      break;
    case 'Damasco':
      rect(0, 0, size, size, 212);
      for (let y = 32; y < size; y += 64) {
        for (let x = 32; x < size; x += 64) {
          circle(x, y, 18, 248);
          circle(x, y, 10, 180);
          circle(x, y - 20, 6, 248);
          circle(x, y + 20, 6, 248);
        }
      }
      break;
    case 'Paisley':
      rect(0, 0, size, size, 218);
      for (let i = 0; i < 10; i++) {
        const x = r() * size;
        const y = r() * size;
        circle(x, y, 12, 250);
        circle(x + 6, y - 8, 7, 165);
      }
      break;
    case 'Palhinha':
      rect(0, 0, size, size, 178);
      for (let y = 0; y < size; y += 16) {
        for (let x = 0; x < size; x += 16) {
          rect(x + 2, y + 2, 12, 12, 232);
          circle(x + 8, y + 8, 3, 145);
        }
      }
      break;
    case 'Papel parede':
      rect(0, 0, size, size, 238);
      for (let x = 0; x < size; x += 16) rect(x, 0, 5, size, 210);
      break;
    case 'Giz':
      rect(0, 0, size, size, 230);
      noise(700, 200, 255, 2);
      break;
    case 'Cyber':
      rect(0, 0, size, size, 118);
      for (let i = 0; i < size; i += 24) {
        rect(i, 0, 2, size, 250);
        rect(0, i, size, 2, 250);
      }
      rect(24, 24, 24, 24, 235);
      rect(72, 72, 24, 24, 235);
      break;
    case 'Matriz':
      rect(0, 0, size, size, 110);
      for (let x = 4; x < size; x += 12) {
        for (let y = 0; y < size; y += 10) {
          if (r() > 0.35) rect(x, y, 4, 6, 170 + r() * 85);
        }
      }
      break;
    case 'Acrílico':
      rect(0, 0, size, size, 250);
      break;
    case 'Cimento queimado':
      noise(580, 178, 224, 10);
      noise(350, 192, 236, 4);
      break;
    default:
      rect(0, 0, size, size, 242);
      break;
  }

  canvasCache.set(index, c);
  return c;
}

export function getColorTexture(index: number): THREE.CanvasTexture {
  const existing = textureCache.get(index);
  if (existing) return existing;
  const tex = new THREE.CanvasTexture(renderTextureCanvas(index));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  textureCache.set(index, tex);
  return tex;
}

export function getBumpTexture(index: number): THREE.CanvasTexture {
  const existing = bumpCache.get(index);
  if (existing) return existing;
  const tex = new THREE.CanvasTexture(renderTextureCanvas(index));
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  bumpCache.set(index, tex);
  return tex;
}

export function getTextureDataUrl(index: number): string {
  const existing = dataUrlCache.get(index);
  if (existing) return existing;
  const url = renderTextureCanvas(index).toDataURL('image/png');
  dataUrlCache.set(index, url);
  return url;
}

export function getBlockMaterial(
  color: string,
  texIndex: number,
  bumpScale: number,
  envMapIntensity: number
): THREE.MeshStandardMaterial {
  const key = `${color}_${texIndex}`;
  const cached = materialCache.get(key);
  if (cached) {
    cached.bumpScale = bumpScale;
    cached.envMapIntensity = TEXTURES[texIndex]?.metalness > 0.5 ? envMapIntensity * 1.45 : envMapIntensity;
    return cached;
  }

  const def = TEXTURES[texIndex] ?? TEXTURES[0];
  const colorMap = getColorTexture(texIndex);
  const bumpMap = getBumpTexture(texIndex);

  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    map: colorMap,
    bumpMap,
    bumpScale,
    roughness: def.roughness,
    metalness: def.metalness,
    transparent: Boolean(def.transparent),
    opacity: def.opacity ?? 1,
    depthWrite: !def.transparent,
    emissive: def.emissive ? new THREE.Color(color) : new THREE.Color(0x000000),
    emissiveIntensity: def.emissive ? def.emissiveIntensity ?? 0.55 : 0,
    envMapIntensity: def.metalness > 0.5 ? envMapIntensity * 1.45 : envMapIntensity,
  });

  materialCache.set(key, mat);
  return mat;
}

export function updateAllMaterialEnvironment(
  bumpScale: number,
  envMapIntensity: number,
  specularGloss = 0
): void {
  const gloss = Math.max(0, Math.min(1, specularGloss));
  materialCache.forEach((mat, key) => {
    const tIdx = Number(key.split('_')[1] ?? 0);
    const def = TEXTURES[tIdx] ?? TEXTURES[0];
    mat.bumpScale = bumpScale;
    mat.envMapIntensity = def.metalness > 0.5 ? envMapIntensity * 1.45 : envMapIntensity;
    if (!def.emissive && !def.transparent) {
      mat.roughness = Math.max(0.06, def.roughness * (1 - gloss * 0.52));
    }
  });
}

export function disposeAllTextureResources(): void {
  textureCache.forEach((t) => t.dispose());
  bumpCache.forEach((t) => t.dispose());
  materialCache.forEach((m) => m.dispose());
  textureCache.clear();
  bumpCache.clear();
  materialCache.clear();
}
