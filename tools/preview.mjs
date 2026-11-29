// Dev-only contact sheets for inspecting generated pixel art.
import { Raster } from './png.mjs';
import { makePlayerSheet, makePipSheet } from './art/chars.mjs';
import {
  makeTerminal,
  makeDoorV,
  makeDoorH,
  makeTank,
  makeCore,
  makeSave,
  makeWidescreen,
  makeShelf,
} from './art/props.mjs';

const OUT = new URL('../tmp/', import.meta.url).pathname;
import { mkdirSync } from 'node:fs';
mkdirSync(OUT, { recursive: true });

makePlayerSheet().scaled(5).write(`${OUT}player_5x.png`);
makePipSheet().scaled(6).write(`${OUT}pip_6x.png`);

function propPreview(name, frames, factor = 4) {
  Raster.sheet(frames).scaled(factor).write(`${OUT}${name}_${factor}x.png`);
}
propPreview('terminal', makeTerminal(), 5);
propPreview('doorv', makeDoorV(), 5);
propPreview('doorh', makeDoorH(), 5);
propPreview('tank', makeTank(), 4);
propPreview('core', makeCore(), 3);
propPreview('save', makeSave(), 5);
propPreview('widescreen', makeWidescreen(), 3);
propPreview('shelf', makeShelf(), 4);
console.log('previews written to tmp/');
