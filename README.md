# Project Explorer

Project Explorer ir kvalifikācijas darba ietvaros pielāgots rīks strukturētu elementu un to saistību pārvaldīšanai. Vienā projektā var, piemēram, sasaistīt komandas dalībniekus ar aktivitātēm un piederumiem, bet citā apkopot publikācijas un tajās aplūkotās problēmas.

## Iespējas

- Izveidot privātu projektu ar līdz sešām kolonnām un noteikt, starp kurām kolonnām var veidot saites.
- Katrai kolonnai definēt laukus, ieslēgt hierarhiju, grupēšanu vai kārtošanu un konfigurēt papildu tekstu no vairākiem laukiem, piemēram, `09:00 - 11:30`.
- Atlasīt elementus un izpētīt to saites. **OR** rāda saistības ar jebkuru atlasīto elementu, bet **AND** rāda saistības ar visiem atlasītajiem elementiem. Režīmu var iestatīt atsevišķi katram virzienam no atlases kolonnas uz rezultāta kolonnu.
- Katram atļautajam kolonnu pārim noteikt tiešo saišu skaitu, pie kura elementa mala kļūst zaļa.
- Kopīgot projektu ar skatīšanās saiti. Viesis var atlasīt elementus un apskatīt saites bez konta. Projektu un kopīgošanas saiti pārvalda īpašnieks.
- Administratora skatā meklēt lietotājus un atsaukt piekļuvi rīkam, saglabājot lietotāju projektus.

## Palaišana

Nepieciešams Docker ar Docker Compose. Lietotni palaiž no repozitorija saknes ar šo komandu.

```bash
docker compose up --build
```

Atver [Project Explorer](http://localhost:3000/Projects/). Piemērs **Team and Activities** ir pieejams bez konta un sākuma datu ielādes.

Šī komanda ielādē **Publications** piemēra sākuma datus tukšā datubāzē.

```bash
docker compose -f compose.yaml -f compose.seed.yaml run --rm seed
```

Privātiem projektiem saknes mapē izveido `.env` pēc [`.env.example`](.env.example) parauga un aizpildi `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID` un `AUTH0_AUDIENCE`. Pilna [Auth0 konfigurācija](README.Docker.md#auth0-sign-in-and-registration), [kopīgošanas atslēgas iestatīšana](README.Docker.md#project-explorer) un [administratora iestatīšana](README.Docker.md#user-administration) ir aprakstīta Docker instrukcijā.

## Koda struktūra

- `frontend/` — Vue un TypeScript saskarne.
- `backend/` — FastAPI, piekļuves pārbaudes un MongoDB datu glabāšana.
- `server/`, `views/` un `js/` — sākotnējais Express rīks un publikāciju datu saskarne. [Classic explorer](http://localhost:3000/Classic/) ir pieejams atsevišķi.

## Testi

Priekšgala vienībtestiem un būvējumam mapē `frontend/` izpildi `npm ci`, `npm run test:unit` un `npm run build`. [FastAPI un MongoDB testu komanda](README.Docker.md#project-explorer) ir Docker instrukcijā.

## Izcelsme un licence

Projekts balstīts uz LUMII SysLab sākotnējo taksonomijas rīku. Sākotnējā rīka autortiesību paziņojums un MIT licences teksts ir failā [LICENSE](LICENSE).
