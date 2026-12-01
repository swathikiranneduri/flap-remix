import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (name) => readFileSync(resolve(root, name), 'utf8');
const html = read('index.html');
const game = read('game.js');
const sounds = read('library.js');

test('every statically referenced DOM ID exists', () => {
  const declared = new Set([...html.matchAll(/\\bid="([^"]+)"/g)].map((m) => m[1]));
  const generated = new Set(['manualReaction']); // game.js creates this button dynamically.
  const referenced = new Set([...game.matchAll(/\\$\\('([^']+)'\\)/g)].map((m) => m[1]));
  const missing = [...referenced].filter((id) => !declared.has(id) && !generated.has(id));
  assert.deepEqual(missing, [], 'JavaScript references missing DOM elements');
});

test('entry point loads all required scripts in dependency order', () => {
  const libraryPos = html.indexOf('src="library.js"');
  const gamePos = html.indexOf('src="game.js"');
  assert.ok(libraryPos >= 0 && gamePos > libraryPos, 'sound library must load before the game');
});

test('default game assets exist', () => {
  for (const path of ['assets/character.png', 'assets/intro.mp4']) {
    assert.ok(existsSync(resolve(root, path)), `missing default asset: ${path}`);
  }
});

test('sound library is present and exports SOUND_LIBRARY', () => {
  assert.match(sounds, /SOUND_LIBRARY/);
  assert.ok(sounds.length > 100, 'sound catalog should not be empty');
});

test('app includes accessible names for major game controls', () => {
  assert.match(html, /id="muteAll"[^>]*aria-label=/);
  assert.match(html, /id="resetButton"[^>]*aria-label=/);
  assert.match(html, /id="introOverlay"[^>]*role="dialog"/);
});
