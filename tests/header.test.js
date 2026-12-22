// Header rules that must hold on every screen size.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'header.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

// Only the home page may hide the native tabs: the nav replaces Home and Favorites there. Elsewhere they are the only
// way to Genres, Collections...
test('library tabs are never hidden outside the home page', () => {
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selector, body]) => /\.headerTabs\s*$/.test(selector.trim()) && /display:\s*none/.test(body));
  assert.deepStrictEqual(rules.map(([, selector]) => selector.trim()),
    ['body:has(#indexPage:not(.hide)) .skinHeader:not(.osdHeader) .headerTabs']);
});
