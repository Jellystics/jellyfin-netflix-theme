// The home page carousel.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadTheme, fakeApi } = require('./dom.js');

const HOME = '<div class="page" id="indexPage"><div id="homeTab"><div class="sections">' +
  '<div class="verticalSection"></div></div></div></div>';
const LATEST = ['a', 'b'].map((Id) => ({ Id, Type: 'Movie', Name: Id, BackdropImageTags: ['t'] }));

test('the carousel does not move away from a focused button', async () => {
  const env = loadTheme({ html: HOME, api: fakeApi({ latest: LATEST }) });
  await env.mutate();
  const slides = env.document.querySelectorAll('#nf-hero .nf-slide');
  const button = slides[0].querySelector('.nf-btn-play');

  button.dispatch('focusin');
  env.tick();
  assert.ok(slides[0].classList.contains('nf-active'), 'slide changed under the focus');

  button.dispatch('focusout');
  env.tick();
  assert.ok(slides[1].classList.contains('nf-active'));
});

// opacity: 0 alone leaves the buttons of the other slides focusable.
test('inactive slides are removed from keyboard navigation', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'hero.css'), 'utf8');
  assert.match(css, /#nf-hero \.nf-slide \{[^}]*visibility: hidden/);
  assert.match(css, /#nf-hero \.nf-slide\.nf-active \{[^}]*visibility: visible/);
});
