# Smart Inventory and Order Management System (SmartStock OMS)

A full-stack MERN (MongoDB, Express.js, React, Node.js) application for centralized warehouse inventory control, supplier and category management, immutable stock movement auditing, transaction-safe order fulfillment, role-based access control, and real-time operational reporting.

---

## 1. Business Problem & Objectives

Small and medium-sized retail/distribution operations frequently struggle with manual stock tracking, duplicate order submissions, overselling during concurrent checkout, missing supplier records, and lack of centralized reporting.

**Key Objectives:**
- Maintain an accurate, real-time MongoDB inventory ledger with immutable `StockMovements` audit trails.
- Enforce strict server-side order validation, atomic/transactional stock deduction, and idempotent cancellation restoration.
- Provide role-tailored workflows for Administrators, Inventory Managers, Sales Employees, and Read-Only Viewers.
- Deliver actionable Recharts analytics, low-stock threshold alerts (`quantity <= reorderLevel`), CSV exports, and printable reports.

---

## 2. Technology Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router DOM, Axios, Context API, Lucide React, Recharts, React Toastify
- **Backend:** Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, `express-rate-limit`
- **Database:** MongoDB with Mongoose ODM (supports Replica Set multi-document transactions and automatic `MongoMemoryReplSet` fallback in local development when `MONGO_URI` is unset)
- **Testing:** Node built-in test runner (`node:test`) with `tsx`

---

## 3. System Architecture & Diagrams

See detailed diagrams and schemas in [`docs/architecture.md`](docs/architecture.md), [`docs/database-schema.md`](docs/database-schema.md), and [`docs/api-documentation.md`](docs/api-documentation.md).

```
+-----------------------------------------------------------------------+
|                        React SPA Client (Vite)                        |
|  AuthContext · AppContext · Axios (HttpOnly Cookie + Bearer Memory)   |
+-----------------------------------+-----------------------------------+
                                    | HTTPS / REST JSON (/api/*)
+-----------------------------------v-----------------------------------+
|                   Express.js REST API (server.ts)                     |
|  Helmet · CORS · NoSQL Sanitizer · Rate Limiter · JWT + RBAC Guards   |
|  Controllers -> Services (Transactions & Atomic Stock Guards)         |
+-----------------------------------+-----------------------------------+
                                    | Mongoose ODM
+-----------------------------------v-----------------------------------+
|                    MongoDB (Replica Set / Atlas)                      |
|  Users · Categories · Suppliers · Products · Orders · StockMovements  |
+-----------------------------------------------------------------------+
```

---

## 4. User Roles & Permissions

| Role | Capabilities |
| --- | --- |
| **Admin** (`admin`) | Full system access, user & role management, catalog, inventory adjustments, order lifecycle, all reports |
| **Inventory Manager** (`inventory_manager`) | Manage products/categories/suppliers, receive/adjust/issue stock, view movements & inventory reports, advance processing/completed orders |
| **Sales Employee** (`sales_employee`) | View catalog & stock availability, create customer orders, confirm/cancel orders, update order status, view sales/order reports |
| **Viewer** (`viewer`) | Read-only access to products, inventory, orders, low-stock alerts, stock movements, and reports (blocked with HTTP 403 on mutations) |

---

## 5. Folder Structure

```
smart-inventory-order-management-system/
├── server.ts                  # Unified Express API + Vite dev/prod server entry point
├── index.html                 # HTML entry point & Google Fonts
├── package.json               # Dependencies and scripts
├── .env.example               # Environment variable template
├── src/                       # React frontend application
│   ├── assets/images/         # Studio product photography assets
│   ├── components/            # Reusable common & layout components
│   ├── context/               # AuthContext & AppContext
│   ├── layouts/               # DashboardLayout (TopNavbar + Sidebar)
│   ├── pages/                 # Auth, Dashboard, Products, Categories, Suppliers, Inventory, Orders, Reports, Users
│   ├── routes/                # ProtectedRoute role guard
│   ├── services/              # Axios client & authService
│   └── utils/                 # Currency, date, CSV export, error helpers
├── server/src/
│   ├── config/db.js           # MongoDB & MongoMemoryReplSet connection manager
│   ├── models/                # Mongoose schemas (User, Category, Supplier, Product, Order, StockMovement)
│   ├── middleware/            # JWT auth, RBAC, NoSQL sanitizer, centralized error handler
│   ├── services/              # Core business logic & transaction-safe stock/order services
│   ├── controllers/           # Modular REST route controllers
│   ├── routes/                # Express route definitions
│   ├── utils/                 # JWT, validation, response helpers, seed scripts
│   └── tests/                 # Unit & integration tests (node:test)
└── docs/                      # Architecture, Database Schema, and API documentation
```

---

## 6. Installation & Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and set your `MONGO_URI` and `JWT_SECRET` (leave `MONGO_URI` empty in local development to auto-start an embedded `MongoMemoryReplSet` with full transaction support).

3. **Seed sample data (optional CLI seed):**
   ```bash
   SEED_ADMIN_PASSWORD="StrongPassword123!" npm run seed
   ```
   Alternatively, open the application in your browser on first run and complete the **"Initialize Workspace & Admin Account"** form with *"Populate sample retail catalog & orders"* checked.

4. **Run the application (Backend + Frontend on port 3000):**
   ```bash
   npm run dev
   ```

5. **Build & run for production:**
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

6. **Run unit & integration tests:**
   ```bash
   npm test
   ```
