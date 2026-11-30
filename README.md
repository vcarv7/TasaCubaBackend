# TasaCuba API

API proxy en Node.js que unifica las principales tasas de cambio de Cuba en una
sola respuesta JSON. Agrega, normaliza y cachea datos de elTOQUE, QvaPay y el
Banco Central de Cuba, de modo que el cliente no tenga que lidiar con tres
APIs distintas, tres formatos y tres esquemas de autenticación.

![Node](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/express-5.x-000000?logo=express&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

## Características

- **Tres fuentes en un solo endpoint** — TRMI informal, mercado P2P y tasa oficial.
- **Fallos aislados** — si una fuente cae, las demás siguen respondiendo.
- **Caché en memoria con TTL** — respeta los límites de cada proveedor.
- **Timeouts explícitos** — ninguna petición externa bloquea más de 8 segundos.
- **Cero dependencias de infraestructura** — Express y dotenv, nada más.

## Endpoints

### `GET /`

Índice de la API: nombre del servicio y rutas disponibles.

```json
{
  "name": "TasaCuba API",
  "status": "ok",
  "endpoints": {
    "health": "/api/health",
    "rates": "/api/rates"
  }
}
```

### `GET /api/health`

Verificación de disponibilidad del servicio.

```json
{
  "status": "ok",
  "message": "Tasa backend funcionado"
}
```

### `GET /api/rates`

Tasas consolidadas de las tres fuentes.

```json
{
  "updated_at": "2026-11-30T21:24:09.638Z",
  "rates": {
    "eltoque": {
      "usd": 120.5,
      "eur": 87.3,
      "mlc": 45
    },
    "qvapay": {
      "cup": 1179.3659,
      "buy": 1177.7744,
      "sell": 1179.7897,
      "count": 447,
      "window_hours": 24
    },
    "bcc": {
      "valueTasaEspecial": 879,
      "valueTasaOficial": 24,
      "valueTasaPublica": 120
    }
  },
  "sources_status": {
    "eltoque": "ok",
    "qvapay": "ok",
    "bcc": "ok"
  }
}
```

El endpoint **siempre responde `200`**. El estado de cada fuente se informa por
separado en `sources_status`:

| Valor     | Significado                                     |
| --------- | ----------------------------------------------- |
| `ok`      | La fuente respondió y el dato fue procesado     |
| `error`   | La consulta falló; el objeto de tasas es `null` |
| `pending` | La fuente aún no fue consultada                 |

## Fuentes de datos

| Fuente              | Endpoint                                   | Auth       | Caché  | Notas                                       |
| ------------------- | ------------------------------------------ | ---------- | ------ | ------------------------------------------- |
| elTOQUE (TRMI)      | `tasas.eltoque.com/v1/trmi`                | Bearer JWT | 5 min  | Límite de 2 req/min y 5.000 req/mes         |
| QvaPay (P2P)        | `api.qvapay.com/p2p/averages`              | Ninguna    | 5 min  | Promedio de operaciones completadas en 24 h |
| Banco Central (BCC) | `api.bc.gob.cu/v1/tasas-de-cambio/activas` | Ninguna    | 15 min | Publicación diaria                          |

> elTOQUE expone el euro con el código `ECU`. La API lo normaliza a `eur`.

## Requisitos

- Node.js 20 o superior (probado en 26)
- pnpm

## Instalación

```bash
git clone <url-del-repositorio>
cd TasaCubaBackend
pnpm install
cp .env.example .env
```

Editá `.env` y completá el token:

```bash
ELTOQUE_API_TOKEN=eyJhbGciOi...
```

## Ejecución

```bash
pnpm dev     # desarrollo, con recarga automática
pnpm start   # producción
```

El servidor escucha en `http://localhost:3000` por defecto.

## Variables de entorno

| Variable            | Requerida | Descripción                              |
| ------------------- | --------- | ---------------------------------------- |
| `ELTOQUE_API_TOKEN` | Sí        | JWT de la API de elTOQUE                 |
| `PORT`              | No        | Puerto del servidor (por defecto `3000`) |

### Cómo obtener el token de elTOQUE

El acceso a la API de la TRMI es gratuito pero requiere solicitud. Se llena un
formulario en elTOQUE indicando el uso previsto y el token se entrega en un
plazo de dos a tres días. Sin él, la fuente queda en
`sources_status.eltoque = "error"` mientras el resto del servicio funciona con
normalidad.

## Estructura del proyecto

```
.
├── index.js              # Servidor Express y definición de rutas
├── lib/
│   └── cache.js          # Helper de caché en memoria con TTL
├── services/
│   ├── bancoCentral.js   # Tasa oficial del BCC
│   ├── elToque.js        # TRMI del mercado informal
│   └── qvaPay.js         # Promedio P2P de QvaPay
├── .env.example
└── package.json
```

Cada servicio exporta una única función asíncrona que devuelve datos ya
normalizados. La lógica de caché y de timeout es uniforme y se apoya en
`lib/cache.js`.

## Caché

La caché es en memoria, por proceso, y se evalúa de forma perezosa: no hay
temporizadores ni refrescos en segundo plano. Un dato se vuelve a pedir solo
cuando alguien consulta el endpoint después de vencido su TTL.

Los errores no se cachean, de modo que una fuente que falla se reintenta en la
siguiente petición.

## Despliegue

El repositorio incluye un `Dockerfile` y un `fly.toml` listos para
[Fly.io](https://fly.io).

```bash
fly apps create tasacubabackend
fly secrets set ELTOQUE_API_TOKEN=eyJ... --app tasacubabackend
fly deploy
```

La imagen parte de `node:24-alpine` e instala dependencias con pnpm respetando
el lockfile. El token **nunca** viaja dentro de la imagen: `.dockerignore`
excluye `.env` y el valor se inyecta como secret en tiempo de ejecución.

`fly.toml` define el health check sobre `/api/health` y arranca la máquina bajo
demanda (`min_machines_running = 0`). Si preferís mantenerla siempre encendida
—y conservar la caché en memoria—, cambiá ese valor a `1`.

### Docker local

```bash
docker build -t tasacuba .
docker run -p 3000:3000 -e ELTOQUE_API_TOKEN=eyJ... tasacuba
```

## Notas de despliegue

- Definí `ELTOQUE_API_TOKEN` en el entorno del servidor; `.env` es solo para
  desarrollo local y está excluido del repositorio.
- Si el servicio corre dentro de Cuba, verificá la conectividad hacia
  `tasas.eltoque.com`: el dominio `eltoque.com` está sujeto a bloqueos de red
  intermitentes. El endpoint de la API suele responder, pero conviene probarlo
  desde el servidor final antes de publicar.

## Aviso sobre los datos

Este proyecto es únicamente un agregador. Las tasas que sirve provienen de
terceros y no son propiedad del autor:

- **elTOQUE** — exige ser citado como fuente de los datos y prohíbe
  redistribuir su API a terceros.
- **QvaPay** — los promedios P2P pertenecen a su plataforma.
- **Banco Central de Cuba** — información pública oficial.

La licencia MIT cubre el código fuente, no los datos ni las marcas.

## Licencia

MIT © 2026 Victor Cardoso

Consultá el archivo [LICENSE](LICENSE) para el texto completo.
