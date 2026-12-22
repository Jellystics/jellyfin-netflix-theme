// Playing from the hero or the episode list must use the current resume position.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { loadTheme, fakeApi } = require('./dom.js');

const HOME = '<div class="page" id="indexPage"><div id="homeTab"><div class="sections">' +
  '<div class="verticalSection"><div class="itemsContainer"></div></div></div></div></div>';
const movie = (ticks) => ({ Id: 'm1', ServerId: 's1', Type: 'Movie', MediaType: 'Video', Name: 'Film',
  BackdropImageTags: ['b'], UserData: { PlaybackPositionTicks: ticks } });

async function home(ticksWhenBuilt) {
  const api = fakeApi({ latest: [movie(ticksWhenBuilt)], items: { m1: movie(ticksWhenBuilt) } });
  const env = loadTheme({ html: HOME, api });
  await env.mutate();
  env.playButton = env.document.querySelector('#nf-hero .nf-btn-play');
  return env;
}

const played = (env) => env.document.clicks.filter((el) => el.classList.contains('itemAction'));

test('the hero resumes from the position saved since it was built', async () => {
  const env = await home(0);
  env.window.ApiClient.items.m1 = movie(12000000000); // watched 20 minutes since
  env.playButton.click();
  await env.settle();
  assert.strictEqual(played(env).length, 1);
  assert.strictEqual(played(env)[0].dataset.action, 'resume');
  assert.strictEqual(played(env)[0].dataset.positionticks, '12000000000');
});

test('a double click starts a single playback, and playing again stays possible', async () => {
  const env = await home(0);
  env.playButton.click();
  env.playButton.click();
  await env.settle();
  assert.strictEqual(played(env).length, 1);
  env.playButton.click();
  await env.settle();
  assert.strictEqual(played(env).length, 2);
});

test('without the current position nothing is played: the details page opens', async () => {
  const env = await home(5);
  env.window.ApiClient.getItem = () => Promise.reject(new Error('offline'));
  env.playButton.click();
  await env.settle();
  assert.strictEqual(played(env).length, 0);
  assert.strictEqual(env.window.location.hash, '#/details?id=m1&serverId=s1');
});
