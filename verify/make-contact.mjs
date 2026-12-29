import sharp from 'file:///C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp/dist/index.cjs';
import { mkdirSync } from 'node:fs';
mkdirSync('../verify', { recursive: true });
const root = 'screenshots';
await sharp(`${root}/1-cover.png`).resize(768, 480, { fit: 'fill' }).jpeg({ quality: 82 }).toFile('../verify/contact-sheet-sim.png');
const cells = await Promise.all(['1-cover.png', '2-measure.png', '3-halls-cup.png', '4-puzzle-replay.png'].map(file =>
  sharp(`${root}/${file}`).resize(240, 150, { fit: 'fill' }).jpeg({ quality: 74 }).toBuffer()));
const blank = sharp({ create: { width: 768, height: 630, channels: 3, background: '#111726' } });
const composites = [{ input: await sharp(`${root}/1-cover.png`).resize(768, 480).jpeg({ quality: 82 }).toBuffer(), left: 0, top: 0 }];
for (let i = 0; i < cells.length - 1; i++) composites.push({ input: cells[i + 1], left: i * 256, top: 480 });
await blank.composite(composites).jpeg({ quality: 82 }).toFile('../verify/contact-sheet-sim.png');
await sharp(`${root}/1-cover.png`).resize(253, 158, { fit: 'fill' }).png({ compressionLevel: 9 }).toFile('../verify/cover-thumb-253x158.png');
await sharp(`${root}/1-cover.png`).resize(160, 100, { fit: 'fill' }).png({ compressionLevel: 9 }).toFile('../verify/cover-thumb-160.png');
