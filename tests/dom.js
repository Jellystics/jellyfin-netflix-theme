// A small DOM stand-in (no dependencies) and a loader that runs netflix.js in it, one fresh context per test.
// It covers what the theme uses: compound selectors with [attr] and :not(), descendant and child combinators,
// simple innerHTML, events that bubble, and a manually triggered MutationObserver.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SCRIPT = fs.readFileSync(path.join(__dirname, '..', 'netflix.js'), 'utf8');
const VOID = new Set(['img', 'input', 'br', 'hr', 'meta', 'link']);
const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
const decode = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (e) => ENTITIES[e]);
const dashed = (s) => 'data-' + s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

class Text {
  constructor(data) { this.data = String(data); this.parentNode = null; }
  get textContent() { return this.data; }
}

class Element {
  constructor(tag, doc) {
    this.tagName = tag.toUpperCase();
    this.ownerDocument = doc;
    this.parentNode = null;
    this.childNodes = [];
    this.attributes = new Map();
    this.style = {};
    this.listeners = {};
    const el = this;
    this.dataset = new Proxy({}, {
      get: (_, k) => (el.attributes.has(dashed(k)) ? el.attributes.get(dashed(k)) : undefined),
      set: (_, k, v) => { el.attributes.set(dashed(k), String(v)); return true; },
      deleteProperty: (_, k) => { el.attributes.delete(dashed(k)); return true; },
    });
    const names = () => (el.attributes.get('class') || '').split(/\s+/).filter(Boolean);
    const save = (list) => el.attributes.set('class', list.join(' '));
    this.classList = {
      contains: (c) => names().includes(c),
      add: (...c) => save([...new Set([...names(), ...c])]),
      remove: (...c) => save(names().filter((n) => !c.includes(n))),
      toggle: (c, on) => {
        const want = on === undefined ? !names().includes(c) : !!on;
        if (want) el.classList.add(c); else el.classList.remove(c);
        return want;
      },
    };
  }

  getAttribute(n) { return this.attributes.has(n) ? this.attributes.get(n) : null; }
  setAttribute(n, v) { this.attributes.set(n, String(v)); }
  get children() { return this.childNodes.filter((n) => n instanceof Element); }
  get isConnected() { return this === this.ownerDocument.documentElement || !!(this.parentNode && this.parentNode.isConnected); }

  appendChild(node) { return this.insertBefore(node, null); }
  insertBefore(node, ref) {
    if (node.parentNode) node.parentNode.removeChild(node);
    const at = ref ? this.childNodes.indexOf(ref) : this.childNodes.length;
    this.childNodes.splice(at, 0, node);
    node.parentNode = this;
    return node;
  }
  removeChild(node) {
    this.childNodes.splice(this.childNodes.indexOf(node), 1);
    node.parentNode = null;
    return node;
  }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  contains(node) { for (let n = node; n; n = n.parentNode) if (n === this) return true; return false; }

  get textContent() { return this.childNodes.map((n) => n.textContent).join(''); }
  set textContent(v) {
    this.childNodes.forEach((n) => { n.parentNode = null; });
    this.childNodes = [];
    if (String(v) !== '') this.appendChild(new Text(v));
  }

  set innerHTML(html) {
    this.textContent = '';
    const stack = [this];
    const token = /<\/([a-z0-9]+)\s*>|<([a-z0-9]+)((?:\s+[^\s=/>]+(?:=(?:"[^"]*"|'[^']*'))?)*)\s*(\/?)>|([^<]+)/gi;
    let m;
    while ((m = token.exec(html))) {
      const top = stack[stack.length - 1];
      if (m[1]) { stack.pop(); continue; }
      if (m[5]) { top.appendChild(new Text(decode(m[5]))); continue; }
      const el = this.ownerDocument.createElement(m[2]);
      const attr = /([^\s=/>]+)(?:=(?:"([^"]*)"|'([^']*)'))?/g;
      let a;
      while ((a = attr.exec(m[3]))) el.setAttribute(a[1], decode(a[2] ?? a[3] ?? ''));
      top.appendChild(el);
      if (!m[4] && !VOID.has(m[2].toLowerCase())) stack.push(el);
    }
  }

  matches(selector) { return split(selector, ',').some((s) => matchComplex(this, s)); }
  closest(selector) { for (let n = this; n instanceof Element; n = n.parentNode) if (n.matches(selector)) return n; return null; }
  querySelectorAll(selector) {
    const out = [];
    const walk = (el) => el.children.forEach((c) => { if (c.matches(selector)) out.push(c); walk(c); });
    walk(this);
    return out;
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }

  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  dispatch(type, init = {}) {
    const event = { type, target: this, preventDefault() {}, ...init };
    for (let n = this; n; n = n.parentNode) (n.listeners[type] || []).forEach((fn) => fn(event));
    (this.ownerDocument.listeners[type] || []).forEach((fn) => fn(event));
  }
  click() {
    this.ownerDocument.clicks.push(this);
    this.dispatch('click');
  }
}

for (const [prop, attr] of [['className', 'class'], ['id', 'id'], ['href', 'href'], ['rel', 'rel'], ['type', 'type'], ['value', 'value']]) {
  Object.defineProperty(Element.prototype, prop, {
    get() { return this.getAttribute(attr) || ''; },
    set(v) { this.setAttribute(attr, v); },
  });
}

// Splits on a separator found outside [] and ().
function split(selector, separator) {
  const parts = [];
  let depth = 0, current = '';
  for (const c of selector.trim()) {
    if (c === '[' || c === '(') depth++;
    if (c === ']' || c === ')') depth--;
    if (c === separator && depth === 0) { if (current.trim()) parts.push(current.trim()); current = ''; }
    else current += c;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function matchComplex(el, selector) {
  const tokens = split(selector.replace(/\s*>\s*/g, ' > '), ' ');
  const test = (node, i) => {
    if (!(node instanceof Element) || !matchCompound(node, tokens[i])) return false;
    if (i === 0) return true;
    if (tokens[i - 1] === '>') return test(node.parentNode, i - 2);
    for (let p = node.parentNode; p; p = p.parentNode) if (test(p, i - 1)) return true;
    return false;
  };
  return test(el, tokens.length - 1);
}

function matchCompound(el, compound) {
  const simple = /:not\(([^)]*)\)|#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:([$^*]?)="([^"]*)")?\]|(\*)|([\w-]+)/g;
  let m, matched = 0;
  while ((m = simple.exec(compound))) {
    matched += m[0].length;
    if (m[1] !== undefined && matchCompound(el, m[1])) return false;
    if (m[2] && el.id !== m[2]) return false;
    if (m[3] && !el.classList.contains(m[3])) return false;
    if (m[4]) {
      const value = el.getAttribute(m[4]);
      if (value === null) return false;
      if (m[6] !== undefined) {
        const ok = m[5] === '$' ? value.endsWith(m[6]) : m[5] === '^' ? value.startsWith(m[6])
          : m[5] === '*' ? value.includes(m[6]) : value === m[6];
        if (!ok) return false;
      }
    }
    if (m[8] && el.tagName !== m[8].toUpperCase()) return false;
  }
  if (matched !== compound.length) throw new Error('unsupported selector: ' + compound);
  return true;
}

function createDocument() {
  const doc = {
    listeners: {}, clicks: [], readyState: 'complete', currentScript: null, cssVars: {},
    createElement: (tag) => new Element(tag, doc),
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); },
    querySelector: (s) => (doc.documentElement.matches(s) ? doc.documentElement : doc.documentElement.querySelector(s)),
    querySelectorAll: (s) => doc.documentElement.querySelectorAll(s),
    getElementById: (id) => doc.documentElement.querySelector('#' + id),
  };
  doc.documentElement = new Element('html', doc);
  doc.head = doc.createElement('head');
  doc.body = doc.createElement('body');
  doc.documentElement.appendChild(doc.head);
  doc.documentElement.appendChild(doc.body);
  doc.defaultView = { getComputedStyle: () => ({ getPropertyValue: (n) => doc.cssVars[n] || '' }) };
  return doc;
}

const settle = async () => { for (let i = 0; i < 20; i++) await new Promise((resolve) => setImmediate(resolve)); };

// Runs netflix.js against `html` (the body). The theme boots by itself, as in a browser.
function loadTheme({ html = '', hash = '#/home', api = null, storage = {}, scriptSrc = '' } = {}) {
  const document = createDocument();
  document.body.innerHTML = html;
  if (scriptSrc) document.currentScript = { src: scriptSrc };
  const frames = [];
  const observers = [];
  const timers = [];
  const window = {
    document,
    location: { hash },
    navigator: { language: 'en' },
    innerWidth: 1920,
    localStorage: { getItem: (k) => (k in storage ? storage[k] : null) },
    requestAnimationFrame: (fn) => frames.push(fn),
    setTimeout,
    setInterval: (fn) => { timers.push(fn); return timers.length; },
    clearInterval: () => {},
    MutationObserver: class { constructor(fn) { observers.push(fn); } observe() {} },
  };
  window.window = window;
  if (api) window.ApiClient = api;
  vm.createContext(window);
  vm.runInContext(SCRIPT, window);

  // What the observer and the next animation frame would do in a browser.
  const mutate = async () => {
    observers.forEach((fn) => fn([]));
    while (frames.length) frames.shift()();
    await settle();
  };
  return { window, document, storage, theme: window.NetflixTheme, mutate, settle, tick: () => timers.forEach((fn) => fn()) };
}

// The methods of Jellyfin's ApiClient the theme uses, with data the test can change.
function fakeApi({ items = {}, episodes = [], seasons = [], latest = [], uid = 'u1' } = {}) {
  const api = {
    calls: [], items, episodes, seasons, latest, uid,
    getCurrentUserId: () => api.uid,
    getItem: (_, id) => { api.calls.push(['getItem', id]); return Promise.resolve(api.items[id]); },
    getItems: () => Promise.resolve({ Items: api.latest }),
    getSeasons: () => Promise.resolve({ Items: api.seasons }),
    getEpisodes: (id, o) => { api.calls.push(['getEpisodes', o.seasonId]); return Promise.resolve({ Items: api.episodes }); },
    getUserViews: () => Promise.resolve({ Items: [] }),
    getImageUrl: (id, o) => 'http://jf/Items/' + id + '/Images/' + o.type,
  };
  return api;
}

module.exports = { loadTheme, fakeApi, settle };
