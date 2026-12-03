
# Project Development Plan

## 1. Project Overview

AssetFlow is an Asset Lending Management System designed to manage organizational assets, borrowing requests, loan transactions, returns, and overdue tracking.

The application provides separate interfaces and permissions for librarians and members.

## 2. Development Phases

### Phase 1: Project Setup and Architecture

- Set up the React frontend using Vite.
- Configure the Node.js and Express backend.
- Set up PostgreSQL using Supabase.
- Configure Prisma ORM for database operations.
- Establish frontend-backend communication using Axios.
- Configure environment variables and CORS.

**Status:** Completed

### Phase 2: Authentication and Authorization

- Implement user registration and login.
- Implement JWT-based authentication.
- Add password hashing.
- Implement protected routes.
- Enforce role-based access for librarians and members.
- Restrict librarian-only operations at the backend.

**Status:** Completed

### Phase 3: Catalogue Management

- Implement catalogue item creation.
- Implement item editing.
- Implement item archiving and restoration.
- Add catalogue search and category filtering.
- Implement pagination.
- Add bulk CSV catalogue import.
- Implement librarian custodian assignment.
- Restrict item visibility according to custodian assignments.

**Status:** Completed

### Phase 4: Loan Management

- Implement member loan requests.
- Implement librarian loan approval and issuing.
- Support direct loan issuing by librarians.
- Implement loan returns.
- Implement lost-item handling.
- Prevent multiple open loans for the same item.
- Validate loan dates and lifecycle transitions.

**Status:** Completed

### Phase 5: Loan History and Bulk Operations

- Record loan lifecycle events.
- Display chronological loan history.
- Implement bulk loan returns.
- Provide CSV export of issued loans.

**Status:** Completed

### Phase 6: Dashboard and Reporting

- Display catalogue statistics.
- Display active loan statistics.
- Display overdue loan statistics.
- Show returned loans for the current week.
- Display loan status breakdown.
- Display custodian-wise statistics.
- Provide an eight-week loan return chart.

**Status:** Completed

### Phase 7: Overdue Alerts

- Identify loans past their due dates.
- Display overdue alerts to librarians.
- Allow librarians to dismiss alerts.
- Maintain individual alert dismissal records.

**Status:** Completed

### Phase 8: Catalogue Validation and Business Rules

- Prevent archiving items with pending requests.
- Prevent archiving items with active issued loans.
- Prevent unauthorized custodian access.
- Validate item restoration.
- Enforce backend authorization for catalogue operations.

**Status:** Completed

### Phase 9: Documentation and Submission

- Document the application architecture.
- Document the database schema.
- Prepare the development plan.
- Document AI-assisted development.
- Record important technical decisions.
- Prepare the README with setup and execution instructions.
- Verify demo credentials and submission requirements.

**Status:** In Progress

## 3. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Backend | Node.js |
| API Framework | Express.js |
| Database | PostgreSQL |
| Database Hosting | Supabase |
| ORM | Prisma |
| Authentication | JSON Web Tokens |
| Password Hashing | bcrypt |
| HTTP Client | Axios |
| Icons | Lucide React |
| Charts | Recharts |

## 4. Testing Strategy

The application is tested through API testing and frontend verification.

### Authentication Testing
- Register a new member.
- Login with valid credentials.
- Verify invalid login handling.
- Verify protected routes.
- Verify role-based access restrictions.

### Catalogue Testing
- Create catalogue items.
- Update existing items.
- Search and filter catalogue records.
- Archive and restore items.
- Test CSV import.
- Assign and verify custodians.
- Verify catalogue visibility restrictions.

### Loan Testing
- Submit a loan request as a member.
- Issue a requested loan as a librarian.
- Create direct loans.
- Return issued loans.
- Mark issued loans as lost.
- Verify duplicate open loan prevention.
- Verify loan history events.

### Bulk Operations Testing
- Perform bulk returns.
- Verify successful and unsuccessful return results.
- Export issued loans as CSV.

### Dashboard and Alert Testing
- Verify dashboard statistics.
- Verify loan status breakdown.
- Verify return chart data.
- Test overdue alert generation.
- Test alert dismissal.

## 5. Development Approach

The application was developed incrementally, with backend functionality implemented before integrating corresponding frontend features.

The development process followed these principles:

- Modular frontend components and backend controllers.
- Separation of routes, controllers, middleware, and database access.
- Server-side validation and authorization.
- Consistent API response structures.
- Transaction-based handling of critical loan operations.
- Database constraints to maintain data integrity.
- Incremental API and UI testing.

## 6. Current Project Status

The core application features have been implemented, including authentication, catalogue management, custodian management, loan lifecycle operations, bulk operations, dashboards, and overdue alerts.

The remaining work focuses on documentation, final verification, and submission preparation.
