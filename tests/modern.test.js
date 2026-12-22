// Jellyfin 12 "modern" layout: the legacy header is hidden and a MUI app bar replaces it.
// The markup below follows jellyfin-web v12.4 (components/toolbar, apps/modern/components/AppToolbar).
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadTheme, fakeApi } = require('./dom.js');

const LEGACY_HEADER = '<div style="display:none"><div class="skinHeader"><div class="headerLeft"></div></div></div>';
const APP_BAR = '<header class="MuiAppBar-root"><div class="MuiToolbar-root"><div class="MuiStack-root">' +
  '<a class="MuiButton-root" href="#/">Server</a>' +
  '<a class="MuiButton-root" href="#/home?tab=1">Favorites</a>' +
  '<a class="MuiButton-root" href="#/movies?topParentId=m">Movies</a>' +
  '</div></div></header>';

const start = async (html, hash = '#/home') => {
  const env = loadTheme({ html, hash, api: fakeApi() });
  await env.mutate();
  return env;
};

test('a Home tab is added to the app bar, once', async () => {
  const env = await start(LEGACY_HEADER + APP_BAR);
  await env.mutate();
  const tabs = env.document.querySelectorAll('.MuiStack-root .nf-home-tab');
  assert.strictEqual(tabs.length, 1);
  assert.strictEqual(tabs[0].getAttribute('href'), '#/home');
  assert.strictEqual(tabs[0].textContent, 'Home');
  assert.ok(tabs[0].classList.contains('nf-nav-active'));
  assert.strictEqual(env.document.querySelector('.headerLeft .nf-nav'), null, 'nav also added to the hidden header');
});

test('the Home tab is only active on the home page', async () => {
  const env = await start(APP_BAR);
  env.window.location.hash = '#/home?tab=1';
  await env.mutate();
  assert.ok(!env.document.querySelector('.nf-home-tab').classList.contains('nf-nav-active'));
});

test('the dashboard app bar is left alone', async () => {
  const env = loadTheme({ html: '', api: fakeApi() });
  env.document.body.classList.add('dashboardDocument');
  env.document.body.innerHTML = APP_BAR;
  await env.mutate();
  assert.strictEqual(env.document.querySelector('.nf-home-tab'), null);
});

test('without the server link (narrow screens) nothing is added', async () => {
  const env = await start('<header class="MuiAppBar-root"><div class="MuiToolbar-root"></div></header>');
  assert.strictEqual(env.document.querySelector('.nf-nav'), null);
});

test('the legacy layout keeps its own navigation', async () => {
  const env = await start('<div class="skinHeader"><div class="headerLeft"></div></div>');
  assert.ok(env.document.querySelector('.headerLeft .nf-nav'));
  assert.strictEqual(env.document.querySelector('.nf-home-tab'), null);
});

test('the modern stylesheet is loaded and relies on no generated class name', () => {
  const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  assert.match(read('netflix.css'), /@import url\('css\/modern\.css'\);/);
  const rules = read('css/modern.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(rules, /\.css-[a-z0-9]+|\.jss\d+/);
});
