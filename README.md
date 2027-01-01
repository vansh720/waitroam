# Waitroam

[![CI](https://github.com/vansh720/waitroam/actions/workflows/ci.yml/badge.svg)](https://github.com/vansh720/waitroam/actions/workflows/ci.yml)

Patients sit in clinics for hours because nobody can tell them when their turn will come.
Waitroam gives them a token on their phone with a live position and an expected time, so they can
wait wherever they like and come back when it is their turn.

![Patient, reception, doctor and TV screens](docs/design/00-overview-all-screens.png)

**Try it: [waitroam.vercel.app](https://waitroam.vercel.app)**

1. Take a token as a patient at [/c/aarogya-clinic](https://waitroam.vercel.app/c/aarogya-clinic).
2. In another window, [sign in](https://waitroam.vercel.app/login) as reception with
   `desk@aarogya.example` and `waitroam-demo`, then call that patient.
3. Watch the phone page change at once, and the
   [waiting room TV](https://waitroam.vercel.app/tv/aarogya-clinic) too.

The first visit may take up to a minute, because the free server sleeps when nobody uses it. Everyone
can sign in to this demo clinic, so please do not enter a real name or number.

[docs/TASKS.md](docs/TASKS.md) shows how it was built, step by step.

## Stack

| Part   | Tools                                                    |
| ------ | -------------------------------------------------------- |
| Client | React, TypeScript, Vite, Tailwind CSS, TanStack Query    |
| Server | Node.js, Express, TypeScript, MongoDB with Mongoose, Zod |
| Live   | Socket.IO                                                |
| App    | Service worker with Workbox, Web Push                    |
| Tests  | Vitest, Supertest, GitHub Actions                        |
| Hosts  | Vercel, Render, MongoDB Atlas, all on free plans         |

## Run it locally

You need Node.js 22.12 to 24 and MongoDB running on your machine.

```bash
git clone https://github.com/vansh720/waitroam.git
cd waitroam
npm install
cp server/.env.example server/.env   # then fill in JWT_SECRET, the file shows how
npm run seed                         # adds a demo clinic with six weeks of made-up visits
npm run dev
```

The app opens on http://localhost:5173 and the server runs on http://localhost:4000.

To see what a patient sees, open http://localhost:5173/c/aarogya-clinic and take a token. Then sign
in as reception in another window and call them.

The waiting room TV is at http://localhost:5173/tv/aarogya-clinic. It needs no sign in, because it
shows token codes and no names.

Sign in as the admin to see the analytics, the QR poster and the settings. To start with a clinic of
your own, open http://localhost:5173/start.

### Try the installed app

Install, offline mode and notifications work only in a real build, so `npm run dev` leaves them out.

```bash
npx web-push generate-vapid-keys     # put both keys in server/.env to turn notifications on
npm run preview                      # builds both apps and opens on http://localhost:4173
```

Take a token at http://localhost:4173/c/aarogya-clinic, turn notifications on and close the tab.
Then call that patient from the reception screen. Browsers allow all this on `localhost`. A phone
needs the site on `https`.

### Demo logins

The demo clinic has these logins. The password is `waitroam-demo` for all of them.

| Email                   | Role      |
| ----------------------- | --------- |
| `desk@aarogya.example`  | Reception |
| `neha@aarogya.example`  | Doctor    |
| `imran@aarogya.example` | Doctor    |
| `admin@aarogya.example` | Admin     |

## Commands

| Command             | What it does                    |
| ------------------- | ------------------------------- |
| `npm run dev`       | Start the server and the client |
| `npm run seed`      | Add or update the demo clinic   |
| `npm test`          | Run the tests                   |
| `npm run typecheck` | Check types in both apps        |
| `npm run lint`      | Check code quality              |
| `npm run format`    | Format every file               |
| `npm run build`     | Build both apps for production  |
| `npm run preview`   | Build, then run the real app    |

The server tests use the local MongoDB. Each test file makes its own `waitroam_test_...` database
and removes it afterwards.

## Put it online

The website runs on [Vercel](https://vercel.com), the server on [Render](https://render.com) and the
data in [MongoDB Atlas](https://www.mongodb.com/atlas). The settings for both hosts are in
`vercel.json` and `render.yaml`.

1. **Atlas.** Under Network Access, allow `0.0.0.0/0`, because a free Render server has no address of
   its own. The database still needs its password.
2. **Render.** Choose New, then Blueprint, and pick this repository. Enter `MONGODB_URI` and a pair
   of keys from `npx web-push generate-vapid-keys`. Render makes the other secrets.
3. **Vercel.** Import this repository and add two environment variables before the first deploy:
   `VITE_SERVER_URL`, the address of the Render service without a slash at the end, and
   `ORIGIN_SECRET`, copied from the Environment page of the Render service.

After that, a push to `main` updates both. Render waits until the tests on GitHub have passed.

- **One address for the browser.** Vercel forwards `/api` to Render, so the login cookie belongs to
  the website and Safari keeps it. Only the live connection goes straight to Render.
- **Nobody goes around the website.** Vercel adds a secret to each request and writes down the
  visitor's address. The server refuses requests without the secret, so nobody can invent an address
  to get past the limits on passwords and tokens.
- **A free server sleeps.** Render stops it after 15 minutes without visitors, and starting again
  takes about a minute. The app says so while people wait. Until it runs again, the names and numbers
  of the last day also stay in the database.
- **The demo repairs itself.** Everyone knows its password, so the server puts the demo clinic back
  as it was when it starts and every hour. Anyone can sign in there, so do not enter real names or
  numbers. The demo on the public site has no admin: to try the settings, set up your own clinic.

## How the queue stays correct

- **One number per patient.** MongoDB adds one to the day's counter in a single step, so two people
  who join at the same moment never get the same token.
- **One patient inside at a time.** A partial unique index refuses a second one, whatever the code
  does.
- **No skipped patients.** "Next" says which patient the screen shows as inside. If someone else
  has already pressed it, the second press is refused instead of calling one more patient.
- **Honest wait times.** The estimate is the rest of the current visit plus the people ahead,
  using the median of the last ten visits. A forgotten visit does not change it. When the
  doctor takes a break, every wait grows by what is left of it.
- **Fair return.** A patient who missed their turn goes behind the next two people. Their place is
  the midpoint between two neighbours, so no other token is rewritten. A patient who is called but
  needs a few more minutes can do the same, once.
- **Private by default.** Patients open their token with a random link and never see other names.
  Names and phone numbers are removed after the day ends.

The rules are in `server/src/modules/queue/queue.ts` and do not touch the database.

## How the screens stay live

- **A signal, not data.** After every change the server tells the clinic's open screens which
  doctor's line has changed, and nothing else. Each screen then asks the API, which already decides
  what that person may see. The live connection needs no login and cannot leak a name.
- **It works without the connection too.** A screen that cannot connect asks again every few
  seconds, and it loads the line again as soon as it is back.
- **A full waiting room does not ask at once.** Phones follow only their own doctor and spread their
  requests over a second.
- **Old numbers are marked.** When a screen cannot reach the server, it shows the time its numbers
  are from.

The server keeps the connections in memory, so it runs as one instance. Running several needs a
[Socket.IO adapter](https://socket.io/docs/v4/adapter/) so they can pass the signal on.

## How the phone calls the patient

- **Three messages, once each.** Come back, go in, and you missed your turn. MongoDB notes what a
  phone has been told in the same step that checks it, so two changes at the same moment do not
  send it twice. Calling a patient again sends it again.
- **The same rule everywhere.** The server decides when it is time to come back. The phone, the TV
  and the notification all use that answer. In a long break even the next patient can stay away,
  and hears near its end that it is time.
- **Works without notifications.** An open page rings and vibrates. The page says which of the two
  the patient can count on, and what an iPhone needs first.
- **Opens without internet.** The app and the last answer about the token are saved on the phone.
  The page says "Saved copy" and how old it is, and shows "Live" only after the server has answered.
- **Installs on the patient's token.** Each token page has its own start address in the manifest,
  because an installed iPhone app does not see what the browser has saved.
- **Updates wait.** A new version starts when nobody is looking at the page.
- **Little to leak.** A notification has the token code, the doctor and the room, and no patient
  name. It is encrypted for that one phone. The phone's address is removed after a day, never
  logged, and accepted only if it belongs to a known push service.

## What the clinic learns

- **When people wait, in one sentence.** The analytics page names the weekday and hour with the
  longest wait and the hours when one more doctor would help the most. Below it are the wait for
  each hour, the last six weeks, the patients seen each day and the minutes each doctor needs.
- **A few visits are not a pattern.** An hour needs at least three patients before the page
  calls it the longest wait.
- **The clinic's own clock.** Days and hours follow the time zone of the clinic, not of the server.
- **Counted in the database.** MongoDB adds the visits up, so the server never loads a month of
  tokens. Only the CSV file has one row for each visit, and it has no names or phone numbers.

## How a clinic is set up

- **One form.** The clinic, its first doctor and the admin's login. If one of them is refused, nothing
  is left behind. The next page is the poster for the entrance, as an A4 sheet in full colour or with less ink.
- **A link that never changes.** It is made from the clinic's first name. Changing the name later
  does not break a printed poster.
- **Doctors are turned off, not deleted.** Their past visits stay in the analytics. It is refused
  while people are still in their line.
- **A new password signs out every other device.** Each login has a version number, and the session
  cookie has to match it.

The app sends no emails, because it uses only free services. So an email address is not checked when
a clinic is set up, and someone who forgets their password gets a new one from their admin.

## Structure

```
client/src
  app/          router and app-level setup
  components/   shared UI
  features/     data and logic per feature
  i18n/         English and Hindi text
  lib/          API client, query client, live connection
  pages/        one file per screen
  styles/       design tokens

server/src
  config/       environment and database
  lib/          logger, errors, time zones, shared input rules
  middleware/   error handling
  modules/      one folder per feature (routes, service, model)
  scripts/      demo data
  routes.ts     mounts every module under /api
```

A feature lives in one folder on the server, so adding one means adding a folder and one line in
`routes.ts`.
