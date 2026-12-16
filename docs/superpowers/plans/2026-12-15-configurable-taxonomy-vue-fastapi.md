# Pielāgojamu projektu izstrādes plāns ar Vue un FastAPI

> Izpildei pa posmiem izmanto Superpowers izpildes plāna prasmi. Katru posmu pabeidz ar norādīto pārbaudi un atsevišķu komitu.

**Mērķis.** Lietotājs izveido privātu projektu, konfigurē tā kolonnas un laukus, ievada elementus, nosaka atļautās saites un kopīgo projektu interaktīvai apskatei. Publikāciju datiem ir pieejama gatava veidne.

**Arhitektūra.** Vue 3, TypeScript un Vite nodrošina redaktoru un skatītāju. FastAPI un Pydantic nosaka API līgumu, validē rakstīšanu un pārbauda piekļuvi. MongoDB saglabā projektus ar PyMongo. Izsekošanu pārlūkā aprēķina viena testējama funkcija gan īpašniekam, gan viesim.

**Pamats.** Saskaņotā iecere ir īpašnieka rediģēts privāts projekts un viesis, kurš atzīmē elementus un apskata konkrētos saišu ceļus. Atsauces versija ir `publication` komits `0182400` un pašreizējās lokālās `Project Preview` izmaiņas. Pārnešanas avoti ir `js/projects/projectTrace.mjs`, `js/projects/projectData.mjs`, `tests/projectTrace.test.mjs` un esošā API maršruti. Priekšskatījuma kodu un sākotnējo LUMII kodu uzskaita atsevišķi no tālāk patstāvīgi izstrādātā.

## Tvērums un tehniskie lēmumi

- Pirmajā laidienā atbalsta jaunu tukšu projektu un publikāciju veidni. Izmēģinājuma scenāriji ir komandas aktivitātes un publikāciju izpēte.
- Kolonnu secība nosaka izkārtojumu. Saišu noteikumi nosaka atļautos kolonnu pārus. Saites var izsekot abos virzienos. Pirmais skats rāda tiešos ceļus un ceļus ar vienu starpelementu, izlaižot atgriešanos sākuma kolonnā. Vairāku atlasītu elementu ceļus apvieno, atkārtotus rezultāta elementus izceļ vienreiz un saglabā atšķirīgos ceļus.
- Sākotnējie lauku tipi ir teksts, vesels skaitlis, datums, HTTP(S) URL un tekstu saraksts. Pēdējais noder publikāciju autoriem. Hierarhiju ieslēdz kolonnas līmenī. Hierarhijas vecākelementu uzskaita atsevišķi no izpētes saitēm.
- Pirmajam laidienam paredzēts viens īpašnieks un īpašnieka atsaucama skatīšanās saite. Skatītājam var būt vai nebūt konts. Saite piešķir tikai lasīšanas piekļuvi. Pierakstīšanās nodrošinātāju izvēlas pirms 3. posma. Produkcijā paredz serverī pārbaudītu identitāti un sesiju, piemēram, ar OpenID Connect nodrošinātāju. [OWASP piekļuves pārbaudes ieteikumi](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- Nelieliem projektiem viena MongoDB projekta dokumenta izmaiņas saglabā ar vienu nosacītu atjauninājumu, kas pārbauda īpašnieku un versiju. Pārsniedzot atbalstīto dokumenta izmēru, API atgriež `413`. Ja reālie dati tuvojas MongoDB 16 MiB robežai, izvērtē modeļa sadalīšanu atsevišķās kolekcijās. [MongoDB atomārie atjauninājumi](https://www.mongodb.com/docs/manual/core/write-operations-atomicity/) · [MongoDB izmēra ierobežojums](https://www.mongodb.com/docs/manual/reference/limits/#bson-documents)
- PDF analīze, pārklājuma statistika un vecā skata hierarhijas konteksta un `AND`/`OR` filtru paplašinājumi ir atsevišķi publikāciju laidiena lēmumi. Pirms vecās lietotnes atslēgšanas fiksē, ko pārnes un ko saglabā tikai vecajā versijā.

## Datu un API līgums

| Modelis | Sākotnējie lauki |
|---|---|
| `ProjectContent` | `name`, secīgs `columns` masīvs, `items`, `linkRules`, `links` |
| `Column` un `FieldDefinition` | Kolonnai `id`, `name`, `hierarchical`, `fields`. Laukam `id`, `label`, `type`, `required`. |
| `Item` | `id`, `columnId`, `title`, `values` pēc lauka ID, pēc izvēles `parentId` tajā pašā kolonnā |
| `LinkRule` un `Link` | Noteikumam `id`, `label`, `fromColumnId`, `toColumnId`. Saitei `id`, `ruleId`, `fromItemId`, `toItemId`. |
| `Project` | Serverī ģenerēts `id`, serverī noteikts `ownerId`, `revision`, `schemaVersion` un `content`. Kopīgošanas dati pieejami tikai serverim. |

Pydantic modeļi nosaka API formu. No OpenAPI ģenerē TypeScript transporta tipus un būvēšanas pārbaudē konstatē novirzes. Nosaukumu maiņa saglabā ID. Validācija novērš dublētus ID un saites, neatbilstošus lauku tipus, trūkstošas atsauces un hierarhijas ciklus. Ja īpašnieks dzēš saistītu elementu, kolonnu vai lauku ar vērtībām, redaktors parāda ietekmi. Dzēšana un atkarīgo datu izmaiņas tiek iesniegtas vienā validētā saglabāšanas operācijā. [FastAPI atbildes modeļi](https://fastapi.tiangolo.com/tutorial/response-model/)

| Operācija | Līgums |
|---|---|
| `GET /api/examples/{key}` | Publiski demonstrācijas dati. `key` ir `team` vai `publications`. Avots ir repozitorija paraugdatu kopija. |
| `GET /api/projects`, `POST /api/projects` | Autentificēta lietotāja projektu saraksts vai jauna projekta izveide. `POST` pieņem `{name, templateKey?}`. Sākumā projekts ir tukšs, 4. posmā pievieno `publications` veidni. Īpašnieku nosaka no sesijas. |
| `GET /api/projects/{id}`, `PUT /api/projects/{id}` | Īpašnieks saņem vai aizstāj projekta saturu. `PUT` sagaida `{revision, content}` un atgriež `409` novecojušai versijai. |
| `POST /api/projects/{id}/share`, `DELETE /api/projects/{id}/share` | Īpašnieks izveido vai nomaina aktīvo skatīšanās saiti un var to atsaukt. |
| `POST /api/shared/resolve` | Pēc skatīšanās marķiera saņemšanas pieprasījuma ķermenī atgriež tikai skatāmo saturu. Nederīgai vai atsauktai saitei atgriež `404`. |

## Izstrādes posmi

### 1. Atkārtojama sākumversija un strādājošs priekšskatījums

**Faili.** `frontend/package.json`, `frontend/src/features/projects/ProjectView.vue`, `frontend/src/features/projects/trace.ts`, `frontend/src/features/projects/trace.test.ts`, `backend/pyproject.toml`, `backend/app/main.py`, `backend/app/projects/models.py`, `backend/tests/test_examples.py`.

- [ ] Fiksē LUMII sākuma komitu, lokālās priekšskatījuma izmaiņas un pašreizējo lietotnes palaišanas kārtību. Palaid `node --test tests/projectTrace.test.mjs`, lai iegūtu salīdzinājumu pirms pārejas.
- [ ] Uzraksti testus jaunajam API un TypeScript izsekošanai. Nezināms piemērs dod `404`. Annas atlasē ir abi ceļi līdz kompasam. Orientēšanās atlasē atkārtoti neienāk citas aktivitātes caur dalībnieku vai piederumu.
- [ ] Izveido Vue un FastAPI blakus Express. Sāc ar `team` piemēru. Pārnes izsekošanas funkciju kā `traceProject(content, selectedIds): TracePath[]`, kur ceļš satur sakārtotus elementu ID. Vue komponente ģenerē kolonnas no API satura.
- [ ] Palaid `pytest` mapē `backend/` un `npm run test:unit` un `npm run build` mapē `frontend/`. Pārbaudi pārlūkā atlasi un rezultātu notīrīšanu.

### 2. Īpašnieka projektu izveide un rediģēšana

**Faili.** `backend/app/projects/routes.py`, `backend/app/projects/repository.py`, `backend/app/projects/validation.py`, `backend/tests/test_project_validation.py`, `backend/tests/test_projects_api.py`, `frontend/src/features/projects/ProjectEditor.vue`, `frontend/src/features/projects/ColumnEditor.vue`, `frontend/src/features/projects/ItemEditor.vue`, `frontend/src/features/projects/LinkEditor.vue`.

- [ ] Uzraksti testus lauku validācijai, neesošiem saišu galiem, nepareizam kolonnu pārim, hierarhijas ciklam un diviem saglabāšanas pieprasījumiem ar vienu `revision`. Otrajam jādod `409`, saglabājot pirmā pieprasījuma rezultātu.
- [ ] Izveido projekta izveides, lasīšanas un saglabāšanas operācijas. Piekļuves loģikai izmanto identitātes atkarību, ko var aizstāt tikai testos. Produkcijas maršruti bez pārbaudītas identitātes piekļuvi liedz.
- [ ] Izveido redaktoru kolonnu un lauku konfigurēšanai, elementu ievadei un saišu izveidei vai noņemšanai. Kļūdainas saglabāšanas gadījumā saglabā lietotāja ievadīto melnrakstu saskarnē.
- [ ] Integrācijas testā saglabā komandas projektu no tukšas lapas, pārlādē to un maini kolonnu secību. Esošajām saitēm joprojām jāatgriež tie paši ceļi.

### 3. Pierakstīšanās un viesa skats

**Faili.** `backend/app/auth/session.py`, `backend/app/projects/sharing.py`, `backend/tests/test_project_access.py`, `frontend/src/features/projects/ShareDialog.vue`, `frontend/src/features/projects/GuestProjectView.vue`.

- [ ] Testā pārbaudi divus atšķirīgus lietotājus, anonīmu viesi un īpašnieku. Svešs konts nevar lasīt privātu projektu pēc ID vai to mainīt. Ar aktīvu skatīšanās saiti viesis saņem saturu, bet rakstīšanas pieprasījums tiek noraidīts. Pēc saites atsaukšanas nākamais lasīšanas pieprasījums tiek noraidīts.
- [ ] Pieslēdz izvēlēto pierakstīšanās risinājumu. Pārbaudi īpašnieku serverī visām rediģēšanas un piekļuves pārvaldības darbībām. Ja rakstīšanas autorizācijai izmanto sesijas sīkfailu, aizsargā rakstīšanas pieprasījumus pret CSRF.
- [ ] Izveido kopīgošanas dialogu un viesa skatu. Glabā tikai skatīšanās marķiera kontrolsummu, saites marķieri nodod ar URL fragmentu un API pieprasījuma ķermeni. Marķieri neiekļauj žurnālos vai API atbildēs pēc izveides. Viesa atlasi glabā skatītāja pārlūkā.
- [ ] Pārbaudi scenāriju divās neatkarīgās pārlūka sesijās. Viesis atver saiti un izseko Annas aktivitātes. Pēc saites nomaiņas vecā saite nedarbojas, jaunā darbojas.

### 4. Datu pārnešana un publikāciju veidne

**Faili.** `backend/app/projects/legacy_import.py`, `backend/app/projects/templates.py`, `backend/tests/test_legacy_import.py`, `frontend/src/features/projects/CreateProjectDialog.vue`. Esošie avoti ir `/api/data`, `/api/export` un `data/datajs_seed_data/`.

- [ ] Uzraksti pārnešanas testu ar zināmu publikāciju, kas sasaistīta ar problēmas un risinājuma pazīmi. Pārbaudi nosaukumus, autorus, gadu, URL, vecākelementus, prasību grupas un visas trīs saišu kolekcijas. Testē arī neatrisinātu atsauci un identisku atkārtotu importu.
- [ ] Izveido vienvirziena pārveidotāju no normalizēta vecā satura uz `ProjectContent`. Atšķir vecos identifikatorus no jaunajiem un visur konsekventi pārraksti atsauces. Grupām saglabā nosaukumu un sasaisti ar prasību. Tukšā veidnē sagatavo kolonnas, laukus un saišu noteikumus.
- [ ] Vispirms izpildi sauso pārbaudi atsevišķai kopijai. Ziņojumā norādi elementu un saišu skaitu, dublikātus un neatrisinātās atsauces. Pārcelšana raksta jaunu projektu un identificē importu pēc avota kopas un tās versijas, lai atkārtojums neradītu dublikātus vai nepārrakstītu īpašnieka jaunākās izmaiņas.
- [ ] Pievieno publikāciju veidnes izvēli projekta izveides dialogā un demonstrācijas datus maršrutam `GET /api/examples/publications`. Pārbaudi, ka jauna projekta rediģēšana neietekmē veidni vai citus no tās izveidotos projektus.
- [ ] Ar repozitorija sākumdatiem salīdzini ierakstu un saišu skaitu ar pārnešanas avotu. Pārbaudi scenāriju `Publikācija → Problēmas pazīme → Prasība` jaunajā Vue skatā.

### 5. Pārslēgšana, dokumentācija un versijas nodošana

**Faili.** `compose.yaml`, jaunie priekšpuses un servera būves faili, `README.Docker.md`, `frontend/e2e/project-flow.spec.ts`. Darba tehnisko dokumentāciju veido līdztekus 1.–5. posmam.

- [ ] Pievieno jaunās lietotnes palaišanu ar Docker Compose. Pārbaudi atsevišķi no vecās datubāzes. Uzraksti gala scenāriju projekta izveidei, viesa skatam, atsaukšanai un publikāciju datu pārnešanai.
- [ ] Pirms pārslēgšanas izveido vecās datubāzes rezerves kopiju, izmēģini atjaunošanu un fiksē vecās versijas palaišanas komandu. Pārslēdz tikai pēc abu demonstrācijas scenāriju pārbaudes.
- [ ] Ja vajag atgriezties, atver veco lietotni ar tās datu kopiju. Saglabā arī jaunās datubāzes kopiju ar visām pēc pārslēgšanas veiktajām izmaiņām. Veco lietotni pēc pārslēgšanas neizmanto paralēlai to pašu datu rediģēšanai.
- [ ] Tikai pēc funkciju pārbaudes izvērtē veco fiksēto skatu, Express maršrutu un palīgskriptu izņemšanu no jaunās palaišanas. Vecā arhīva un datubāzes dzēšana ir atsevišķs lēmums.

## Kvalifikācijas darba pierādījumi

| Darba daļa | Ko sagatavot izstrādes gaitā |
|---|---|
| Prasību specifikācija | Numurē projekta konfigurācijas, izsekošanas, piekļuves un pārnešanas prasības. Katrai pievieno pārbaudāmu pieņemšanas kritēriju. |
| Zema līmeņa projektējums | Apraksti datu struktūras un ierobežojumus, saišu ceļu aprēķinu ar piemēru, īpašnieka un viesa tiesību pārbaudes un importēto ID kartēšanu. Pamato Vue, FastAPI un MongoDB lomas. |
| Testēšanas dokumentācija | Saglabā testu gadījumus, ievaddatus, sagaidītos un faktiskos rezultātus. Vienībtestē īpaši izsekošanu, validāciju un datu pārveidošanu. Ar API un pārlūka testiem pārbaudi visu lietotāja scenāriju. |
| Paskaidrojošais teksts | Apraksti projekta organizāciju, kvalitātes nodrošināšanu, konfigurāciju pārvaldību un darbietilpības novērtējumu. Saglabā izstrādes posmus un testu rezultātus. |
| Patstāvīgais ieguldījums un apjoms | Norādi LUMII avotu un sākuma versiju, uzskaiti pārņemto un nošķir paša izstrādāto. Fiksē MI izmantošanu atbilstoši LU kārtībai. Vismaz trīs personmēnešu normatīvo darbietilpību pamato par faktiski patstāvīgi izstrādāto apjomu. |

## Pārbaudes pirms nodošanas

- Komandas projektu var izveidot no tukša projekta un atkārtoti atvērt pēc pārlādes. Kolonnu pārvietošana nepārrauj saites.
- Vienību un API testi apliecina, ka nederīga konfigurācija, saite uz sveša projekta elementu un novecojis saglabāšanas pieprasījums nesabojā iepriekš saglabāto stāvokli.
- Viesis redz abus ceļus līdz kompasam ar aktīvu saiti. Viesa atlase ir neatkarīga no īpašnieka atlases. Atsauktu saiti vēlreiz atvērt nevar.
- Importa ziņojums izskaidro katru atšķirību no vecajiem datiem. Atkārtots imports neveido dublikātus. Publikāciju skatā ir pārbaudāmas pārnestās saites.
- No tīras darba kopijas ir reproducējama palaišana un testu izpilde. Vecais datu avots ir saglabāts un dokumentēta atgriešanās pie vecās versijas.
