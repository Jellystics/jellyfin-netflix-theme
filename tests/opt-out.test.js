// Jellyfin's "Disable server-provided custom CSS code" setting must be respected.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { loadTheme, fakeApi } = require('./dom.js');

const HOME = '<div class="skinHeader"><div class="headerLeft"></div></div>' +
  '<div class="page" id="indexPage"><div id="homeTab"><div class="sections"><div class="verticalSection"></div></div></div></div>';
const LATEST = [{ Id: 'a', Type: 'Movie', BackdropImageTags: ['t'] }];
const OFF = { 'u1-disableCustomCss': 'true' };

async function home(storage) {
  const env = loadTheme({ html: HOME, api: fakeApi({ latest: LATEST }), storage, scriptSrc: 'http://x/netflix.js' });
  await env.mutate();
  env.added = () => ['#nf-theme-css', '#nf-hero', '.nf-nav'].filter((s) => env.document.querySelector(s));
  return env;
}

test('by default the theme loads its stylesheet, hero and navigation', async () => {
  const env = await home({});
  assert.deepStrictEqual(env.added(), ['#nf-theme-css', '#nf-hero', '.nf-nav']);
});

test('a user who disabled server CSS gets no theme at all', async () => {
  const env = await home(OFF);
  assert.deepStrictEqual(env.added(), []);
});

test('turning the setting on removes the theme without reloading', async () => {
  const storage = {};
  const env = await home(storage);
  Object.assign(storage, OFF);
  await env.mutate();
  assert.deepStrictEqual(env.added(), []);
  delete storage['u1-disableCustomCss'];
  await env.mutate();
  assert.ok(env.added().includes('#nf-theme-css'), 'stylesheet not restored');
});

test('the theme loaded from the user\'s own custom CSS stays', async () => {
  const env = loadTheme({ html: HOME, api: fakeApi({ latest: LATEST }), storage: { ...OFF } });
  env.document.cssVars['--nf-red'] = '#e50914';
  await env.mutate();
  assert.ok(env.document.querySelector('#nf-hero'));
});

test('the setting of another user does not apply', async () => {
  const env = await home({ 'u2-disableCustomCss': 'true' });
  assert.ok(env.added().includes('#nf-theme-css'));
});
