# PakPay

A small digital wallet app, roughly in the style of the mobile wallets used in Pakistan. You register with a mobile number, add money, send money to other PakPay users, buy mobile load, pay bills and record bank transfers. I built it as a portfolio/demo project.

One thing to be clear about upfront: this is not connected to Easypaisa, JazzCash, any bank or any mobile network, and there is no real money in it. Sending money between two PakPay accounts is real — balances actually move in the database. Everything that would leave the app (load, bill payments, bank transfers) is just a record: your balance goes down and a transaction is saved, but nothing is actually sent anywhere. "Add Money" is a demo cash-in, it just credits your account with pretend money so you can try things out. A real wallet business in Pakistan needs an SBP licence and NADRA verification, and no amount of code gives you those.

## Features

- Register / login with a mobile number, password and a 4-digit transaction PIN
- Dashboard with balance, account number and recent transactions
- Send money to another PakPay user (PIN required, fee and daily limit come from admin settings)
- Demo cash-in
- Mobile load for Jazz, Zong, Telenor and Ufone (mock)
- Bill payments — electricity, gas, PTCL, water (mock)
- Bank transfers (mock)
- Full transaction history, click any transaction for a receipt
- Change password / PIN from the profile page
- Admin panel: stats, block/unblock users, adjust balances, fee and daily-limit settings

The first account that gets registered becomes the admin automatically. There is no default admin login, so register your own account first.

## Tech stack

- React (Vite) for the frontend, in `client/`
- Node.js + Express for the backend, in `server/`. Express is the only dependency — password/PIN hashing and the login tokens are done with Node's built-in `crypto` (scrypt + HMAC), I didn't want a pile of auth packages for something this size
- The database is a JSON file, `server/data/db.json`. Not Mongo, not Postgres, just a file that gets rewritten on every change. Fine at this scale, would not survive real traffic

## Running it locally

You need Node 18 or newer. Two terminals:

Terminal 1 — the server (runs on port 4000):

```
cd server
npm install
npm start
```

Terminal 2 — the frontend (runs on port 5173, proxies `/api` to the server):

```
cd client
npm install
npm run dev
```

Then open http://localhost:5173.

If you want it on a single port, run `npm run build` inside `client/` and then start the server — it serves the built frontend itself on port 4000.

## Project structure

```
client/
  src/
    App.jsx          routing and shared state only
    api.js           fetch wrapper, keeps the token in localStorage
    constants.js     operators, load packages, billers, banks
    styles.css       all the styling, responsive bits are at the bottom
    components/      Navbar, BalanceCard, QuickActions, ReceiptModal
    pages/           one file per screen (Auth, Dashboard, SendMoney, ...)
server/
  index.js           all API routes, grouped in sections
  db.js              loads/saves the JSON file
  auth.js            hashing + tokens
  data/db.json       the actual data — ships empty
render.yaml          one-service deploy config for Render
```

## Things the server checks

The client is never trusted with numbers. On send money the server checks the receiver exists, that you're not sending to yourself, that the PIN is right, that your balance covers the amount plus fee, and that you haven't crossed the daily limit. Both sides of a transfer are saved with the same reference. Blocked users can't log in or receive money. Passwords and PINs are stored hashed, never in plain text.

Settings live in the db (`settings` object) and the admin can change them: transfer fee defaults to 0%, daily send limit defaults to Rs 50,000.

## A quick test run

Register two accounts in two different browsers (or one normal window and one incognito). The first one is your admin. Add Rs 10,000 demo money to the first account, send Rs 2,500 to the second — balances should read 7,500 and 2,500. A wrong PIN, sending to yourself, or sending more than you have all get rejected. Then try a mobile load, a bill payment, and the admin panel at `/admin`.

## Deploying

`render.yaml` is set up for a single Render web service: it installs and builds the client, installs the server, and starts the server, which then serves everything from one port. One catch — on a free tier with no persistent disk, `db.json` can get wiped when the service restarts or redeploys. Fine for a demo, not for real users.

## Limitations

- Demo money only, no real funds move anywhere
- Load, bills and bank transfers are mock records
- JSON file database — no scaling, no backups, single instance only
- No SMS/OTP, no CNIC checks, nothing regulator-approved

— Muhammad Yahya Kaka
