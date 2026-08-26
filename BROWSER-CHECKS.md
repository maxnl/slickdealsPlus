# Browser checks — handoff for a session with a real browser

**Who this is for.** A Claude Desktop chat (or any assistant) with control of a real, signed-in
browser, working for maxnl on [maxnl/slickdealsPlus](https://github.com/maxnl/slickdealsPlus).
Everything below is work that **cannot be finished from the code-only container**, either because
the container cannot render a page or because `curl` gives systematically different answers than a
signed-in browser.

Read [`MAINTAINING.md`](MAINTAINING.md) §5, §5a and §5b before starting, and
[`FORK-NOTES.md`](FORK-NOTES.md) for architecture. This file does not replace them; it is the
browser-side worklist extracted from them.

Current release: **v26.11.34**. `master` may sit one comments-only commit ahead — that is expected
and documented in `MAINTAINING.md` §5.

---

## What is *not* here

**Nothing in this file is a bug report.** Nothing is broken as far as anyone knows. These are things
that have never been *looked at* in a browser, plus one change that is blocked on a browser
measurement. Do not read the length of the list as a defect count.

Before proposing anything not on this list, check `MAINTAINING.md` §1b (already done), §3a (decided,
closed) and §4 (known, deliberately not acted on), and `FORK-NOTES.md`'s *Known characteristics*
table. Multiple assistants have re-raised finished work from those lists. In particular, **do not**
propose: a resolver request queue, unwrapping from anchor text, removing the `unwrapLinks` branch,
purging `node_modules` from history, testing the mobile view, or replacing `docs/classic-menu.png`.

---

## Setup

1. Install the script from the release asset, exactly as a user would:
   <https://github.com/maxnl/slickdealsPlus/releases/latest/download/Slickdeals.user.js>
   Confirm the installed `@version` reads **26.11.34** before testing anything, and say so in the
   report. Testing a stale install has cost rounds before.
2. Be **signed in** to slickdeals.net. A signed-out or `curl` session gets a different `u3` and
   different `data-product-exitwebsite` values; four wrong conclusions in this repo came from
   treating an unauthenticated fetch as authoritative (`MAINTAINING.md` §5a).
3. Know how to switch layouts. The **classic (vBulletin)** layout and the **default (Blueprint)**
   layout are different code paths in this script and most of the checks below need both. The front
   page also has a grid view and a list view (`fpStyle=list`), which are *also* different paths.

Clear the link cache between resolver runs:

```js
localStorage.removeItem("slickdeals+links"); location.reload();
```

**Measure the Changes panel by forcing it open, never by clicking and then opening devtools.** The
panel is held open by `:focus-within`, so clicking into the console closes it and every width reads
0. Two measurement rounds were lost to that. Use the snippet in `MAINTAINING.md` §1a.

---

## The checks, in priority order

Each row says why it is outstanding, what to actually do, and what to bring back. **Bring back
numbers, not impressions** — "0 of 50 priced cards found a card ancestor" is what found two dead
layouts; "looks fine" would not have.

---

### 1. Three menu colors have no fallback — the one item actually blocked on a browser

**Status:** the only entry in either document that says, in so many words, that it *waits for someone
with a browser open*. `FORK-NOTES.md`, *Known characteristics*, last row.

Three declarations use CSS custom properties that **Slickdeals defines, not this script**:

| line | selector | property |
|---|---|---|
| 3613 | `.changes > *` | `--mainNavTextColor` |
| 3693 | `.sdp-menu .slickdealsHeaderDropdownItem` | `--hamburgerTextColor` |
| 3975 | `.sdp-menu .slickdealsHeaderDropdownItem` (inside `@media (width >= 1024px)`) | `--dropdownTextColor` |

If Slickdeals renames or drops one, the declaration becomes invalid at computed-value time and the
color silently falls back to inherited — no error anywhere. This exact failure already shipped once:
"comment entries washed out on the light panel", fixed in 26.11.33.

The fix is a fallback — `var(--mainNavTextColor, #333)` — but picking colors is a CSS change, and §5
forbids shipping CSS on reasoning alone.

**Do:**
- On each layout (Blueprint and classic), in each site theme (light and dark), and at both sides of
  the 1024px breakpoint, read the resolved values:

  ```js
  const s = getComputedStyle(document.documentElement);
  ["--mainNavTextColor","--hamburgerTextColor","--dropdownTextColor"]
    .forEach(k => console.log(k, JSON.stringify(s.getPropertyValue(k))));
  ```
  An empty string means the site does not define it in that context — which is itself the finding.
- Also read them off the elements that actually use them (`.changes > div`, a
  `.slickdealsHeaderDropdownItem`), since a custom property can be redefined on a subtree.
- Propose a fallback per property that is legible against the panel background in **both** themes,
  and demonstrate it by injecting the exact rule the release would ship (§5's pattern), then reading
  the computed color back rather than eyeballing it.

**Bring back:** the resolved value in each of the contexts above, the proposed fallback triple, and a
screenshot of the menu with the fallbacks forced (simulate the site dropping the variables by
setting them to `initial` on `:root`).

---

### 2. `docs/menu.png` is stale and needs a real capture

**Status:** genuinely outstanding, and explicitly blocked on a browser — the site resets headless
Chromium in the container, so no automated capture is possible there.

`docs/menu.png` is from **v23.10.22**, shows the Blueprint layout, and is missing four rows the menu
now has: *Unwrap tracking links*, *Price first*, *Hide Side Column*, *Debug* — plus the footer
label. It cannot be edited the way `docs/classic-menu.png` was, because adding four rows would mean
**inventing** UI nobody has a current capture of.

**Do:** capture the Slickdeals+ menu open on the **default (Blueprint) layout** at v26.11.34, with
all options visible, matching the framing of the existing shot as closely as is reasonable. Hand
back the image file.

**Note for whoever commits it:** `docs/classic-menu.png` is an *edited* capture, not a fresh one —
`MAINTAINING.md` §3a records exactly what was redrawn and why. If `menu.png` is replaced with a true
capture, say so plainly in the commit and in §3a. An edited screenshot mistaken for a capture is a
trap this repo has already set once.

---

### 3. Ad blocking and `noAds` — never verified in a browser at all

**Status:** unaudited (`MAINTAINING.md` §1a lists `noAds`'s DOM-insertion interception among ~1,000
lines never read line by line) *and* untested — §5 is explicit: "a green run says nothing about the
menu, the CSS, card processing or ad blocking." The offline harnesses touch none of it. The 42
blocklist regexes were checked for stateful flags (none) but never exercised against a live page.

**Do, with **Block ads** on and after a **reload** (the setting needs one):**
- Turn **Debug** on and read the console: the script logs what it blocked. Record counts by
  category on the front page, a category listing, a deal page and a forum thread.
- Compare against the same pages with **Block ads** off: network-panel request count, transferred
  bytes, and the number of third-party hosts contacted. This is the claim the README makes; nobody
  has ever measured it on this fork.
- Confirm nothing legitimate is blocked: deal images, card thumbnails, avatars, the site's own
  scripts. A false positive here is invisible until something stops rendering.
- Specifically exercise the interception path: it skips nodes inside `.dealCard`
  (`Slickdeals+.user.js:696`, `:1774`). Confirm content inside deal cards survives while ads outside
  them do not.
- Watch the console for exceptions from inside the `noAds` IIFE. Note the trap recorded in
  `FORK-NOTES.md`: the `colors` map is unreachable outside that IIFE and would throw *inside the
  error handler itself*.

**Bring back:** blocked/allowed counts per page type, before/after request and byte totals, and any
console exception verbatim.

---

### 4. Card processing on every layout — the five-places check

**Status:** this is the fork's single recurring defect shape. `FORK-NOTES.md`, *Adding a layout means
touching five places*: miss one and the feature is **silently inert** on that layout. Two layouts were
found in exactly that state in 26.11.19, both by counting selector matches — not by anyone noticing.
No one has run the count on a live page at 26.11.34.

The check takes a minute per page: run the price selector and the card selector over the rendered
DOM and count how many priced elements can reach a card ancestor. **Anything short of all of them is
a layout the script is silently inert on.**

```js
(() => {
  const price = [".salePrice",".itemPrice",".price",".bp-p-dealCard_price",".dealCard__price",
    ".dealCardList__salePrice",".dealDetailsMainDesktopBlock__finalPrice",".dealPrice",
    ".dealblocktext strong > b:first-of-type"].join(",");
  const card = ["li","div[data-type='fpdeal']","div.resultRow","div.dealRow",
    "div[data-role='frontpageDealContent']","div.dealitem"].join(",");
  const prices = [...document.querySelectorAll(price)];
  const withCard = prices.filter(p => p.parentElement && p.parentElement.closest(card));
  console.log(location.pathname, "priced", prices.length, "reached a card", withCard.length,
    "| free", document.querySelectorAll(".free").length,
    "| dealPercent", document.querySelectorAll("[data-deal-percent]").length);
})();
```

**Run it on, at minimum:** the front page (grid), the front page with `fpStyle=list`, `/deals/`,
`/deals/watches/`, a search results page, a deal detail page, and the **classic** front page and
`/deals/` list. Then repeat on the classic layout where it exists.

Then exercise the features themselves on each: **Free items** highlight, **Free Only** filter,
**Price first**, **Price difference**, **Highlight price diff ≥ n%**, **Highlight score ≥ n**.
Remember a threshold of `0` switches its feature off — that is by design and looks exactly like a
bug (`FORK-NOTES.md`).

**Known and expected, do not report as new:** price-difference highlighting cannot work on the
classic front page or the homepage list view (no comparison price is rendered), and score
highlighting cannot work in the homepage list view (no vote count is rendered). Free highlighting and
Free Only *should* work in both. Also expected: `diffOnly` and `ratingOnly` are not reachable from
the menu — their `createMenuItem()` calls are commented out, so only **Free Only** is usable.

**Bring back:** one line of the snippet's output per page, plus which of the six features visibly
worked on each layout.

---

### 5. `fixCSS()` and the `SETTINGS` proxy — the other unaudited code

**Status:** `MAINTAINING.md` §1a, "still unaudited": the `SETTINGS` proxy layer and `fixCSS()`'s
selector resolution. Nothing suggests a problem; they simply have not been read, and both are
browser-only behaviors.

`fixCSS()` rewrites the script's `[data-v-ID]` placeholders to whatever hashed Vue attribute the page
is actually serving, by matching `/^v([A-F]|-\d)/`. If Slickdeals changes that attribute's shape, the
selectors resolve to nothing and the menu styling silently degrades — and since 26.11.31 `fixCSS()`
catches its own failure and returns the selector *unresolved*, so it fails quietly by design.

**Do:**
- On the Blueprint layout, find the injected stylesheet and confirm no `data-v-ID` literals survive
  in it: `[...document.styleSheets].flatMap(s => { try { return [...s.cssRules] } catch { return [] } })
  .filter(r => /data-v-ID/.test(r.cssText || "")).length` should be **0**.
- Confirm the same attribute appears on the host element the menu mounts into.
- For `SETTINGS`: toggle each menu option, reload, and confirm it persisted; set **Custom CSS** and
  confirm the row only appears once enabled; set a color swatch to empty and confirm the built-in
  default returns; and confirm `localStorage.removeItem("slickdeals+links")` empties the cache
  without touching settings (the two are separate keys — `slickdeals+` and `slickdeals+links`).

---

### 6. Resolver spot-check on the current build

**Status:** link resolution was last confirmed by maxnl at **26.11.31**, and `MAINTAINING.md` §1c
argues in detail that the 26.11.32/.33/.34 changes cannot have touched it (twelve of thirteen
resolver-path functions byte-identical, the thirteenth differing by a non-substitutable `|| []`).
**That reasoning is sound and this is not a re-test request** — it is a cheap sanity pass while the
browser is open, and a chance to check one specific number.

**Do:** on thread **19049776**, cold cache:
- Watch links go blue → green.
- Count what stays blue: `document.querySelectorAll("a.notResolved").length`. The expected answer is
  **1** — `freetaxusa.com`, the known meta-refresh interstitial the service cannot answer
  (`MAINTAINING.md` §4). **Above 1 is worth reporting**; that is the documented trigger.
- If, and only if, links start staying blue in numbers, run the concurrency probe in
  `MAINTAINING.md` §4. It must be installed as a second userscript at `@run-at document-start` with
  `@grant none` — a console paste is wiped by the reload. **Do not add a request queue on reasoning
  alone**; the last measurement was 35 requests, peak 35 concurrent, 0 failed.

Optionally re-run **the full set** (`MAINTAINING.md` §1c): all eight Amazon color variants keeping
their own ASINs, the rei.com post link, both Timex links, the wiki block, and the three links in
post 21 of thread 19854408 resolving to three different destinations. Also glance at the variant
colors — §4 asks for exactly that habit after any change in this area.

---

### 7. Quick View — a second data point

**Status:** confirmed once, in a browser, and that single check is *all the evidence there is* —
listing pages carry no `/click` links until a card is expanded, so this path cannot be sampled
offline at all.

**Do:** expand several listing cards on the front page and on a category page; confirm injected
links are picked up by the MutationObserver, processed and unwrapped (blue then green). Note whether
this holds on the classic layout too.

---

### 8. Classic menu mount timing

**Status:** known and accepted — the classic menu mounts on `window load`, so it appears late on
slow pages, because the `document-start` call runs before any bar exists.

**Do:** on a throttled connection (devtools → Slow 3G), time the gap between the page being usable
and the Slickdeals+ menu appearing on the classic layout. This is recorded as a limitation, not a
bug; the point is to know whether the gap is a second or fifteen. If it is bad enough to be worth
fixing, that is a decision for maxnl, not a change to make.

---

### 9. Data gathering for the suggested enhancements

None of these is a change to make. They are measurements that would let maxnl decide, and each
currently rests on a guess.

- **Destination domain badge / `.tracked`.** After unwrapping, the script knows the real target but
  never shows it, and `.tracked` is written but never styled. Gather the distribution: across a few
  threads and deal pages, how many links resolve, to how many distinct hosts, and how many are
  themselves affiliate redirectors (`flexoffers.com`, `go.loaded.com`, `goto.walmart.com`)? The
  argument for the badge is that unwrapping removes the Slickdeals hop, not every hop — a number
  would settle how often that matters.
- **Deal Editor's price research.** The notes contain prose like *"this is $33 lower than the next
  best comparable online prices starting from $63.99"*. `FORK-NOTES.md` asks specifically to **probe
  wording variance across several deals before trusting a parser**. Collect the sentence verbatim
  from a dozen deals. **Only where the content is already loaded** — deal detail pages, or Quick View
  panels already expanded. Never expand cards to harvest it; that would be one request per deal.
- **Local price history / dismiss / sort by discount.** Nothing to measure yet; ignore unless asked.

---

### 10. README and the install pipeline, from outside the container

**Status:** the container can reach only `slickdeals.net`, `github.com` and the resolver. Everything
else returns curl exit `000`, and the upstream repo answers 403 to curl with any user-agent — so
several README-adjacent questions are simply unanswerable from there and **must not be reported as
broken links on that basis** (`MAINTAINING.md` §6).

**Do:**
- Confirm the README renders correctly on GitHub: the shields.io version badge loads and reads
  **26.11.34**, both `docs/` screenshots display, and the links to tampermonkey.net and
  violentmonkey.github.io work.
- Confirm the one-click install link opens the userscript manager's install prompt, and that the
  installed script's `@updateURL` points at the same latest-release asset.
- Confirm the upstream README screenshot referenced from vanowm's repo actually renders for a real
  visitor (it 403s to curl, which says nothing).
- Check whether `www.slickdeals.net` is served at all. `getUrlId()` requires the hostname to be
  exactly `slickdeals.net` and would skip a `www.` variant; it is recorded as "not currently served",
  which has never been checked from a browser.

---

## Reporting back

Write results as a single block that can be pasted into a Claude Code session on this repo. For each
check: **what was run, on which page, at which version, and the number that came back.** Screenshots
for anything visual.

Then note where each result belongs, so the next session files it correctly:

| result | goes to |
|---|---|
| something was verified in a browser, on a date, by someone | `MAINTAINING.md` **§1c** — **append a row, never edit the rows above it** |
| something was built/shipped and is now settled | `MAINTAINING.md` §1b |
| a decision maxnl took | `MAINTAINING.md` §3a, with the reason beside it |
| a known limit deliberately not acted on | `MAINTAINING.md` §4, or `FORK-NOTES.md`'s *Known characteristics* table for code-level detail |
| genuinely open work | `MAINTAINING.md` §3 (currently empty) |

House rules that apply to anything written up: **American spelling** (`color`, `behavior`,
`normalize`); say what happened rather than a dramatic shorthand for it; and **one session owns
`MAINTAINING.md` at a time** — two concurrent sessions once rewrote §1 ten minutes apart and git
merged them silently into a self-contradiction.

Finally: **if something cannot be reached or checked, say so and ask.** Do not quietly route around
it. Asking costs one turn; assuming costs a wrong conclusion that then has to be found and retracted
(`MAINTAINING.md` §5a).
