# Hartman Fortress Oy — Uudistettu verkkosivusto (Esikatseluversio)

Kevyt, minimalistinen ja kaksikielinen (FI / EN) yksisivuinen staattinen verkkosivusto **Hartman Fortress Oy:lle** (`hartmanfortress.fi`), toteutettu puhtaalla HTML5:llä, CSS3:lla ja natiivilla JavaScriptillä ilman WordPressiä, tietokantaa, evästeitä tai ulkoisia lisäosia.

## Rakenne (`site/`)
- `site/index.html` — Yksisivuinen suomenkielinen pääsivu (`#etusivu`, `#yritys`, `#sijoituskohteet`, `#tiimi`, `#yhteystiedot`)
- `site/tietosuojaseloste.html` — Tietosuojaseloste (päivitetty evästeettömälle sivustolle)
- `site/en/index.html` — Single-page English version (`#top`, `#philosophy`, `#portfolio`, `#team`, `#contact`)
- `site/en/privacy.html` — Privacy Policy (EN)
- `site/images/` — Mustavalkoiseksi sävytetyt aidot valokuvat sekä läpinäkyvät vaaleat ja tummat logovariantit (`-dark.png` & `-light.png`)

## Keskeiset suunnitteluperiaatteet
- **Arkkitehtoninen mustavalkoinen kivi- ja linnailme:** Puhdas akromaattinen valkoisen, kivenharmaan (`#efefef`) ja syvän basaltin paletti, `Cormorant Garamond` + `Raleway` -typografia, 1 px hiusviivaruudukko ilman raskaita korttivarjoja.
- **Mustavalkoiset valokuvat ja läpinäkyvät logot:** Kaikki valokuvat yhtenäisessä harmaasävyssä. Kaikki logot (päälogo + kaikki 5 portfolioyhtiön logoa) toimivat ilman valkoisia taustalaatikoita sekä vaaleassa että tummassa tilassa.
- **Samsung Internet & tumma tila:** Natiivi `color-scheme: light dark` + `light-dark()` + `prefers-color-scheme`-vararatkaisu; pääkuva näkyy mobiilissa kirkkaana ja peittämättömänä.
- **Evästeetön ja esikatselusuojattu:** Ei analytiikkaa tai evästebanneria; esikatselussa `noindex, nofollow` + `robots.txt`.

## Ennen tuotantojulkaisua (`hartmanfortress.fi`)
1. Poista `<meta name="robots" content="noindex, nofollow">` ja esikatselupalkki (`preview-ribbon`) HTML-tiedostoista.
2. Päivitä `site/robots.txt` sallimaan indeksointi (`Allow: /`).
3. Kytke yhteydenottolomake (`site/js/contact.js`) kevyeen Google Cloud Run / Cloud Functions -sähköpostitoimitukseen.
4. Julkaise Firebase Hostingiin (`firebase.json` on valmiina):
   ```powershell
   npx.cmd firebase-tools login
   npx.cmd firebase-tools deploy --only hosting
   ```
