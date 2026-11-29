
# KIRATHIMO AGRO SERVICES

## Project Overview

Kirathimo Agro Services is a web-based business management system designed to simplify and improve the daily operations of an agricultural supply and agrovet business.

The system provides a centralized platform for managing sales, purchases, inventory, financial records, agency banking and staff operations.

It helps the business monitor its performance, track transactions, manage stock and make better business decisions.

## Key Features

### 1. Dashboard
- View daily business performance.
- Monitor total sales and purchases.
- Track expenses and net profit.
- View cash movement and payment summaries.

### 2. Sales Management
- Record customer sales.
- Track sales transactions.
- Automatically update inventory after sales.

### 3. Inventory Management
- Add and manage products.
- Track available stock quantities.
- Monitor product prices and categories.
- Maintain accurate inventory records.

### 4. Purchase Management
- Record business purchases.
- Update inventory when new stock is purchased.
- Track purchase costs.

### 5. Financial Reports
- View daily financial summaries.
- Monitor revenue, expenses and profits.
- Review business transactions.
- Print financial reports.

### 6. Agency Banking
- Manage banking providers.
- Record banking transactions.
- Track banking float movements.
- View banking summaries.
- Record daily banking closures.

### 7. User and Team Management
- Owner and worker accounts.
- Manage staff permissions.
- Invite new team members.
- Handle access requests.
- Control user access.

### 8. Authentication and Security
- User registration and login.
- JWT-based authentication.
- Password recovery and reset.
- Role-based access control.

## Technology Stack

### Frontend
- React
- TypeScript
- Vite
- CSS
- Progressive Web App (PWA)

### Backend
- Node.js
- Express.js
- TypeScript
- REST API

### Database
- PostgreSQL
- Neon Database

### Authentication
- JSON Web Tokens (JWT)
- bcryptjs
- Cookie-based authentication

### Deployment
- Vercel

## Project Structure

```text
kirathimo-agro-services/
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── README.md
│
├── backend/
│   ├── server.ts
│   ├── package.json
│   ├── .env.example
│   ├── db-local.ts
│   └── README.md
│
├── README.md
└── vercel.json
```

## Installation and Setup

### Prerequisites
- Node.js 24.x
- npm
- PostgreSQL database
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd kirathimo-agro-services-vercel-ready
```

### 2. Setup the Backend

```bash
cd backend
npm install
cp .env.example .env
```

Configure your environment variables:

```env
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secure_secret
PORT=3001
```

Start the backend:

```bash
npm run dev
```

### 3. Setup the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL provided by Vite in your browser.

## Deployment

The project is configured for deployment using Vercel.

The deployment process involves:

1. Configuring the PostgreSQL database.
2. Setting the required environment variables.
3. Deploying the backend.
4. Deploying the frontend.
5. Configuring API routing.
6. Testing the deployed application.

## Future Improvements

The following improvements can make the system more efficient, secure and scalable:

1. **M-Pesa Integration:** Automate payment processing and transaction verification.
2. **Advanced Reporting:** Introduce monthly and yearly financial reports with downloadable PDF and Excel files.
3. **Stock Alerts:** Notify users when products are running low or approaching expiry.
4. **Supplier Management:** Introduce supplier records and purchase history.
5. **Improved Offline Support:** Allow selected operations to work offline and synchronize when internet connectivity returns.
6. **Notifications:** Introduce automated alerts for important business activities.
7. **Enhanced Security:** Improve access control, audit tracking and account protection.
8. **Multi-Branch Support:** Allow the business to manage multiple branches from one platform.
9. **Automated Testing:** Introduce comprehensive frontend and backend tests.
10. **Mobile Improvements:** Improve the mobile experience for staff using smartphones.

## Project Goal

The goal of Kirathimo Agro Services is to provide a reliable, accessible and efficient digital solution for managing agrovet business operations, improving financial accountability and supporting business growth.

## Documentation

Additional technical documentation is available in:

- `frontend/README.md` – Frontend architecture, features and setup.
- `backend/README.md` – Backend architecture, API and database configuration.

---

**Kirathimo Agro Services – Simplifying Business Management Through Technology.**

