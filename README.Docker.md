# Docker

Šī konfigurācija palaiž divus servisus: Express lietotni un MongoDB. Pirms lietotnes starta `seed` serviss aizpilda MongoDB ar pilnajiem datiem no `data/datajs_seed_data`.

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

## Datu pārsēšana

Ja gribi no jauna ielādēt pilnos seed datus, notīri MongoDB volume un palaid vēlreiz:

```bash
docker compose down -v
docker compose up --build
```

## Izmantotā datu mape

Pēc noklusējuma Compose izmanto pilno datu mapi:

```text
data/datajs_seed_data
```

To var mainīt `compose.yaml` pie `seed.environment.SEED_DATA_DIR`.
