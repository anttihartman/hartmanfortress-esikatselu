# Hartman Fortress Oy — Uudistettu verkkosivusto (Esikatseluversio)

Kevyt, turvallinen ja kaksikielinen (FI / EN) staattinen verkkosivusto **Hartman Fortress Oy:lle** (`hartmanfortress.fi`), toteutettu puhtaalla HTML5:llä, CSS3:lla ja natiivilla JavaScriptillä ilman WordPressiä, tietokantaa, evästeitä tai ulkoisia lisäosia.

## Rakenne (`site/`)

### Suomi (FI)
- `site/index.html` — Etusivu (esittely, sijoituspilarit, nostot sijoituskohteista, tiimi ja yhteydenottokutsu)
- `site/sijoitusfilosofia.html` — Sijoitusfilosofia, toimintatapa, yhteistyömalli ja juuret Nastolassa
- `site/sijoituskohteet.html` — Sijoituskohteet (suodatettava näkymä: Kaikki / Yhtiöt / Kiinteistöt) ja Uusi sijoitus Oy
- `site/tiimi.html` — Tiimi ja neuvonantajaverkosto (Antti Hartman, Matti Pietilä, Joel Mäkelä)
- `site/yhteystiedot.html` — Yhteystiedot, viralliset yhtiötiedot ja yhteydenottolomake (esikatselutila ilman sähköpostilähetystä)
- `site/tietosuojaseloste.html` — Tietosuojaseloste (päivitetty evästeettömälle sivustolle ja yhteydenottolomakkeelle)

### English (EN)
- `site/en/index.html` — Home
- `site/en/philosophy.html` — Investment Philosophy & Approach
- `site/en/portfolio.html` — Portfolio & Investments
- `site/en/team.html` — Team & Advisors
- `site/en/contact.html` — Contact & Inquiry Form
- `site/en/privacy.html` — Privacy Policy

## Keskeiset periaatteet
- **Kivi- ja linnateema:** Arkkitehtoninen harmaa/luonnonkivi-paletti, natiivi vaalea ja tumma tila (`color-scheme: light dark` + `light-dark()` + `prefers-color-scheme`-vararatkaisu) erityisesti Samsung Internet -selainta varten.
- **Terävät logot kaikissa tiloissa:** Erilliset vaalea ja tumma linnoituslogoversio (`logo-fortress-dark.png` & `logo-fortress-light.png`) sekä tasalaatuinen vaalea logoalusta portfolioyhtiöiden logoille.
- **Mobiilikirkas pääkuva:** Pääkuva esitetään puhtaana ja peittämättömänä ilman raskasta tummaa kalvoa tekstin alla.
- **Evästeetön ja hakukone-estetty esikatselu:** Ei Google Analyticsia eikä evästebanneria. Esikatselu estää indeksoinnin (`noindex, nofollow` + `robots.txt`).

## Paikallinen tarkistus
```powershell
node dev-server.mjs
```

## Ennen tuotantojulkaisua (`hartmanfortress.fi`)
1. Poista `<meta name="robots" content="noindex, nofollow">` ja esikatselupalkki (`preview-ribbon`) HTML-tiedostoista.
2. Päivitä `site/robots.txt` sallimaan indeksointi (`Allow: /`).
3. Kytke yhteydenottolomake (`site/js/contact.js`) kevyeen Google Cloud Run / Cloud Functions -sähköpostipalveluun tai lomakepäätepisteeseen.
4. Julkaise Firebase Hostingiin:
   ```powershell
   npx.cmd firebase-tools login
   npx.cmd firebase-tools deploy --only hosting
   ```
