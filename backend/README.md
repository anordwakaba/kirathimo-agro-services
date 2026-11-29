
# BACKEND - KIRATHIMO AGRO SERVICES

## 1. Overview

The backend is responsible for handling the business logic, database operations, authentication and communication between the frontend and the database.

It is developed using Node.js, Express.js and TypeScript, with PostgreSQL as the database.

The backend exposes REST API endpoints that allow the frontend to securely access and manage business information.

## 2. Technologies Used

- Node.js 24 – JavaScript runtime environment.
- Express.js 5 – Backend web framework.
- TypeScript – Type-safe application development.
- PostgreSQL – Relational database management system.
- Neon Database – Hosted PostgreSQL database.
- JWT – User authentication and authorization.
- bcryptjs – Password hashing.
- dotenv – Environment variable configuration.
- tsx – Running TypeScript during development.

## 3. Main Responsibilities

### Authentication and Authorization
- User registration and login.
- JWT token generation and verification.
- Password hashing.
- Password recovery and reset.
- Owner and worker role management.
- Permission-based access control.

### Database Management
- Connects to PostgreSQL.
- Creates and maintains database tables.
- Stores business information.
- Manages users, products and transactions.
- Maintains business records.

### Sales Management
- Records sales transactions.
- Stores transaction details.
- Updates product stock quantities.
- Tracks payment methods.
- Calculates cost of goods sold.

### Purchase Management
- Records purchases.
- Stores purchase information.
- Updates inventory quantities.
- Tracks purchasing costs.

### Inventory Management
- Stores product information.
- Manages product categories and units.
- Tracks stock quantities.
- Maintains cost and selling prices.
- Supports product packaging information.

### Financial Management
- Calculates business summaries.
- Tracks expenses and cash movements.
- Provides financial reporting information.
- Calculates sales and profit-related figures.

### Agency Banking
- Stores banking provider information.
- Records banking transactions.
- Tracks float movements.
- Provides banking summaries.
- Records daily banking closures.

### Team Management
- Manages owner and worker accounts.
- Handles invitations.
- Processes access requests.
- Controls staff permissions.
- Supports account activation and deactivation.

### Audit Logging
- Records selected business activities.
- Tracks actions performed by users.
- Stores audit information for accountability.

## 4. Project Structure

```text
backend/
│
├── server.ts
├── db-local.ts
├── package.json
├── package-lock.json
├── tsconfig.json
├── .env.example
│
├── migrate-agency-banking.sql
├── migrate-agency-banking-v2.sql
└── migrate-business-platform.sql
```

## 5. Database

The application uses PostgreSQL to store business information.

The database includes tables for:

- Users
- Businesses
- Items
- Transactions
- Invitations
- Password reset tokens
- Access requests
- Audit logs

Additional agency-banking database structures are maintained through the application's database setup and SQL migration scripts.

## 6. Environment Configuration

Create a `.env` file inside the backend directory.

Use the following configuration:

```env
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secure_random_secret
PORT=3001
```

The backend also supports optional email configuration:

```env
RESEND_API_KEY=your_resend_api_key
EMAIL_FROM=your_verified_sender_email
APP_URL=your_application_url
```

Never expose database credentials, API keys or JWT secrets publicly.

## 7. Installation

Navigate to the backend folder:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Configure your environment variables before starting the application.

## 8. Running the Backend

Start the development server:

```bash
npm run dev
```

The backend runs on port 3001 by default.

Health check endpoint:

```text
http://localhost:3001/api/health
```

## 9. Available Scripts

| Command | Description |
|---|---|
| npm install | Install dependencies |
| npm run dev | Start development server |
| npm start | Start the application |
| npm run build | Check TypeScript compilation |

## 10. Authentication and Security

The backend uses JWT-based authentication.

The authentication process involves:

1. A user submits their login credentials.
2. The backend verifies the credentials.
3. The password is checked against its stored hash.
4. A JWT is generated after successful authentication.
5. The token is stored in an HTTP-only cookie.
6. Authenticated requests are verified by backend middleware.
7. Permissions determine which business features a worker can access.

Business owners have full permissions, while workers receive permissions assigned to their accounts.

## 11. API Communication

The frontend communicates with the backend through REST API requests.

The backend handles requests and returns JSON responses.

API functionality covers:

- Authentication
- Dashboard summaries
- Sales
- Purchases
- Inventory
- Financial reports
- Agency banking
- Team management
- Access requests
- Audit records

## 12. Future Improvements

1. Introduce automated backend testing.
2. Improve API documentation using OpenAPI/Swagger.
3. Integrate M-Pesa APIs for automated payment verification.
4. Improve database migration management.
5. Introduce advanced reporting and data exports.
6. Add stronger API rate limiting and security protection.
7. Improve database backup and recovery procedures.
8. Introduce automated low-stock notifications.
9. Improve transaction validation and error handling.
10. Introduce advanced monitoring and logging.

## 13. Conclusion

The backend provides the core functionality of Kirathimo Agro Services.

It manages business data, processes transactions, enforces security and connects the frontend to the PostgreSQL database.

It forms the foundation for reliable and efficient business management.

---

**Kirathimo Agro Services - Backend Documentation**
