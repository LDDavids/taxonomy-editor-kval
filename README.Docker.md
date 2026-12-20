# Docker

Šī konfigurācija palaiž Express lietotni, Vue un FastAPI rīku Project Explorer un MongoDB. MongoDB dati glabājas Docker volume, tāpēc tie saglabājas starp palaišanas reizēm.

## Palaišana

```bash
docker compose up --build
```

Pēc starta atver:

```text
http://localhost:3000
```

API ir pieejams:

```text
http://localhost:3000/api/data
```

## Project Explorer

The [home page](http://localhost:3000/) opens the Project Explorer project list. Open a project from **My Projects**, **Examples**, or **Saved in this browser**. Use **All projects** to return to the list. The [classic explorer](http://localhost:3000/Classic/) is available from the project list. The Publications example reads the existing MongoDB data through the classic API, and its record editing buttons still open the classic forms.

Sign in and use **New project** to define your own columns and allowed links, or **Make a copy** to customize an example. Custom projects appear under **My Projects** and are stored in MongoDB. Only the signed-in owner can open or edit them.

Earlier projects still appear under **Saved in this browser**. Open one while signed in and choose **Save a copy to my account**. The browser copy stays available in read-only mode.

Open a project you own and select **Share project → Create viewing link → Copy link**. Anyone with the link can open the shared project, select items and explore their connections. To end access, open **Share project** again and select **Revoke link**. **Replace viewing link** issues a fresh link and invalidates the previous one.

Set `SHARE_LINK_SECRET` in the server's environment to a random 32-byte key encoded as 64 hex characters
(generate it with `python -c "import secrets; print(secrets.token_hex(32))"`). Keep the key across rebuilds.
Links created with this key are displayed when the owner reopens **Share project**. Earlier links still work.
Replace an earlier link to get an address that the dialog can display later.

For frontend checks, run `npm ci`, `npm run test:unit`, and `npm run build` in `frontend/`. To run the FastAPI tests including the ownership checks against a temporary MongoDB database, use `docker compose exec -T -e TEST_PROJECT_MONGO_URI=mongodb://mongodb:27017 explorer python -m unittest discover -s tests`.

## Auth0 sign-in and registration

1. In Auth0, create a **Single Page Application** and enable a database connection with sign-ups.
2. Set **Allowed Callback URLs** and **Allowed Logout URLs** to `http://localhost:3000/Projects/`. Set **Allowed Web Origins** to `http://localhost:3000`.
3. Create an Auth0 API with the **RS256** signing algorithm. Use its identifier as `AUTH0_AUDIENCE` and the SPA's Domain and Client ID as `AUTH0_DOMAIN` and `AUTH0_CLIENT_ID` in the project root's `.env`. These settings are public. Use the domain without `https://` or a trailing slash.
4. Run `docker compose up -d --build` and open [Project Explorer](http://localhost:3000/Projects/). **Sign up** opens Auth0 Universal Login. On the first successful sign-in, FastAPI creates the user in `taxonomy_explorer.users`. New private projects are stored in `taxonomy_explorer.projects`.

The Auth0 Vue SDK uses an access token for `PUT /Projects/api/users/me`. FastAPI checks the token's signature, issuer, audience, expiration, and application before saving a user. [Auth0 Vue guide](https://developer.auth0.com/resources/guides/spa/vue/basic-authentication/v2-javascript) · [Auth0 API token validation](https://auth0.com/docs/secure/tokens/access-tokens/validate-access-tokens)

### User administration

Set `AUTH0_ADMIN_SUBJECTS` to the administrators' Auth0 User IDs, separated by commas. Use the full **User ID**
from the Auth0 dashboard, such as `auth0|example`. Recreate the Explorer service after updating its environment.
Sign in as an administrator and open **Manage users** from the project list. Search by Auth0 User ID or the local
account ID. The list shows up to 50 matching accounts that have used the tool.

**Revoke access** disables private account operations and the viewing links for the user's projects. The Auth0
account and project records are retained. The action is unavailable for configured administrators.

## AI funkcija

Lietotne strādā arī bez AI atslēgas. Lai ieslēgtu Google AI Studio / Gemini izsaukumus, izveido `.env` failu pēc `.env.example` parauga:

```env
AI_ENABLED=true
AI_PROVIDER=google
GOOGLE_AI_API_KEY=your_google_ai_studio_key
AI_MODEL=gemini-flash-latest
```

Pārbaude:

```bash
curl http://localhost:3000/api/ai/status
curl -X POST http://localhost:3000/api/ai/generate -H "Content-Type: application/json" -d "{\"prompt\":\"Explain how AI works in a few words\"}"
```

## Sākuma datu ielāde

Pilnos seed datus no `data/datajs_seed_data` ielādē tikai tad, kad to palaiž manuāli:

```bash
docker compose -f compose.yaml -f compose.seed.yaml run --rm seed
```

Šī komanda ielādē datus tikai tukšā datubāzē. Ja datubāzē jau ir rediģēti dati, seed skripts apstāsies un neko nepārrakstīs.

Ja tiešām gribi apzināti pārrakstīt esošos datus ar seed failiem:

```bash
docker compose -f compose.yaml -f compose.seed.yaml run --rm -e FORCE_SEED=true seed
```

## Pilnīga atiestatīšana

Ja gribi izmest esošo MongoDB volume un sākt no tukšas datubāzes:

```bash
docker compose down -v
docker compose up --build
```

## Export / import

Sākotnējā rīka kolekcijas var eksportēt caur `GET /api/export` vai `GET /api/export/:collection`. Importam izmanto `POST /api/import` vai `POST /api/import/:collection`.

Vienas kolekcijas exports ir JSONL formātā: viens dokuments katrā rindā, līdzīgi kā `mongoexport` noklusējuma JSON izvade. Visu kolekciju exports ir viens JSON fails ar `collections` objektu.

Ja gribi lietot MongoDB rīku tieši konteinerī, piemērs:

```bash
docker compose exec mongodb mongoexport --db Test1 --collection taxonomy --out /tmp/taxonomy.json
docker compose cp mongodb:/tmp/taxonomy.json ./taxonomy.json
```

## Izmantotā datu mape

Seed Compose fails izmanto pilno datu mapi:

```text
data/datajs_seed_data
```

To var mainīt `compose.seed.yaml` pie `seed.environment.SEED_DATA_DIR`.
