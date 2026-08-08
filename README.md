# Dee Dee Industries — website

Static marketing site for Dee Dee Industries (foundry: ingot moulds, slag pots, C.I. castings).

**STATUS: STAGING / CLIENT REVIEW — content is placeholder.**

All pages carry `<meta name="robots" content="noindex, nofollow">`. Remove that
tag on every page before pointing deedeeinds.com here.

## Before launch
- Replace all placeholder photos (search the HTML for `Photo slot` captions)
- Confirm real figures — plant capacity, max piece weight, monthly output, bays
- Add real address, phone, email (currently dummy values)
- Add certifications / client logos, or remove those blocks
- Wire up the enquiry form (currently front-end validation only, no backend)
- Confirm the About page milestone dates

## Local preview
`python -m http.server 8768`

No build step — plain HTML/CSS/JS.
