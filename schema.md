
# Database Schema

## 1. Overview

AssetFlow uses **PostgreSQL** as its relational database and **Prisma ORM** for database access and schema management.

The database contains six models:

1. User
2. Item
3. Loan
4. Custodian
5. LoanEvent
6. AlertDismissal

The schema uses UUIDs as primary keys and defines relationships through foreign keys.

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Loan : borrows
    User o|--o{ Loan : issues
    Item ||--o{ Loan : has
    Item ||--o{ Custodian : assigned_to
    User ||--o{ Custodian : manages
    Loan ||--o{ LoanEvent : records
    User ||--o{ LoanEvent : performs
    Loan ||--o{ AlertDismissal : has
    User ||--o{ AlertDismissal : dismisses

    User {
        String id PK
        String name
        String email UK
        String password
        Role role
        DateTime createdAt
        DateTime updatedAt
    }

    Item {
        String id PK
        String title
        String category
        String code UK
        String description
        Boolean archived
        DateTime createdAt
        DateTime updatedAt
    }

    Loan {
        String id PK
        String itemId FK
        String borrowerId FK
        String issuedById FK
        LoanStatus status
        DateTime requestedAt
        DateTime issuedAt
        DateTime dueDate
        DateTime returnedAt
        DateTime lostAt
        DateTime createdAt
        DateTime updatedAt
    }

    Custodian {
        String id PK
        String itemId FK
        String userId FK
    }

    LoanEvent {
        String id PK
        String loanId FK
        String actorId FK
        LoanEventType eventType
        String note
        DateTime createdAt
    }

    AlertDismissal {
        String id PK
        String loanId FK
        String librarianId FK
        DateTime dismissedAt
    }
```

## 3. Model Descriptions

### 3.1 User

Stores authentication and account information for librarians and members.

| Field | Description |
|---|---|
| id | Unique UUID identifier |
| name | User's full name |
| email | Unique email address |
| password | Hashed password |
| role | LIBRARIAN or MEMBER |
| createdAt | Account creation timestamp |
| updatedAt | Last account update timestamp |

**Relationships:**
- A user can borrow multiple items.
- A librarian can issue multiple loans.
- A librarian can manage multiple catalogue items through Custodian.
- A user can perform multiple loan events.
- A librarian can dismiss multiple overdue alerts.

### 3.2 Item

Stores information about assets available in the catalogue.

| Field | Description |
|---|---|
| id | Unique UUID identifier |
| title | Item name |
| category | Item category |
| code | Unique item code |
| description | Optional item description |
| archived | Indicates whether the item is archived |
| createdAt | Creation timestamp |
| updatedAt | Last update timestamp |

**Relationships:**
- An item can have multiple loan records.
- An item can be assigned to multiple librarians through Custodian.

Archiving preserves the item record instead of permanently deleting it.

### 3.3 Loan

Represents the borrowing lifecycle of an item.

| Field | Description |
|---|---|
| id | Unique UUID identifier |
| itemId | Reference to the borrowed item |
| borrowerId | Reference to the borrowing user |
| issuedById | Librarian who issued the item |
| status | Current loan status |
| requestedAt | Request timestamp |
| issuedAt | Issue timestamp |
| dueDate | Expected return date |
| returnedAt | Actual return timestamp |
| lostAt | Lost declaration timestamp |
| createdAt | Record creation timestamp |
| updatedAt | Last update timestamp |

**Relationships:**
- Each loan belongs to one item.
- Each loan belongs to one borrower.
- Each loan may have an issuing librarian.
- Each loan can contain multiple history events.
- Each loan can have multiple alert dismissals.

### 3.4 Custodian

Implements the many-to-many relationship between librarians and catalogue items.

| Field | Description |
|---|---|
| id | Unique UUID identifier |
| itemId | Reference to an item |
| userId | Reference to a librarian |

The combination of `itemId` and `userId` is unique, preventing duplicate assignments.

Librarians can access items assigned to them and items that have no assigned custodians.

### 3.5 LoanEvent

Maintains the history of loan-related activities.

| Field | Description |
|---|---|
| id | Unique UUID identifier |
| loanId | Associated loan |
| actorId | User who performed the action |
| eventType | Type of loan event |
| note | Optional event description |
| createdAt | Event timestamp |

Events include:
- REQUESTED
- ISSUED
- RETURNED
- LOST

Events provide an audit trail of loan activity and are intended to remain immutable after creation.

### 3.6 AlertDismissal

Tracks overdue alerts dismissed by individual librarians.

| Field | Description |
|---|---|
| id | Unique UUID identifier |
| loanId | Associated overdue loan |
| librarianId | Librarian who dismissed the alert |
| dismissedAt | Dismissal timestamp |

The combination of `loanId` and `librarianId` is unique, allowing each librarian to manage their own alert dismissals independently.

## 4. Enumerations

### Role

- LIBRARIAN: Can manage catalogue items, loans, custodians and overdue alerts.
- MEMBER: Can browse active catalogue items and request loans.

### LoanStatus

| Status | Meaning |
|---|---|
| REQUESTED | A member has requested an item |
| ISSUED | The item has been issued |
| RETURNED | The item has been returned |
| LOST | The item has been marked as lost |

### LoanEventType

- REQUESTED
- ISSUED
- RETURNED
- LOST

These values represent recorded loan lifecycle events.

## 5. Database Constraints and Indexes

The schema enforces the following constraints:

- User email addresses are unique.
- Catalogue item codes are unique.
- Each item-librarian custodian combination is unique.
- Each loan-librarian alert dismissal combination is unique.
- Foreign keys maintain relationships between users, items, loans and related records.

Indexes are defined on:

- `Loan.status`
- `Loan.dueDate`
- `Loan.itemId`
- `Loan.borrowerId`
- `LoanEvent(loanId, createdAt)`

These indexes support common loan queries, overdue filtering, borrower lookup and chronological loan history.

## 6. Important Business Rules

1. An item cannot have more than one open loan at a time.
2. REQUESTED and ISSUED are considered open loan statuses.
3. Overdue status is calculated using the loan's due date and current date. It is not stored as a separate database status.
4. Archived items are excluded from the member catalogue.
5. Items with pending requests or active issued loans cannot be archived.
6. Librarians can manage items assigned to them and unassigned items.
7. Loan events provide a chronological audit history.
8. Alert dismissals are maintained separately for each librarian.

## 7. Technology

- Database: PostgreSQL
- ORM: Prisma
- Primary Key: UUID
- Data Access: Prisma Client
- Schema Management: Prisma migrations
