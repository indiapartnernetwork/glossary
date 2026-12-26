# IPN Glossary

Plain meanings for the words NGOs meet in donor forms, reports and compliance work, in English and Hindi. An [India Partner Network](https://www.indiapartnernetwork.org/) site.

**The entries are drafts.** An expert has not checked them yet, and the Hindi has not been checked by a native speaker. Until that is done, every page carries a note saying so and tells search engines not to list it.

- `docs/` is the finished site, which GitHub Pages serves. It is made by the build, so do not edit it by hand.
- `source/` is what the site is made from.

## Changing the site

You need Node. The preview pictures and the tests also need Playwright with Chromium. In `source/`:

```
node previews.cjs
node build.cjs ../docs
node test.cjs ../docs
node check-links.cjs
```

The build stops if an entry is incomplete, if its English and Hindi do not match, or if a preview picture is out of date. Run `previews.cjs` after changing a term's name or plain meaning. Run `check-links.cjs` after changing a next-step link, then build again: it updates `login.json`. Commit `source/` and `docs/` together.

To get one file that holds every page and opens with a double click, add its name: `node build.cjs ../docs ../review.html`.

## Launching

In `source/site.cjs`, set `BASE` to the final web address and `LIVE` to true, then build. That removes the draft note and lets search engines in. Do this only when the entries are approved.

| File in `source/` | What it holds |
| --- | --- |
| `site.cjs` | The web address, and the switch for launching |
| `terms.cjs` | The entries in English and Hindi, with sources and last-checked dates. Edit entries here. |
| `words.cjs` | Every other word on the page, in both languages |
| `render.cjs` | Makes the HTML of every page |
| `site.js` | What a page does in the browser: opening in line, search, filters, copying links |
| `glossary.css`, `shared.css` | The design. `shared.css` is copied from the Starter Kits site. |
| `previews.cjs`, `assets/previews/` | The pictures shown when a link is shared |
| `test.cjs` | Opens the site in a browser, with and without JavaScript, and checks every term, link, search and filter |
| `check-links.cjs`, `login.json` | Checks the next-step links and lists those that ask for a sign-up |
| `shared-words.cjs`, `footer-icons.json`, `assets/` | The header, footer, fonts and logos. Font licences are in `assets/fonts/`. |
