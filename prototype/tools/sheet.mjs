// Pictures side by side with a line of text under each, for the author or a blind reviewer:
//   node prototype/tools/sheet.mjs <out.png> <columns> <cell width> <cell height> <picture>[=label] ...
// Each picture is fitted whole into a cell (png or jpg); without a label, its file's name. --crop x,y,w,h (before the
// pictures): that part of every picture only, to look at the same detail in each.
// Laid out by the browser the repo's tools use, so the text is real text.

import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { launch } from '../../tools/browser.js';

const args = process.argv.slice(2);
let crop = null;
if (args.includes('--crop')) crop = args.splice(args.indexOf('--crop'), 2)[1].split(',').map(Number);
const [out, columns, cellW, cellH, ...pictures] = args;
if (!pictures.length) throw new Error('usage: node prototype/tools/sheet.mjs <out.png> <columns> <cell width> <cell height> [--crop x,y,w,h] <picture>[=label] ...');
const escape = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const cells = pictures.map((p) => {
  const cut = p.indexOf('=', p.lastIndexOf('.')), path = cut < 0 ? p : p.slice(0, cut), label = cut < 0 ? basename(p) : p.slice(cut + 1);
  const url = `data:image/${/\.png$/i.test(path) ? 'png' : 'jpeg'};base64,${readFileSync(path).toString('base64')}`;
  // (a crop: the picture drawn at the scale that fits the cut into the cell, shifted so the cut lies in it)
  const picture = crop
    ? `<div style="width:${cellW}px;height:${cellH}px;overflow:hidden"><img src="${url}" style="transform-origin:0 0;transform:scale(${Math.min(cellW / crop[2], cellH / crop[3])}) translate(${-crop[0]}px,${-crop[1]}px);image-rendering:pixelated"></div>`
    : `<div style="width:${cellW}px;height:${cellH}px;background:#000 url('${url}') center/contain no-repeat"></div>`;
  return `<div>${picture}<div style="padding:3px 2px">${escape(label)}</div></div>`;
});
const html = `<body style="margin:0;background:#111;font:14px sans-serif;color:#ddd"><div style="display:grid;grid-template-columns:repeat(${columns},${cellW}px);gap:6px;padding:6px">${cells.join('')}</div></body>`;
const { browser } = await launch('hardware', () => {});
try {
  const rows = Math.ceil(cells.length / columns);
  const page = await browser.newPage({ viewport: { width: columns * (+cellW + 6) + 6, height: rows * (+cellH + 30) + 12 } });
  await page.setContent(html);
  await page.waitForTimeout(600);
  writeFileSync(out, await page.screenshot({ fullPage: true }));
  console.log('->', out);
} finally {
  await browser.close();
}
