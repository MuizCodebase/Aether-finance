# Aether Finance

A personal finance app that shows your **everyday money and crypto together**, so you always know your real net worth.

Built with the MERN stack.

## Tech stack

| Layer     | Choice                          |
| --------- | ------------------------------- |
| Frontend  | React + Vite + Tailwind CSS     |
| Backend   | Node.js + Express               |
| Database  | MongoDB + Mongoose              |
| Charts    | Recharts                        |
| Auth      | JWT + bcrypt                     |
| Prices    | CoinGecko free API (no key)     |
| Icons     | Lucide React                    |
| State     | React Context (no Redux)        |

## Structure

```
aether-finance/
├── client/               # React app
│   └── src/
│       ├── api/          # axios instance + one function per endpoint
│       ├── components/   # small, focused UI pieces
│       ├── context/      # AuthContext + ToastContext (the only global state)
│       ├── pages/        # Dashboard, Cash, Budgets, Insights, Goals, Bills, Crypto, auth
│       └── utils/        # formatting, CSV, count-up + resource hooks
└── server/               # Express API
    ├── config/           # env + database connection
    ├── controllers/      # the actual logic for each route
    ├── middleware/       # auth guard + async error helper
    ├── models/           # User, Transaction, Holding
    ├── routes/           # URL-to-controller mapping
    └── utils/            # CoinGecko price helper
```

## Getting started

Run these from the project root:

```bash
npm run install-all   # installs both server and client
npm run dev           # starts the API and the web app together
```

Then open `http://localhost:5173`. The API runs on `http://localhost:5000`.

To run them separately, use `npm run server` and `npm run client` in two terminals.

## Environment

Create `server/.env` before starting the API:

```bash
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/aether-finance
JWT_SECRET=replace-with-a-long-random-string

# Email verification. Without a key the link is printed to the server console.
RESEND_API_KEY=
EMAIL_FROM=Aether Finance <onboarding@resend.dev>
CLIENT_URL=http://localhost:5173
```

`MONGO_URI` can point at a local MongoDB or a free MongoDB Atlas cluster.

`CLIENT_URL` is the base of the verification link, so it must be your public
site (for example `https://your-app.vercel.app`) in production.

## CSV

Cash exports the month on screen, and imports any CSV with the columns
`date,type,category,description,amount`. The header is optional and `type` is
`income` or `expense`. Rows that fail validation are skipped and reported,
never silently dropped.

## Demo data

```bash
npm run seed --prefix server
```

Creates a ready-to-explore account: `demo@aether.app` / `demo1234`.
