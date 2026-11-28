# 7H Music Group — Website

The official site for **7H Music Group** — a Kampala-based record label offering distribution, publishing, management, booking and marketing.

A pure static site: plain **HTML + CSS + vanilla JS**. No build step, no frameworks, no dependencies.

## Structure

```
index.html      ← the home page (roster, music, services, news, blog teaser, contact)
blog.html       ← the blog: industry news, filters, artist guides (served at /blog)
styles.css      ← ONE stylesheet shared by index.html and blog.html
404.html        ← branded 404 page (served automatically by Vercel)
favicon.svg     ← tab icon (vector)
favicon.png     ← tab icon (180px fallback / Apple touch icon)
images/         ← photos, artist press shots, release cover art, service photos
vercel.json     ← Vercel config (clean URLs)
```

## Run locally

Any static file server works, e.g.:

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

## Deploy (GitHub → Vercel)

1. Push this folder to a GitHub repository.
2. Go to [vercel.com](https://vercel.com) → **Add New… → Project** → import the repo.
3. Framework preset: **Other** (no build command).
   - **Build command:** leave blank
   - **Output directory:** `.` (root)
4. Click **Deploy**. Every push to `main` auto-deploys.

Notes:
- `vercel.json` enables **clean URLs** and Vercel automatically serves **`404.html`** with a proper 404 status.
- The Spotify embeds and external links work in the deployed site (iframes are only blocked inside in-app/sandboxed previews, not a real browser).

## Editing

- **Roster / releases / links:** all content is in `index.html` — each artist, release and link is clearly marked.
- **Roster status** (as told by the label): **Baranga is signed to 7H**; **Mr Fallback and Quency are managed by 7H**; Mike 1ne is the
  in-house producer. It shows as a gold line in each roster row (`.role-tag`), a ribbon on the phone thumbnail (`.role-ribbon`), the
  Quency spotlight tag, the news card, the About copy, the meta tags and the stats row (1 Signed Artist · 2 Managed Artists ·
  1 In-House Producer). If a status changes, update those places together — search for "Signed" and "Managed".
- **Artist photos:** `images/artist-*.jpg` — replace a file with a real press photo of the same name (portrait orientation works best).
  `artist-mike-1ne.jpg` is the photo Mike 1ne supplied, cropped to a 4:5 portrait (the Instagram mute icon is cropped out).
  `artist-quency.jpg` (tight 4:5 crop: roster hover card, mobile thumbnail, news card) and `quency-press.jpg` (looser 4:5 crop for his
  spotlight block) are cropped from the press photo in his own press kit (`quencyepk.netlify.app`).
- **Cover art:** `images/cover-*.jpg`.
- Roster & social handles: Spotify, Apple Music, Instagram, TikTok and YouTube links live inline next to each artist.
- **Mr Fallback (managed by 7H):** roster row 02, a Spotify *artist* player in *Now Playing* (it updates itself), and three cards in *Fresh Out*:
  the EP *LO-CHAFU* (20 Nov 2026, six tracks), the single *Jennifer* (16 Oct 2026) and *Kiwatto* (credited Yolanchi Miller & Mr Fallback on
  Apple Music and Spotify). Spotify artist `3T80e6ycqFcK1a7M8fE5VP` · Apple Music artist `1795137555` · Instagram `@mr_fallback01` ·
  TikTok `@mrfallback6` · YouTube `@mrfallback01`. His other Apple Music entries (*Waze Okimanyi*, *Clean yout*, *Break That*, *Prettiana*) are
  other artists' songs that feature him, so they are not shown as his releases.
  **Adding a new release:** copy a card inside `#music`, change the Spotify/Apple links and drop a 640 × 640 cover into `images/`;
  then retire the oldest card so the grid stays at 12 (a full last row at 3 columns and at 2).
- **Mike 1ne (in-house producer & engineer):** roster row 03, three cards in *Fresh Out* (EP *Love Look What You Made Me Do*,
  single *Dance Di Night Away*, and his feature on Tungi's *Siteesa* — marked "Feature" and linked at track level), a Spotify
  player in *Now Playing*, and a footer column. He is neither signed nor managed on the stats row: he has his own "In-House Producer" stat.
  Spotify artist `4DA5LBW4NWzVLcVSOrBLsI` · Apple Music artist `1840503931` · Instagram `@mike.1ne_` · TikTok `@mike.1ne_`.
  The footer's YouTube link is his auto-generated *Topic* channel — replace it with his own channel URL if he starts one.
- **Quency:** roster row 04, a **spotlight block** under the roster list (`#quency`: tagline, bio, quick facts, the *Pg* video tile, more
  official videos, shows played, and a *Book Quency* button that jumps to the contact form with *Booking an artist* pre-selected),
  three cards in *Fresh Out* (*Do The Maths (Emu, Biri, Satu)* ft. Pryce Teeba & Elkay The Jaguar, *Pg*, and the EP *THR33 4 THR33*),
  a Spotify artist player in *Now Playing*, the first news card, a footer column and a ticker line. Counted in "Managed Artists" (he is managed by 7H, not signed).
  Spotify artist `4cd1RhZnbFFkmPgY4rmj7R` · Apple Music artist `1587395509` · Instagram `@quency_4sho` · TikTok `@quency_4sho` ·
  YouTube `@quency4sho`. Sources: his link hub (`linktr.ee/uncleqrecords`) and press kit (`quencyepk.netlify.app` — photo, tagline,
  bio facts, videos, shows). His personal booking email and phone numbers from the press kit are deliberately **not** published;
  bookings go through the label's contact form / inbox. Apple also carries a second, duplicate Quency profile (`6773025034`) that
  holds his newest releases — the artist buttons stay on `1587395509` (full catalogue + bio) and the release cards link straight to
  each release page, so they work either way.
- **Label social links** (footer, and *Contact → Follow 7H*): Instagram `@7hmusicgroup`, X `@7hmusicgroup`, YouTube `@7hmusicgroup`
  (carries the official 7H logo) and SoundCloud `7h-music-group` (Kampala, UG). The YouTube channel and SoundCloud profile have no uploads yet.
  Each is a round icon `<a>` inside a `.socials` block — copy one to add WhatsApp (`https://wa.me/<number>`), TikTok or LinkedIn
  once those exist, and keep the footer and the Contact copy in sync. Links are stored without share/tracking parameters.
- **News** (`#news`): six cards, newest first — Mr Fallback's *LO-CHAFU* EP, Quency joins, Meet Mike 1ne, Demos open, then Baranga's album and
  *Badman*. A card with `data-spotify` opens that link; the demos card is a plain `<a href="#contact">`. Keep the count a multiple of 3 so the grid ends on a full row.
- **Now Playing players** are 352 px tall (Spotify's standard large embed) so every card lines up. The grid is 2 × 2; add an artist
  by copying a `.listen-card` (an odd count automatically stretches the last card across the row).

## Services section

`#services` ("One House, Every Service") holds six photo cards — Records, Distribution, Publishing, Management, Booking & Live,
Promotion & Marketing — each with a one-line description and four bullet points, followed by the *Create / Develop / Elevate*
band (the tagline from the official 7H logo). To change a service, edit its `<a class="div-card">`; to add one, copy a card
and add a 768 × 1376 photo in `images/` (keep the count a multiple of 3 so the grid ends on a full row).
The contact form's topic list also has matching options (distribution, publishing, management, booking, marketing).

**Work with 7H** (`#work-with-us`, between the cards and the band) is the label's own wording of how artists can join:
*Booking Agent* (shows only — any artist can use 7H as their booking agent, no need to be on the roster), *Under Management*
(like Mr Fallback and Quency) and *Full Board* (signed, every service under one house — like Baranga). Each button jumps to the
contact form with a topic and a starter line pre-filled (the booking one uses the form option *Booking agent for my shows*, which is
different from *Booking an artist*, for promoters hiring a 7H artist).

**Partners** (as told by the label: "we use Roc Nation Distribution to distribute all our music"), and 7H works with independent
studios such as **Villagio Media, Pyong Recordz and Kanzi Studio**, among others. Some older catalogue entries in *Fresh Out* are credited to
other labels on Apple Music, so the wording is "we distribute our music", not a per-release claim. They are shown as plain text names — no logos or
links, because none were supplied (and a third-party logo needs permission). To add a studio, add a `<span>` to `.p-names`.
The "200+ platforms" and the Spotify / Apple Music / TIDAL / TikTok list on the Distribution card come from Roc Nation's own
pages (rocnation.com/music-faqs and rocnation.com/about); update them if that service changes.

## Blog

`blog.html` is the industry-news blog (the home page shows three stories in *From the Blog*).

- **Each story** is an `<article class="post" data-cat="…">` with a category chip, date, headline, a short **original** summary,
  a *Why it matters* line and **Source** links to the publications it is based on. Do not paste article text — summarise and link.
- **Filters** use the words in `data-cat` (`streaming`, `distribution`, `publishing`, `africa`, `live`; a story can have several).
  New stories go at the top; update the story count in the page only if you change the markup (it is computed in the browser).
- **Guides** are the four accordion items (`<details class="guide">`) — evergreen explainers on distribution, publishing, booking and
  release marketing. They contain no label terms or fees on purpose.
- Stories were written on 21 Oct 2026 from reporting by Music Ally, Music Business Worldwide, TechCrunch, The Verge, IFPI, Nile Post, URSB,
  allAfrica, Sqoop, Capital FM Africa, Tech-ish and Financial Fortune Media. Figures are quoted as reported on the date shown.
- `blog.html` has its own copy of the header, footer and a few lines of JavaScript (menu, filters, reveal). Keep the header links and the
  footer in sync with `index.html` when you change them there.

## Contacts

- **General / Demos / Press & Booking:** 7hmusicgroupug@gmail.com
- **Producer / Studio (Mike 1ne):** mikeonerecords@gmail.com

## Contact form + demo uploads → FormSubmit

The contact form (with **demo file upload**) uses [FormSubmit](https://formsubmit.co) — free,
no signup, attachments arrive by email. Every topic goes to one inbox, set by `FORM_EMAIL` in
`index.html` (currently **7hmusicgroupug@gmail.com**).

**One-time activation (required):** the first submission to an address triggers a FormSubmit
email with an **"Activate Form"** button. Click it once in that inbox (check Spam/Promotions) —
after that every submission, including the attached demo, is delivered. If you ever change
`FORM_EMAIL` (and the `action` on the `<form>`), the new inbox needs activating the same way.

- Attachments: the file field is named `attachment` (FormSubmit's convention). Limit is 10 MB per
  submission; the form blocks files over 9 MB and tells the sender to share a Drive / SoundCloud link.
- FormSubmit replies HTTP 200 even when it refuses a message (e.g. inbox not activated), so the
  script reads `success` from the JSON body. On any failure the visitor sees a clickable email fallback.
- Spam: `_honey` honeypot field; the sender's email is set as Reply-To, subject includes the topic.
- Without JavaScript the form still posts natively to FormSubmit (their captcha page appears).
