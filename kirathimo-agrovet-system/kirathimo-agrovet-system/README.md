# Kirathimo Agrovet & Agency Business System

A fresh full-stack starter for agrovet retail, inventory, purchases, POS sales, agency transaction recording, expenses and owner reporting.

## Architecture
- Frontend: React + Vite (deploy as a Render Static Site)
- Backend: Node.js + Express (deploy as a Render Web Service)
- Database: Neon PostgreSQL

Neon hosts PostgreSQL only. The API runs separately on Render.

## Local setup
1. Install Node.js 20+.
2. Create a Neon PostgreSQL database and copy its pooled connection string.
3. Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL` and a long random `JWT_SECRET`.
4. From the project root run:
   ```bash
   npm install
   npm install --prefix backend
   npm install --prefix frontend
   npm run db:init
   npm run dev
   ```
5. Open the Vite URL shown in the terminal.

The first owner account is created by the seed script:
```bash
npm run seed:admin --prefix backend
```
Set `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD` in `backend/.env` before running it. Change the password after first login.

## Render deployment

### Backend Web Service
- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`
- Add environment variables:
  - `NODE_ENV=production`
  - `DATABASE_URL` = Neon connection string
  - `DATABASE_SSL=true`
  - `JWT_SECRET` = long random secret
  - `FRONTEND_URL` = deployed frontend URL
  - `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` for initial setup only
- After deployment, initialize schema once using Render Shell if available, or run `npm run db:init` locally with the production Neon URL.

### Frontend Static Site
- Root directory: `frontend`
- Build command: `npm install && npm run build`
- Publish directory: `dist`
- Environment variable: `VITE_API_URL` = backend URL, e.g. `https://your-api.onrender.com`

## First release scope
- Role-based login (owner, manager, cashier, storekeeper)
- Product catalogue and stock levels
- Purchase receiving and stock additions
- POS sales with cash, M-Pesa and split payments
- Agency transactions for M-Pesa, Equity, KCB and Co-operative Bank
- Separate cash and electronic float tracking
- Expense recording
- Dashboard totals and low-stock visibility
- Audit log for key business actions

Agency transactions are manually recorded. Live automatic feeds or payment execution require official provider APIs, approval and credentials; this system does not pretend to connect to those services.

## Important operational notes
- Use a strong unique JWT secret.
- Keep `.env` files out of Git.
- Back up Neon regularly.
- Configure provider/outlet numbers only in the authenticated app.
- Test with sample data before entering real business transactions.
