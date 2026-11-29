# SEO Fix: "massage i nyköping" Ranking Recovery

> **Status 2026-11-29:** this note is history. Its open steps moved into `plans/seo/local-seo-plan.md` step **B1**. The H1 and intro work now goes on `/nykoping/`, and the anchor-text changes point to the location pages. Don't run steps 1–5 below as written.
>
> **GSC now** (30 days to 2026-11-27, `gsc-keywords-2026-11-27.json`; baseline in `local-seo-baseline-2026-11-27.md`):
>
> | Query | Page | Impr | Clicks | Pos |
> |---|---|---|---|---|
> | `massage nyköping` | `/` | 12 | 2 | 43.3 |
> | `nyköping massage`, `massage i nyköping`, `tcm massage` | (no rows) | 0 | 0 | — |
>
> - `/kontakt/` no longer shows for massage queries, and `/behandling/medicinsk-kinesisk-massage/` gets no massage impressions at all.
> - The positions of 2–3 in the table below came from 1–3 impressions each, so they were never reliable. Position 43 over 12 impressions is the real picture, and Google.se on 2026-11-29 agrees: we're in neither the map pack nor the top 10.
> - The massage page's H1 is still "Medicinsk Kinesisk Massage (TuiNa)" (step 1 not done).

## Problem

GSC data shows keyword cannibalization across massage queries:

| Query | Ranking page | Pos | Should be |
|---|---|---|---|
| `massage nyköping` | `medidraken.com/` | 2 | `/behandling/medicinsk-kinesisk-massage/` |
| `massage nyköping` | `/kontakt/` | 2 | `/behandling/medicinsk-kinesisk-massage/` |
| `nyköping massage` | `medidraken.com/` | 2 | `/behandling/medicinsk-kinesisk-massage/` |
| `massage i nyköping` | *(disappeared from GSC)* | — | `/behandling/medicinsk-kinesisk-massage/` |
| `tcm massage` | `/behandling/medicinsk-kinesisk-massage/` | 8 | correct page, but weak |

Google sees homepage and /kontakt/ as the "massage nyköping" pages.
The dedicated massage page `/behandling/medicinsk-kinesisk-massage/` only shows for `tcm massage` at pos 8.

## Root Causes

1. **H1 has no location** — `"Medicinsk Kinesisk Massage (TuiNa)"` — no "Nyköping"
2. **No early geo-anchored body text** — "massage i Nyköping" never appears as a phrase in the page copy
3. **All internal link anchors are generic** — every symtom page linking here uses `"Medicinsk Kinesisk Massage (Tuina)"` — no location signal passed via anchor text
4. **Homepage/kontakt dilute** — they rank pos 2 because they have "Nyköping" in context and Google sees them as more relevant than the dedicated page

---

## Proposed Changes

### 1. `/behandling/medicinsk-kinesisk-massage/` — On-page signals

#### H1
```diff
- Medicinsk Kinesisk Massage (TuiNa)
+ Medicinsk Kinesisk Massage i Nyköping & Gnesta
```
Keep TuiNa in H2 subtitle or parenthetically.

#### Hero intro paragraph
Add an early sentence (first ~50 words) that naturally contains the target phrase:
> "Söker du massage i Nyköping eller Gnesta som verkligen adresserar smärtan? Medicinsk Kinesisk Massage (TuiNa) är en kraftfull och dynamisk massageform från Traditionell Kinesisk Medicin..."

#### Meta title (already good — keep)
`"Medicinsk Kinesisk Massage i Nyköping & Gnesta mot Smärta & Stelhet"` ✓

#### Meta description (already good — keep)
`"Medicinsk Kinesisk Massage i Nyköping & Gnesta. Effektiv medicinsk massage mot ryggont, nackspärr, ledvärk och stela muskler."` ✓

---

### 2. Internal links — update anchor text on 2–3 strategic pages

| File | Current anchor | New anchor |
|---|---|---|
| `/symtom/index.astro` | `Medicinsk Kinesisk Massage (Tuina)` | `Massage i Nyköping & Gnesta (TuiNa)` |
| `/symtom/rygg-landrygg/akut-ryggont.astro` | `Medicinsk Kinesisk Massage` | `Massage i Nyköping (TuiNa)` |
| `/behandling/index.astro` | card link — check anchor text | Add "massage i Nyköping" to card copy |

Note: Don't update ALL anchors — over-optimizing looks unnatural. 2–3 strategic updates are enough.

---

### 3. /kontakt/ — no action needed

Investigation complete. `/kontakt/` has no editorial co-location of "massage" + "Nyköping":
- Meta description mentions only Nyköping as a location, no massage
- H1 is "Kontakta Oss"
- "massage" appears only inside the **booking form dropdown** (treatment selector field) — structural HTML proximity to location fields, not copy we placed

Google's inference is from form structure, not editable content. Do not change anything on /kontakt/.

---

## Execution Order

### Pre-step 0 — Investigate /kontakt/ (decide before executing 1–5)

Check whether `/kontakt/` contains "massage i nyköping" as a co-located phrase or just has the words appearing separately in different parts of the page.

- If **co-located phrase exists** (e.g. "boka massage i Nyköping"): rephrase to something neutral that preserves UX, e.g. "boka din tid" — only if it doesn't hurt the page's user purpose
- If **words appear separately** in different sections: no action needed — Google's inference, not a signal we placed
- Either way: `/kontakt/` should remain user-friendly and fulfill its purpose as a contact page

---

### Steps 1–5 (execute after pre-step 0 decision)

- [x] 0. Investigated /kontakt/ — **no action needed** (see section 3 above)
- [ ] 1. Update H1 in `medicinsk-kinesisk-massage.astro`
- [ ] 2. Rewrite hero intro paragraph with "massage i Nyköping" phrase early (first ~50 words of body copy)
- [ ] 3. Update anchor text on `/symtom/index.astro`
- [ ] 4. Update anchor text on `/symtom/rygg-landrygg/akut-ryggont.astro`
- [ ] 5. Review `/behandling/index.astro` card copy for massage+location signal

## Verification

- Deploy and submit URL via GSC → Inspect URL
- Monitor over 2–4 weeks:
  - `massage i nyköping` reappears with `/behandling/medicinsk-kinesisk-massage/`
  - `massage nyköping` shifts from homepage to massage page
- **Leading indicator:** `tcm massage` already ranks pos 8 on the massage page. It's a less competitive query so Google rewards improvements there first. If `tcm massage` moves from pos 8 → pos 4–5 after deploy, it's a sign Google is strengthening the page — `massage nyköping` movement should follow weeks later.

---

*Created: 2026-08-31*
*Data: `gsc-keywords-2026-08-30-225521.json`, `gsc-keywords-2026-08-05-223302.json`*
