# Jellyfin Netflix Theme

A Netflix-inspired theme for the Jellyfin 10.11 and 12 web client: top navigation bar, hero carousel, 16:9 rows, search grid, login page, detail pages, user settings and admin dashboard, with a red accent and a responsive layout.

![Home](docs/screenshots/home.jpg)

| Library | Movie |
|---|---|
| ![Library](docs/screenshots/library.jpg) | ![Movie](docs/screenshots/movie.jpg) |
| **Series** | **Admin dashboard** |
| ![Series](docs/screenshots/series.jpg) | ![Dashboard](docs/screenshots/dashboard.jpg) |

<details>
<summary>Mobile</summary>

| Home | Series | Admin dashboard |
|---|---|---|
| ![Home on mobile](docs/screenshots/home-mobile.jpg) | ![Series on mobile](docs/screenshots/series-mobile.jpg) | ![Dashboard on mobile](docs/screenshots/dashboard-mobile.jpg) |

</details>

Unofficial and independent: not affiliated with or endorsed by Netflix, Inc. or the Jellyfin project.

## Installation

Requires Jellyfin **10.11** or **12** and the [JavaScript Injector](https://github.com/n00bcodr/Jellyfin-JavaScript-Injector) plugin. See [Jellyfin 12](#jellyfin-12) for what differs there.

### 1. Add the CSS

In Jellyfin, go to **Dashboard > Branding > Custom CSS code** and paste:

```css
@import url('https://cdn.jsdelivr.net/gh/Jellystics/jellyfin-netflix-theme@1/netflix.css');
```

### 2. Add the JavaScript

Open the **JavaScript Injector** plugin settings, add a new script and paste:

```js
(function () {
  var s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/gh/Jellystics/jellyfin-netflix-theme@1/netflix.js';
  document.head.appendChild(s);
})();
```

The script powers the hero carousel, the navigation links and the 16:9 cards. It also loads the CSS on the admin dashboard, where Jellyfin does not apply the custom CSS. For a user who ticked *Disable server-provided custom CSS code* in their display settings, it adds nothing.

### 3. Reload

Reload the web client with Ctrl+F5. If nothing changes, clear your browser cache: both Jellyfin and jsDelivr cache these files.

## Versions

`@1` follows every 1.x release. The script runs with the session of your users, administrators included: to update only when you decide to, replace `@1` in **both** URLs with an exact version, for example `@1.0.0`. The [releases](https://github.com/Jellystics/jellyfin-netflix-theme/releases) list what changed.

`@main` follows the latest commit, released or not.

## Jellyfin 12

Jellyfin 12 uses a new "modern" layout by default, with a different header. There the theme:

- restyles Jellyfin's app bar: wordmark, pill links, gradient that turns solid on scroll, no SyncPlay or cast buttons;
- adds a **Home** link; the other links are Jellyfin's own (all your libraries, and *Favorites* rather than *My List*);
- leaves narrow windows (below about 900px) to Jellyfin's drawer menu, without the wordmark or the pill links.

Tested on Jellyfin 12.4 and 10.11.11, in Chromium, on desktop and phone sizes. For the 10.11 header and navigation on Jellyfin 12, choose **Display > Layout > Desktop** in your user settings (Jellyfin's legacy layout).

## Development

```sh
node --test   # no dependencies to install
```

To release, update `CHANGELOG.md`, then:

```sh
npm version minor -m "chore(release): v%s"
git push --follow-tags
```

The tag starts a workflow that runs the tests and publishes the GitHub release.

## Credits

The screenshots show public domain films and series, and [Blender Studio](https://studio.blender.org/films/) open movies. Their artwork comes from [TMDB](https://www.themoviedb.org); this project is not endorsed or certified by TMDB.

## License

[MIT](LICENSE)
