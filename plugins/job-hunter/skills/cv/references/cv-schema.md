# CV JSON format (input for scripts/build_cv.py)

See `sample-cv.json` for a full working example.

```json
{
  "name": "Full Name",
  "contact": ["City, Country", "+966 5x xxx xxxx", "email@example.com"],
  "links": ["linkedin.com/in/...", "github.com/..."],
  "sections": [ ... ]
}
```

Each section has `title` and `type`:

| type | fields | renders as |
|---|---|---|
| `text` | `text` | one paragraph (Summary) |
| `entries` | `items: [{heading, meta?, lines?, bullets?}]` | bold heading (+ `  |  meta`), then paragraph lines and/or bullets (Education, Projects, Experience) |
| `bullets` | `items: [str]` | bullet list (Achievements) |
| `lines` | `items: [str]` | one paragraph per item, e.g. `**Course** — detail` (Training) |
| `keyvalue` | `items: [[label, value]]` | `**Label:** value` lines (Technical Skills) |
| `inline` | `items: [str]` | items joined with `|` on one line (Languages) |

`**bold**` works inside any text.

Options: `--size 9.2` body size (min 8.6), `--letter` for US Letter, `--font X.ttf --font-bold Y.ttf --rtl` for Arabic (needs `pip install arabic-reshaper python-bidi` and an Arabic TTF such as Noto Naskh Arabic).
In `--rtl` mode `**bold**` inside a sentence is ignored. Many ATS read Arabic PDFs poorly: offer an English version too when the job form accepts one.
