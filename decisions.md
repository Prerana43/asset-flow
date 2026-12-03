
# Technical Decisions

This document records the major technical and architectural decisions made during the development of AssetFlow.

## 1. Technology Selection

### Decision: React with Vite for the frontend

**Reason:**
- React supports reusable UI components.
- Component-based development makes the application easier to maintain.
- Vite provides a fast development environment.

### Decision: Node.js and Express.js for the backend

**Reason:**
- Express provides a lightweight framework for building REST APIs.
- Node.js allows JavaScript to be used across the frontend and backend.
- Middleware makes authentication, authorization, and validation easier to organize.

### Decision: PostgreSQL with Supabase

**Reason:**
- PostgreSQL provides relational data management.
- The application contains entities with clear relationships, such as users, items, and loans.
- Supabase provides managed PostgreSQL database hosting.

### Decision: Prisma ORM

**Reason:**
- Prisma provides type-safe database access.
- It simplifies database queries and relationship handling.
- Schema migrations help manage database changes.

**Implementation note:**

Prisma version 6.19 was used to avoid configuration incompatibilities encountered with Prisma 7 during project setup.

## 2. Authentication and Authorization

### Decision: JWT-based authentication

**Reason:**
- JWT allows stateless authentication between the frontend and backend.
- Protected API routes can verify user identity.
- The backend can retrieve the current user's role before authorizing an operation.

### Decision: Store user roles in the database

Two roles are supported:

- LIBRARIAN
- MEMBER

Role checks are enforced on the backend rather than relying only on frontend navigation or visibility.

### Decision: Use Supabase for database hosting, not authentication

The application uses its own authentication implementation with hashed passwords and JWTs.

Supabase is used as the PostgreSQL database provider.

## 3. Database Design

### Decision: Use UUIDs as primary keys

**Reason:**
- UUIDs provide unique identifiers for records.
- They avoid depending on sequential numeric IDs.
- They work well across related database entities.

### Decision: Use a separate Custodian model

**Reason:**

An item can be assigned to multiple librarians, and a librarian can manage multiple items.

A separate Custodian model implements this many-to-many relationship and prevents duplicate assignments through a composite unique constraint.

### Decision: Use a separate LoanEvent model

**Reason:**

Loan status alone does not provide a complete history of what happened to an item.

LoanEvent records actions such as:
- REQUESTED
- ISSUED
- RETURNED
- LOST

This provides a chronological audit trail.

### Decision: Use a separate AlertDismissal model

**Reason:**

Overdue alerts should be dismissible independently by each librarian.

A separate model ensures that dismissing an alert for one librarian does not automatically dismiss it for everyone.

## 4. Loan Lifecycle Decisions

### Decision: Represent overdue loans using a computed condition

Overdue is not stored as a separate LoanStatus enum value.

Instead, a loan is considered overdue when:
- Its status is ISSUED.
- Its due date is earlier than the current date and time.

**Reason:**
- Avoids storing a status that changes automatically with time.
- Prevents inconsistencies between the due date and stored status.
- Allows overdue loans to be identified dynamically.

### Decision: Prevent duplicate open loans

REQUESTED and ISSUED are treated as open loan statuses.

Before creating or issuing a loan, the backend checks whether the item already has another open loan.

Critical loan operations use database transactions and item-level locking to reduce concurrency issues.

### Decision: Use soft archiving for catalogue items

Items are archived using an `archived` Boolean field instead of being permanently deleted.

**Reason:**
- Preserves historical loan records.
- Allows items to be restored.
- Avoids breaking relationships with existing transactions.

Items with pending requests or active issued loans cannot be archived.

## 5. Custodian Access Control

### Decision: Restrict librarian visibility based on custodian assignment

The following access rules are implemented:

- Members can browse all active catalogue items.
- Librarians can access unassigned items.
- Librarians can access items assigned to themselves.
- Librarians cannot access items assigned exclusively to other librarians.

**Reason:**

This provides controlled responsibility for catalogue management without introducing an additional administrator role.

## 6. API and Data Handling

### Decision: Use REST APIs

**Reason:**
- REST provides a clear separation between frontend and backend.
- HTTP methods represent operations consistently.
- APIs can be tested independently using tools such as Postman.

### Decision: Implement server-side filtering and pagination

Catalogue and librarian loan listings support server-side search, filtering, sorting, and pagination.

**Reason:**
- Reduces the amount of data transferred to the frontend.
- Improves scalability as records increase.
- Keeps filtering behavior consistent.

### Decision: Use CSV for bulk operations

CSV is used for catalogue import and issued-loan export.

**Reason:**
- CSV files are easy to create and edit.
- They are supported by common spreadsheet applications.
- They provide a simple format for bulk data exchange.

## 7. Security and Data Integrity

The following practices were adopted:

- Passwords are hashed before storage.
- JWT verification protects private API routes.
- Role-based authorization is enforced by backend middleware.
- Input validation is performed before database operations.
- Unique constraints prevent duplicate records where required.
- Database transactions protect important multi-step operations.
- Environment variables are used for sensitive configuration.

## 8. Summary

The technical decisions were made to keep AssetFlow modular, maintainable, and consistent with its business requirements.

The design prioritizes data integrity, backend authorization, traceable loan activity, and controlled catalogue access.
