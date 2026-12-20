# Untrack

Remove tracking and affiliate tags from links before sharing them. Paste a link or a paragraph, see what changed, and copy the result. No account is needed.

**[Try Untrack](https://untrack.info/)** · [Contribute a rule or a test](CONTRIBUTING.md) · [Apache 2.0](LICENSE)

```text
Before   https://example.com/article?id=42&utm_source=newsletter
After    https://example.com/article?id=42
```

Untrack includes a browser app, an installable web manifest, a service worker, explanations for removed parameters, guides and a Cloudflare Worker for supported short links. You can run the project without connecting to the hosted instance.

## Run locally

Use Node.js 24 with npm. From the project root:

```sh
npm ci
npm test
npm run dev
```

Open **http://127.0.0.1:8787**. The development command uses Wrangler in local mode. No Cloudflare login, production credentials or donation configuration are required. `npm run build` creates the browser assets in `dist/`; serving just that directory does not provide the short-link resolver.

## Privacy and limitations

- Ordinary links are processed in the browser. The app does not need an analytics service or a user database.
- For supported short links the browser can send the URL to the same installation's Worker. The Worker may contact a supported site to resolve the destination. That site and your hosting provider may see request data. Do not paste private access links or credentials.
- Removing a parameter does not anonymize you. Some links contain essential parameters, and removing an affiliate tag can affect a discount. Review the result before sharing. An unresolved short link may be returned unchanged with a warning.
- The service worker caches the app shell. For a private deployment, use a dedicated origin and review your hosting provider's logging settings.

## Self-hosting

`wrangler.jsonc` is a standalone example. Select your own Worker name and an unused rate-limit namespace in your account. Set `SITE_ORIGIN` to your HTTPS origin, without a path, in the **build environment** to set the canonical links and sitemap. The default is the local development origin. The share target and resolver use the current site.

Use a fresh checkout for deployment. Run `npm ci`, `npm test` and `npm run build` before deploying to your own Cloudflare account with `npx wrangler deploy`. Wrangler reruns the build, so keep `SITE_ORIGIN` set for that step too. Do not put account settings or credentials in source control. All contents of `dist/` are public when deployed.

The optional donation UI is off by default. `DONATE_FILE` is a build-time path to a local JSON file. Any addresses provided there are intentionally visible in the resulting site. Leave it unset unless you intend to publish them.

## Source map

| Path | Purpose |
| --- | --- |
| `public/engine.js`, `public/rules.js` | URL processing and built-in rules |
| `public/explain.js`, `public/shortlinks.js` | Explanations and supported redirects |
| `public/app.js`, `public/sw.js` | Browser UI, caching and sharing |
| `src/worker.js` | Worker entry point and resolver |
| `content/`, `scripts/` | Guide content, offline rule compilation and build |
| `test/` | Offline tests and sample cases |

This is the web edition of Untrack. Its built-in rules adapt and extend [Untracker](https://github.com/zhanghai/Untracker) by Hai Zhang. This independent project is not endorsed by its upstream authors. See [NOTICE](NOTICE) and [LICENSE](LICENSE).
