// Where makeup goes on her face (BUST.zones, bust units, made by salon-build.py): the shape a paint layer keeps to,
// and the dashed outline that shows a child where to paint while that makeup is being put on.
//   lids:   eyeshadow, on the closed lid (from under the brow to the line of her shut lashes)
//   cheeks: blush, a soft oval on each cheek that fades out at its edge
//   lips:   lipstick and gloss (the lip mask; the zone is only its outline)
import { el } from '../core.js';
import { BUST } from './manifest.js';

const Z = () => BUST.zones || {};

/** The box a zone's paint layer covers. */
export function zoneBox(name) {
  const z = Z()[name];
  if (!z) return null;
  if (z.box) { const [x, y, w, h] = z.box; return { x, y, w, h }; }
  if (z.ovals) {
    const x0 = Math.min(...z.ovals.map(([cx, , rx]) => cx - rx)), x1 = Math.max(...z.ovals.map(([cx, , rx]) => cx + rx));
    const y0 = Math.min(...z.ovals.map(([, cy, , ry]) => cy - ry)), y1 = Math.max(...z.ovals.map(([, cy, , ry]) => cy + ry));
    return { x: Math.floor(x0), y: Math.floor(y0), w: Math.ceil(x1 - x0), h: Math.ceil(y1 - y0) };
  }
  return null;
}

/** A zone's mask for a paint layer over `box` at `res` canvas pixels a unit. Ovals fade to nothing at their edge. */
export function zoneMask(name, box, res) {
  const z = Z()[name], c = document.createElement('canvas');
  c.width = Math.ceil(box.w * res); c.height = Math.ceil(box.h * res);
  const g = c.getContext('2d');
  if (z.d) {
    g.setTransform(res, 0, 0, res, -box.x * res, -box.y * res);
    g.fillStyle = '#fff';
    g.fill(new Path2D(z.d));
  }
  for (const [cx, cy, rx, ry] of z.ovals || []) {
    g.setTransform(rx * res, 0, 0, ry * res, (cx - box.x) * res, (cy - box.y) * res);
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    r.addColorStop(0, '#fff'); r.addColorStop(0.5, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill();
  }
  return c;
}

/** The outline of a zone as SVG shapes (bust units). */
function shapes(name) {
  const z = Z()[name];
  if (!z) return '';
  return (z.d ? `<path d="${z.d}"/>` : '') + (z.ovals || []).map(([cx, cy, rx, ry]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`).join('');
}

/**
 * Show where to paint: a dashed outline of the zone(s) on her face, its dashes slowly marching. Returns a function
 * that takes it away. Shown above her makeup and under her hair.
 */
export function showZone(rig, names) {
  const list = [].concat(names).map(shapes).join('');
  if (!list) return () => {};
  const [W, H] = rig.def.size;
  const node = rig.add('face', el('div', {
    class: 'sl-zone',
    html: `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><g class="sl-zone-under">${list}</g><g class="sl-zone-dash">${list}</g></svg>`,
  }));
  node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
  return () => { node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).finished.then(() => node.remove(), () => node.remove()); };
}
