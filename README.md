# Waitroam

Patients sit in clinics for hours because nobody can tell them when their turn will come.
Waitroam gives them a token on their phone with a live position and an expected time, so they can
wait wherever they like and come back when it is their turn.

![Patient, reception, doctor and TV screens](docs/design/00-overview-all-screens.png)

> In progress. See [docs/TASKS.md](docs/TASKS.md) for what is done and what is next.

## Stack

| Part   | Tools                                                    |
| ------ | -------------------------------------------------------- |
| Client | React, TypeScript, Vite, Tailwind CSS, TanStack Query    |
| Server | Node.js, Express, TypeScript, MongoDB with Mongoose, Zod |
| Tests  | Vitest, Supertest                                        |

## Run it locally

You need Node.js 22.12 or newer and MongoDB running on your machine.

```bash
git clone https://github.com/vansh720/waitroam.git
cd waitroam
npm install
cp server/.env.example server/.env
npm run dev
```

The app opens on http://localhost:5173 and the server runs on http://localhost:4000.

## Commands

| Command             | What it does                    |
| ------------------- | ------------------------------- |
| `npm run dev`       | Start the server and the client |
| `npm test`          | Run the tests                   |
| `npm run typecheck` | Check types in both apps        |
| `npm run lint`      | Check code quality              |
| `npm run format`    | Format every file               |
| `npm run build`     | Build both apps for production  |

## Structure

```
client/src
  app/          router and app-level setup
  components/   shared UI
  lib/          API client, query client
  pages/        one file per screen
  styles/       design tokens

server/src
  config/       environment and database
  lib/          logger, errors
  middleware/   error handling
  modules/      one folder per feature (routes, service, model)
  routes.ts     mounts every module under /api
```

A feature lives in one folder on the server, so adding one means adding a folder and one line in
`routes.ts`.
