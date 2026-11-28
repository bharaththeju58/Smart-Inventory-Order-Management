# System Architecture & Workflow Diagrams

## 1. System Architecture Diagram

```mermaid
flowchart TB
    Client["React SPA (Vite + Tailwind + Recharts)"]
    AuthCtx["AuthContext & Axios Client (HttpOnly Cookie + Bearer Memory)"]
    API["Express.js API Server (server.ts)"]
    Sec["Helmet + CORS + Rate Limiter + NoSQL Sanitizer"]
    JWT["JWT Auth & Role Middleware (RBAC)"]
    Services["Service Layer (product, inventory, order, report, user)"]
    DB[("MongoDB / Mongoose ODM (Replica Set Transactions)")]

    Client --> AuthCtx
    AuthCtx -->|"/api/*"| API
    API --> Sec --> JWT --> Services --> DB
```

## 2. Order Lifecycle Flowchart

```mermaid
stateDiagram-v2
    [*] --> CREATED: Sales Employee submits order (server calculates prices)
    CREATED --> CONFIRMED: Validate all item stocks & deduct atomically
    CREATED --> CANCELLED: Cancel order (no stock deducted)
    CONFIRMED --> PROCESSING: Warehouse picks & packs order
    CONFIRMED --> CANCELLED: Idempotent cancel -> restore stock once
    PROCESSING --> COMPLETED: Order delivered (counted in Total Sales)
    PROCESSING --> CANCELLED: Idempotent cancel -> restore stock once
    COMPLETED --> [*]
    CANCELLED --> [*]
```

## 3. Inventory Stock Movement Flowchart

```mermaid
flowchart LR
    Op{"Inventory Operation"}
    Rec["Stock Receipt (+)"]
    AdjInc["Adjustment Increase (+)"]
    AdjDec["Adjustment Decrease (-)"]
    Issue["Authorized Issue (-)"]
    OrdConfirm["Order Confirmation (-)"]
    OrdCancel["Order Cancellation (+)"]

    Guard{"Check quantity >= requested"}
    Update["Atomic Product.findOneAndUpdate"]
    Audit["Insert StockMovement (prev, delta, new, user, reason)"]

    Op --> Rec --> Update
    Op --> AdjInc --> Update
    Op --> OrdCancel --> Update
    Op --> AdjDec --> Guard
    Op --> Issue --> Guard
    Op --> OrdConfirm --> Guard
    Guard -->|"Sufficient"| Update
    Guard -->|"Insufficient"| Reject["HTTP 409 Conflict (Zero Negative Stock)"]
    Update --> Audit
```
