# Hartman Fortress Oy — Uudistettu verkkosivusto (Esikatseluversio)

Kevyt, visuaalisesti pelkistetty ja kaksikielinen (FI / EN) yksisivuinen staattinen verkkosivusto **Hartman Fortress Oy:lle** (`hartmanfortress.fi`), toteutettu puhtaalla HTML5:llä, CSS3:lla ja natiivilla JavaScriptillä ilman WordPressiä, tietokantaa, lomakepalvelimia, evästeitä tai ulkoisia lisäosia.

## Rakenne (`site/`)
- `site/index.html` — Yksisivuinen suomenkielinen pääsivu (`#etusivu`, `#yritys`, `#sijoituskohteet`, `#tiimi`, `#yhteystiedot`)
- `site/tietosuojaseloste.html` — Tietosuojaseloste (päivitetty evästeettömälle ja lomakkeettomalle sivustolle)
- `site/en/index.html` — Single-page English version (`#top`, `#philosophy`, `#portfolio`, `#team`, `#contact`)
- `site/en/privacy.html` — Privacy Policy (EN)
- `site/images/` — Mustavalkoiseksi sävytetyt aidot arkkitehtuuri- ja muotokuvat sekä läpinäkyvät vaaleat ja tummat logovariantit (`-dark.png` & `-light.png`)

## Ennen tuotantojulkaisua (`hartmanfortress.fi`)
1. Poista `<meta name="robots" content="noindex, nofollow">` ja esikatselupalkki (`preview-ribbon`) HTML-tiedostoista.
2. Päivitä `site/robots.txt` sallimaan indeksointi (`Allow: /`).
3. Julkaise Firebase Hostingiin (`0 €/kk`, ei tarvita taustapalvelinta):
   ```powershell
   npx.cmd firebase-tools login
   npx.cmd firebase-tools deploy --only hosting
   ```
