# REST API Documentation

All protected endpoints authenticate via `HttpOnly` cookie (`sioms_token`) or `Authorization: Bearer <token>` header.

## Response Envelope
```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": [],
  "pagination": { "page": 1, "limit": 10, "total": 20, "totalPages": 2 }
}
```

## Endpoints

### Authentication
- `GET /api/auth/setup-status` — Returns `{ needsAdminSetup }`
- `POST /api/auth/setup` — One-time initial administrator setup (locked after first admin exists)
- `POST /api/auth/login` — Authenticate with `{ email, password }`
- `POST /api/auth/logout` — Clear auth cookie
- `GET /api/auth/me` — Get current authenticated user

### Users (`admin` only)
- `GET /api/users` — List users (`search`, `role`, `page`, `limit`)
- `POST /api/users` — Create user
- `GET /api/users/:id` — Get user details
- `PUT /api/users/:id` — Update user & role (prevents demoting last active admin)
- `PATCH /api/users/:id/status` — Activate/deactivate user (prevents deactivating last active admin)

### Products
- `GET /api/products` — Search, filter (`categoryId`, `supplierId`, `stockStatus`), sort, paginate
- `POST /api/products` (`admin`, `inventory_manager`) — Create product with unique SKU
- `GET /api/products/:id` — Product detail
- `PUT /api/products/:id` (`admin`, `inventory_manager`) — Update metadata & price
- `PATCH /api/products/:id/status` (`admin`, `inventory_manager`) — Activate/deactivate

### Categories & Suppliers
- `GET /api/categories`, `POST /api/categories`, `GET /api/categories/:id`, `PUT /api/categories/:id`, `PATCH /api/categories/:id/status`
- `GET /api/suppliers`, `POST /api/suppliers`, `GET /api/suppliers/:id`, `PUT /api/suppliers/:id`, `PATCH /api/suppliers/:id/status`

### Inventory
- `GET /api/inventory` — Stock summary + recently updated items
- `GET /api/inventory/low-stock` — Products where `quantity <= reorderLevel`
- `POST /api/inventory/receive` (`admin`, `inventory_manager`) — Receive stock + audit entry
- `POST /api/inventory/adjust` (`admin`, `inventory_manager`) — Increase/Decrease stock + audit entry
- `POST /api/inventory/issue` (`admin`, `inventory_manager`) — Issue stock + audit entry
- `GET /api/inventory/movements` (`admin`, `inventory_manager`, `viewer`) — Paginated audit log

### Orders
- `GET /api/orders` — List orders with search, status, date filters, sort, pagination
- `POST /api/orders` (`admin`, `sales_employee`) — Create `CREATED` order with server-calculated prices & `idempotencyKey`
- `GET /api/orders/:id` — Order detail & status history
- `POST /api/orders/:id/confirm` (`admin`, `sales_employee`) — Transaction-safe stock validation & deduction
- `PATCH /api/orders/:id/status` (`admin`, `sales_employee`, `inventory_manager`) — Advance `CONFIRMED -> PROCESSING -> COMPLETED`
- `POST /api/orders/:id/cancel` (`admin`, `sales_employee`) — Idempotent cancellation & single stock restoration

### Reports
- `GET /api/reports/dashboard` — Dashboard KPIs, charts, recent activity
- `GET /api/reports/sales` — Completed order revenue analytics
- `GET /api/reports/inventory` — Valuation, category breakdown, movement summary
- `GET /api/reports/orders` — Status counts & order list
- `GET /api/reports/top-products` — Best-selling, least-selling, and low-inventory products
