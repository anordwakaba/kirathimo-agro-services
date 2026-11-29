
# FRONTEND - KIRATHIMO AGRO SERVICES

## 1. Overview

The frontend is the user interface of the Kirathimo Agro Services management system.

It is developed using React, TypeScript and Vite. It allows business owners and workers to interact with the system through a simple and responsive web application.

The frontend communicates with the backend API to retrieve, display and manage business information.

## 2. Technologies Used

- React 19 – Building interactive user interfaces.
- TypeScript – Providing type safety and better code organization.
- Vite – Development server and production build tool.
- CSS – Styling and responsive layouts.
- JavaScript Fetch API – Communicating with backend endpoints.
- Progressive Web App (PWA) – Supporting application installation.

## 3. Main Features

### Dashboard
- Displays business performance.
- Shows daily sales and financial summaries.
- Provides an overview of business activities.

### Sales Management
- Records sales transactions.
- Displays transaction information.
- Supports different payment methods.

### Inventory Management
- Displays available products.
- Allows product management.
- Tracks stock quantities and prices.

### Purchase Management
- Records purchases.
- Updates inventory quantities.
- Tracks purchase costs.

### Financial Reports
- Displays business financial summaries.
- Shows revenue, expenses and profit information.
- Supports printing reports.

### Agency Banking
- Displays banking information.
- Records banking transactions.
- Tracks float movements.
- Displays banking summaries.

### User Management
- Provides owner and worker access.
- Supports staff invitations.
- Allows management of user permissions.

### Authentication
- Login and account setup.
- Invitation acceptance.
- Password reset functionality.
- Authenticated access to business features.

## 4. Project Structure

```text
frontend/
│
├── public/
│   ├── agrovet-icon.svg
│   ├── manifest.webmanifest
│   └── sw.js
│
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   └── styles.css
│
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
└── vite.config.ts
```

## 5. Installation

Make sure Node.js 24.x and npm are installed.

Navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

## 6. Running the Application

Start the development server:

```bash
npm run dev
```

Open the local URL provided by Vite in your browser.

The frontend communicates with the backend through API requests beginning with `/api`.

The Vite development configuration proxies these requests to the backend running on port 3001.

## 7. Building for Production

Run:

```bash
npm run build
```

This command checks TypeScript and generates the production frontend build.

To preview the production build locally:

```bash
npm run preview
```

## 8. Future Improvements

1. Improve mobile responsiveness across all application screens.
2. Introduce more interactive dashboard charts.
3. Add advanced search, filtering and pagination.
4. Improve form validation and error messages.
5. Introduce automated frontend testing.
6. Improve accessibility and keyboard navigation.
7. Enhance offline functionality and data synchronization.
8. Add downloadable financial reports.
9. Improve user notifications and loading indicators.
10. Introduce additional language support if required.

## 9. Conclusion

The frontend provides an accessible interface through which Kirathimo Agro Services users can manage business operations efficiently.

It connects the business user to the backend services while providing a structured and user-friendly experience.

---

**Kirathimo Agro Services - Frontend Documentation**
