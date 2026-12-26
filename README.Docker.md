# Docker

Šī konfigurācija palaiž Project Explorer ar Vue saskarni, FastAPI un MongoDB. MongoDB dati glabājas Docker sējumā un saglabājas starp palaišanas reizēm.

## Palaišana

```bash
docker compose up --build --remove-orphans
```

Pēc starta atver:

```text
http://localhost:3000
```

FastAPI dokumentācija ir pieejama [API dokumentācijas lapā](http://localhost:3000/docs).

## Project Explorer

The [home page](http://localhost:3000/) opens the Project Explorer project list. Open a project from **My Projects**, **Examples**, or **Saved in this browser**. Use **Home** to return to the list. **Publications** and **Team and Activities** are included as read-only examples and are available without seeding MongoDB.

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
4. Run `docker compose up -d --build` and open [Project Explorer](http://localhost:3000/Projects/). **Sign up** opens Auth0 Universal Login. Project Explorer opens the account automatically after sign-in.

When an account opens, FastAPI uses Auth0's `/userinfo` endpoint to store the verified email for administrator searches. Accounts without a stored email are searchable by account ID. Project ownership follows the same Auth0 account when its email address changes. [Auth0 UserInfo setup](https://support.auth0.com/center/s/article/troubleshooting-issues-with-utilizing-the-userinfo-endpoint)

### Keep users signed in after a page reload

1. In the Auth0 SPA application's **Settings**, enable **Refresh Token Rotation**. Under **Advanced Settings → Grant Types**, enable **Refresh Token**.
2. In **Applications → APIs → Taxonomy Editor API → Settings → Access Settings**, enable **Allow Offline Access** for the custom API configured as `AUTH0_AUDIENCE`.
3. If an older Explorer build is running, run `docker compose up -d --build explorer`. Sign out, sign in again to obtain a refresh token, and reload `/Projects/`. The private project list should reopen without a sign-in prompt.

The Vue SDK stores tokens in the browser's `localStorage` and uses a rotating refresh token when it needs a new access token. If the refresh token is unavailable or expired, sign in again. Browser storage is accessible to page scripts. [Auth0 SPA refresh-token setup](https://support.auth0.com/center/s/article/How-to-Use-Refresh-Tokens-in-a-SPA) · [Auth0 notes on browser token storage](https://support.auth0.com/center/s/article/Why-is-authentication-lost-after-refreshing-my-SPA)

### User administration

Set `AUTH0_ADMIN_SUBJECTS` to the administrators' Auth0 User IDs, separated by commas. Use the full **User ID**
from the Auth0 dashboard, such as `auth0|example`. Recreate the Explorer service after updating its environment.
Sign in as an administrator and select **Manage users** from the account menu. Search by email address, Auth0 User ID, or local account ID. The list shows up to 50 matching accounts that have used the tool. Accounts without a synchronized email are still searchable by ID.

**View projects** shows the selected user's projects. **Delete** permanently removes the selected project after confirmation and invalidates its viewing link.

**Revoke access** disables private account operations and the viewing links for the user's projects. The Auth0
account and project records are retained. The action is unavailable for configured administrators.

## Pilnīga atiestatīšana

Ja gribi izmest esošo MongoDB volume un sākt no tukšas datubāzes:

```bash
docker compose down -v
docker compose up --build --remove-orphans
```
