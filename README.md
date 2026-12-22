# Jellyfin Netflix Theme

A Netflix-inspired theme for the Jellyfin 10.11 and 12 web client: top navigation bar, hero carousel, 16:9 rows, search grid, login page, detail pages, user settings and admin dashboard, with a red accent and a responsive layout.

<img width="3478" height="2048" alt="image" src="https://github.com/user-attachments/assets/18213550-804f-4ff9-861a-dc8da70128aa" />
<img width="3478" height="2048" alt="image" src="https://github.com/user-attachments/assets/0806dd2b-28bc-48b0-90ff-3fdec647f978" />
<img width="3478" height="2048" alt="image" src="https://github.com/user-attachments/assets/0aceba81-64c4-45d0-bcbd-30d70b02fe2c" />
<img width="3478" height="2048" alt="image" src="https://github.com/user-attachments/assets/7b3a71de-7d1f-417e-92e8-21ed7a534af8" />

Unofficial and independent: not affiliated with or endorsed by Netflix, Inc. or the Jellyfin project.

## Installation

Requires Jellyfin **10.11** or **12** and the [JavaScript Injector](https://github.com/n00bcodr/Jellyfin-JavaScript-Injector) plugin. See [Jellyfin 12](#jellyfin-12) for what differs there.

### 1. Add the CSS

In Jellyfin, go to **Dashboard > General > Branding > Custom CSS code** and paste:

```css
@import url('https://cdn.jsdelivr.net/gh/Jellystics/jellyfin-netflix-theme@main/netflix.css');
```

### 2. Add the JavaScript

Open the **JavaScript Injector** plugin settings, add a new script and paste:

```js
(function () {
  var s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/gh/Jellystics/jellyfin-netflix-theme@main/netflix.js';
  document.head.appendChild(s);
})();
```

The script powers the hero carousel, the navigation links and the 16:9 cards. It also loads the CSS on the admin dashboard, where Jellyfin does not apply the custom CSS. For a user who ticked *Disable server-provided custom CSS code* in their display settings, it adds nothing.

### 3. Reload

Reload the web client with Ctrl+F5. If nothing changes, clear your browser cache: both Jellyfin and jsDelivr cache these files.

## Pinning a version

`@main` follows the latest commit: every change reaches all your users, administrators included, as soon as the caches expire, and the script runs with their session. To update when you decide to, replace `@main` in **both** URLs with the full hash of a commit you have checked (or a release tag, if the repository publishes one):

```
https://cdn.jsdelivr.net/gh/Jellystics/jellyfin-netflix-theme@<commit>/netflix.css
https://cdn.jsdelivr.net/gh/Jellystics/jellyfin-netflix-theme@<commit>/netflix.js
```

## Jellyfin 12

Jellyfin 12 uses a new "modern" layout by default, with a different header. There the theme:

- restyles Jellyfin's app bar: wordmark, pill links, gradient that turns solid on scroll, no SyncPlay or cast buttons;
- adds a **Home** link; the other links are Jellyfin's own (all your libraries, and *Favorites* rather than *My List*);
- leaves narrow windows (below about 900px) to Jellyfin's drawer menu, without the wordmark or the pill links.

This support was written from the jellyfin-web 12.4 sources and checked on a mock of its markup, not yet on a real Jellyfin 12 server: some pages may look different from 10.11. For the 10.11 header and navigation, choose **Display > Layout > Desktop** in your user settings (Jellyfin's legacy layout).

## Development

```sh
node --test   # no dependencies to install
```
