# Command slides

Each `*.html` file here is one slide in the **Command slides** view, ordered by file name
(`00-…`, `01-…`). The number prefix is dropped to make the slide id used in the URL
(`#slides/cd`).

```html
<article
  data-command="cd"                 <!-- big badge on the slide -->
  data-title="Take the elevator"
  data-tagline="One-line summary"
  data-hue="155"                    <!-- 0–360 colour theme -->
  data-try="cd /cyberlab | cd .."   <!-- demo buttons, separated by | -->
>
  <section class="s-block s-story">…history…</section>
  <section class="s-block s-remember">…memory tips…</section>
  <p class="s-building">…building analogy…</p>
</article>
```

- `{user}` and `{home}` are replaced with the learner’s username and home path.
- Only use double quotes for attributes; use single quotes inside `data-try` commands.
- Helpful classes: `s-mnemonic` (bold letters spell the command), `s-legend` with
  `k-door`, `k-floor`, `k-room`, `k-cabinet`, `k-paper`, `k-home` badges, `s-tip`, `s-path`.
- Slides are bundled at build time and are trusted content. Don’t paste HTML from unknown sources.
- `npm test` checks that every slide parses and every demo command works in a fresh lab.
