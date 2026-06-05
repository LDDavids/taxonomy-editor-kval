# Docker

Šī konfigurācija palaiž Express lietotni un MongoDB. MongoDB dati glabājas Docker volume, tāpēc tie saglabājas starp palaišanas reizēm.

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

Lietotnē atver:

```text
http://localhost:3000/Data/index.html
```

Tur var eksportēt vai importēt visas projekta kolekcijas kopā, vai tikai vienu konkrētu kolekciju.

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
