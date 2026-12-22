// The episode list of series, season and episode pages.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { loadTheme, fakeApi } = require('./dom.js');

const DETAILS = '<div class="page" id="itemDetailPage">' +
  '<div class="detailPagePrimaryContent"><div class="detailSection"></div></div></div>';
const EPISODES = [
  { Id: 'e1', IndexNumber: 1, Name: 'One', RunTimeTicks: 1000, UserData: { PlaybackPositionTicks: 0 } },
  { Id: 'e2', IndexNumber: 2, Name: 'Two', RunTimeTicks: 1000 },
];
const SEASONS = [{ Id: 'a', Name: 'Season 1', IndexNumber: 1 }, { Id: 'b', Name: 'Season 2', IndexNumber: 2 }];

async function series({ episodes = EPISODES, fail = false } = {}) {
  const api = fakeApi({ items: { s: { Id: 's', Type: 'Series' } }, seasons: SEASONS, episodes });
  const getEpisodes = api.getEpisodes;
  api.failing = fail;
  api.getEpisodes = (...args) => (api.failing ? Promise.reject(new Error('down')) : getEpisodes(...args));
  const env = loadTheme({ html: DETAILS, hash: '#/details?id=s', api });
  await env.mutate();
  env.page = env.document.querySelector('#itemDetailPage');
  env.api = api;
  return env;
}

const hidesNative = (env) => env.page.classList.contains('nf-has-episodes');
const titles = (env) => env.page.querySelectorAll('.nf-ep-title').map((el) => el.textContent);

test('the native list is hidden once ours is filled', async () => {
  const env = await series();
  assert.deepStrictEqual(titles(env), ['One', 'Two']);
  assert.ok(hidesNative(env));
  assert.strictEqual(env.page.querySelector('.nf-episodes').style.display, '');
});

test('when the episodes cannot be loaded, the native list stays', async () => {
  const env = await series({ fail: true });
  assert.ok(!hidesNative(env), 'native list hidden with nothing to replace it');
  assert.strictEqual(env.page.querySelector('.nf-episodes'), null);
  await env.mutate();
  assert.strictEqual(env.page.querySelector('.nf-episodes'), null);
});

test('an empty answer leaves the native list', async () => {
  const env = await series({ episodes: [] });
  assert.ok(!hidesNative(env));
  assert.strictEqual(env.page.querySelector('.nf-episodes'), null);
});

test('a season that fails to load leaves the previous one listed and selected', async () => {
  const env = await series();
  const select = env.page.querySelector('.nf-season-select');
  env.api.failing = true;
  select.value = 'b';
  select.dispatch('change');
  await env.settle();
  assert.strictEqual(select.value, 'a');
  assert.deepStrictEqual(titles(env), ['One', 'Two']);
});

test('coming back to a kept view refreshes the list', async () => {
  const env = await series();
  env.api.episodes = [{ ...EPISODES[0], UserData: { PlaybackPositionTicks: 500 } }];
  env.page.dispatch('viewshow', { detail: { isRestored: true } });
  await env.settle();
  assert.strictEqual(env.page.querySelector('.nf-ep-progress b').getAttribute('style'), 'width:50%');
});

test('a failed list is tried again when the view is restored', async () => {
  const env = await series({ fail: true });
  env.api.failing = false;
  env.page.dispatch('viewshow', { detail: { isRestored: true } });
  await env.mutate();
  assert.deepStrictEqual(titles(env), ['One', 'Two']);
});
