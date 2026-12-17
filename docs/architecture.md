# Architecture

## nabu task

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant CLI as nabu CLI
  participant Cloudflared as cloudflared
  participant Access as Cloudflare Access
  participant Worker as Worker (nabu)
  participant D1 as Cloudflare D1

  User->>CLI: Runs a nabu task command
  CLI->>Cloudflared: Asks for the Access token of the Worker [exec]
  Cloudflared-->>CLI: Token, or not signed in
  CLI->>Access: Sends the request with the token [HTTPS/JSON]
  Access->>Access: Verifies the token
  Access->>Worker: Forwards the request [JWT]
  Worker->>Worker: Verifies the JWT (signature, iss, aud, exp)
  Worker->>Worker: Validates the task (shape, line limit, reason to cancel)
  Worker->>D1: Writes the task and its event in one batch [binding/SQL]
  D1-->>Worker: Rows
  Worker-->>CLI: Task [JSON]
  CLI-->>User: Result [JSON or markdown]
```

## Viewer

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant Browser
  participant Access as Cloudflare Access
  participant Worker as Worker (nabu)
  participant D1 as Cloudflare D1
  participant Meteo as Open-Meteo
  participant Feeds as RSS feeds

  User->>Browser: Opens the viewer
  Browser->>Access: Requests the page and the tasks [HTTPS]
  Access->>Access: Verifies the session
  Access->>Worker: Forwards the request [JWT]
  Worker->>Worker: Verifies the JWT (signature, iss, aud, exp)
  Worker->>D1: Reads every task [binding/SQL]
  D1-->>Worker: Rows
  Worker->>Meteo: Asks for the forecast at the place in its secrets, cached at the edge for 30 min [HTTPS/JSON]
  Meteo-->>Worker: Forecast
  Worker->>Feeds: Asks for each feed in the Worker's list, cached at the edge for 30 min [HTTPS/RSS]
  Feeds-->>Worker: Items
  Worker->>Worker: Cuts each item's HTML down to tags that run nothing
  Worker-->>Browser: Page [HTML], tasks, weather, and feed items [JSON]
```

## Preview

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant Just as just preview
  participant CF as Cloudflare API

  User->>Just: Runs [just]
  Just->>CF: Uploads a version as preview-nabu [HTTPS + wrangler login]
  CF->>CF: Verifies the wrangler login can edit Workers
  CF-->>Just: https://preview-nabu.gitt510.workers.dev
```

## Task contract

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant Agent as Agent (Claude Code + nabu:task skill)
  participant CLI as nabu CLI
  participant Access as Cloudflare Access
  participant Worker as Worker (nabu)
  participant D1 as Cloudflare D1

  User->>Agent: Asks for a task [chat]
  Agent->>CLI: Runs nabu task schema [exec]
  CLI->>Access: Requests the task contract [HTTPS]
  Access->>Worker: Forwards the request [JWT]
  Worker-->>CLI: Task contract [JSON Schema]
  CLI-->>Agent: Task contract [JSON]
  Agent->>CLI: Runs nabu task new with the task [exec/JSON]
  CLI->>Access: Sends the task [HTTPS/JSON]
  Access->>Worker: Forwards the request [JWT]
  Worker->>Worker: Validates the task against the task contract
  alt The task breaks the task contract
    Worker-->>CLI: 422 and every reason [JSON]
    CLI-->>Agent: Exit 2 and every reason [text]
  else The task meets the task contract
    Worker->>D1: Writes the task [binding/SQL]
    D1-->>Worker: Rows
    Worker-->>CLI: Task [JSON]
    CLI-->>Agent: Result [JSON]
  end
  Agent-->>User: Id and status [chat]
```

- `src/api/schema.ts` defines every rule a task must meet
- One deploy builds the Worker and the viewer page from `src/api/schema.ts`
- The nabu CLI passes the task to the API as it is, and checks no value
