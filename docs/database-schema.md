# Database Schema & Entity Relationships

## Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ ORDERS : "creates"
    USERS ||--o{ STOCK_MOVEMENTS : "performs"
    CATEGORIES ||--o{ PRODUCTS : "classifies"
    SUPPLIERS ||--o{ PRODUCTS : "supplies"
    PRODUCTS ||--o{ STOCK_MOVEMENTS : "tracks"
    ORDERS ||--|{ ORDER_ITEMS : "contains"
    PRODUCTS ||--o{ ORDER_ITEMS : "referenced_by"

    USERS {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        string role
        boolean isActive
    }
    CATEGORIES {
        ObjectId _id PK
        string categoryName UK
        string description
        boolean isActive
    }
    SUPPLIERS {
        ObjectId _id PK
        string supplierName
        string email
        string phone
        string address
        boolean isActive
    }
    PRODUCTS {
        ObjectId _id PK
        string name
        string SKU UK
        ObjectId categoryId FK
        ObjectId supplierId FK
        number price
        number quantity
        number reorderLevel
        boolean isActive
    }
    ORDERS {
        ObjectId _id PK
        string orderNumber UK
        string customerName
        number totalAmount
        string status
        boolean stockDeducted
        boolean stockRestored
        string idempotencyKey UK
        ObjectId createdBy FK
    }
    STOCK_MOVEMENTS {
        ObjectId _id PK
        ObjectId productId FK
        string movementType
        number quantity
        number previousQuantity
        number newQuantity
        string referenceId
        string reason
        ObjectId updatedBy FK
    }
```

## Indexes Configured
- `Users`: `email` (unique), `{ role, isActive }`
- `Categories`: `categoryName` (unique), `isActive`
- `Suppliers`: `supplierName`, `isActive`
- `Products`: `SKU` (unique), `name`, `categoryId`, `supplierId`, `{ isActive, quantity }`
- `Orders`: `orderNumber` (unique), `status`, `createdAt`, `createdBy`, `customerName`, `idempotencyKey` (sparse unique), `confirmIdempotencyKey` (sparse unique)
- `StockMovements`: `{ productId, createdAt }`, `createdAt`, `movementType`, `updatedBy`
