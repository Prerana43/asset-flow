
# AssetFlow - System Architecture

## 1. Overview

AssetFlow is an Asset Lending Management System that allows organizations to manage their asset catalogue, track lending activities, and monitor overdue loans.

The application follows a client-server architecture with a React frontend, Node.js and Express backend, and PostgreSQL database.

## 2. Technology Stack

### Frontend
- React
- Vite
- Tailwind CSS
- React Router
- Axios
- Lucide React

### Backend
- Node.js
- Express.js
- Prisma ORM
- JWT Authentication
- bcrypt
- Multer
- CSV Parse

### Database
- PostgreSQL
- Supabase (database hosting)

## 3. Architecture Diagram

```mermaid
flowchart TD
    A[User: Librarian / Member] --> B[React Frontend]
    B --> C[Axios API Requests]
    C --> D[Express REST API]
    D --> E[JWT Authentication & Role Authorization]
    E --> F[Controllers]
    F --> G[Prisma ORM]
    G --> H[(PostgreSQL Database)]
```

## 4. Application Layers

### Presentation Layer
The React frontend provides separate interfaces for librarians and members.

It includes:
- Dashboard
- Asset catalogue
- Loan management
- Overdue alerts

### API Layer
The Express backend exposes REST API endpoints for authentication, catalogue management, loans, dashboard statistics, and alerts.

### Authentication and Authorization
- Users authenticate using email and password.
- Passwords are hashed using bcrypt.
- JWT tokens are used to authenticate API requests.
- Role-based middleware restricts librarian-only operations.
- Members can request loans, while librarians manage issuing and returns.

### Business Logic Layer
Controllers handle application operations such as:
- Creating and updating assets
- Assigning custodians
- Requesting and issuing loans
- Returning or marking assets as lost
- Bulk loan returns
- CSV import and export
- Dashboard statistics
- Overdue alert management

### Data Layer
Prisma ORM communicates with the PostgreSQL database.

The database stores users, items, loans, custodians, loan events, and alert dismissals.

## 5. Loan Lifecycle

A loan follows these main states:

- REQUESTED: A member requests an asset.
- ISSUED: The asset is issued to the member.
- RETURNED: The asset is returned.
- LOST: The asset is marked as lost.

Overdue status is calculated dynamically by checking whether an issued loan's due date has passed.

## 6. Important Design Decisions

- Role-based authorization is enforced on the backend.
- Transactions and database locking help prevent duplicate open loans for the same item.
- Loan events maintain an immutable history of important loan operations.
- Search, filtering, sorting, and pagination are handled on the server for librarian loan listings.
- Overdue status is calculated rather than stored.
- Alert dismissals are tracked separately for each librarian.

## 7. Deployment

- Frontend: Vercel
- Database: Supabase PostgreSQL
- Backend: Node.js and Express deployment

Deployment URLs and environment configuration are documented in the README.
```
