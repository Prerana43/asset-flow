
# AssetFlow - Asset Lending Management System

AssetFlow is a web-based Asset Lending Management System designed to simplify the management of organizational assets and their lending lifecycle.

It provides separate interfaces for librarians and members, allowing organizations to manage their asset catalogue, handle borrowing requests, track issued items, process returns, and monitor overdue loans.

## Live Demo

- **Live Application:** https://asset-flow-fawn.vercel.app/
- **Backend API:** https://asset-flow-api.onrender.com
- **GitHub Repository:** https://github.com/Prerana43/asset-flow

## 1. Key Features

### Authentication and Role-Based Access
- User registration and login.
- JWT-based authentication.
- Password hashing using bcrypt.
- Separate Librarian and Member roles.
- Protected frontend routes and backend APIs.
- Backend role-based authorization.

### Catalogue Management
- Create, view, and update catalogue items.
- Archive and restore items.
- Search and filter catalogue records.
- Server-side pagination.
- Bulk catalogue import using CSV files.
- Prevent archiving items with active loans.

### Custodian Management
- Assign multiple librarians to catalogue items.
- Restrict librarian access based on custodian assignments.
- Allow librarians to access unassigned items.
- Prevent librarians from accessing items assigned exclusively to other librarians.

### Loan Management
- Members can request available items.
- Librarians can issue requested items.
- Librarians can directly issue items.
- Process item returns.
- Mark items as lost.
- Prevent multiple open loans for the same item.
- Validate loan status transitions.

### Loan History
- Maintain chronological loan event records.
- Track requests, issues, returns, and lost-item declarations.
- Record the user responsible for each loan event.

### Bulk Operations
- Perform bulk loan returns.
- Export currently issued loan records as CSV.

### Dashboard and Reporting
- View active catalogue statistics.
- Track items currently issued.
- Monitor overdue loans.
- View weekly return statistics.
- Display loan status breakdown.
- View custodian-wise statistics.
- Display an eight-week return chart.

### Overdue Alerts
- Automatically identify overdue issued loans.
- Display overdue alerts to librarians.
- Allow individual librarians to dismiss alerts.
- Maintain dismissal records separately for each librarian.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Database Hosting | Supabase |
| ORM | Prisma |
| Authentication | JWT |
| Password Hashing | bcrypt |
| HTTP Client | Axios |
| Icons | Lucide React |
| Charts | Recharts |

## 3. Project Structure

```text
asset-flow/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
├── server/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seedLibrarian.js
│   │
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   └── server.js
│   │
│   └── package.json
│
├── screenshots/
├── architecture.md
├── schema.md
├── plan.md
├── ai-prompts.md
├── decisions.md
├── .gitignore
└── README.md
```

*The structure above represents the intended organization. Include optional folders such as `screenshots/` and `migrations/` only if they exist in the repository.*

## 4. Prerequisites

Make sure the following are installed:

- Node.js
- npm
- Git
- PostgreSQL database through Supabase

## 5. Installation and Setup

### Step 1: Clone the Repository

```bash
git clone https://github.com/Prerana43/asset-flow.git
cd asset-flow
```

### Step 2: Install Backend Dependencies

```bash
cd server
npm install
```

### Step 3: Configure Backend Environment Variables

Create a `.env` file inside the `server` directory.

Add the following variables:

```env
DATABASE_URL=your_supabase_database_connection_string
JWT_SECRET=your_secure_jwt_secret
PORT=5000

LIBRARIAN_NAME=Your Librarian Name
LIBRARIAN_EMAIL=your_librarian_email
LIBRARIAN_PASSWORD=your_secure_password
```

Replace the placeholder values with your own configuration.

Do not commit the `.env` file to GitHub.

### Step 4: Generate Prisma Client

From the `server` directory, run:

```bash
npx prisma generate
```

### Step 5: Apply Database Migrations

If migration files already exist in the repository, run:

```bash
npx prisma migrate deploy
```

For a fresh development setup where no initial migration exists, create one using:

```bash
npx prisma migrate dev --name init
```

Then generate the Prisma Client if necessary:

```bash
npx prisma generate
```

### Step 6: Seed the Librarian Account

From the `server` directory, run:

```bash
node prisma/seedLibrarian.js
```

This creates the initial librarian account using the environment variables.

### Step 7: Start the Backend

```bash
npm run dev
```

The backend runs at:

```text
http://localhost:5000
```

### Step 8: Install Frontend Dependencies

Open another terminal from the project root:

```bash
cd client
npm install
```

### Step 9: Configure Frontend Environment Variables

Create a `.env` file inside the `client` directory.

```env
VITE_API_URL=http://localhost:5000/api
```

### Step 10: Start the Frontend

From the `client` directory, run:

```bash
npm run dev
```

The frontend runs at:

```text
http://localhost:5173
```

## 6. User Roles

### Librarian

A librarian can:

- Manage catalogue items.
- Create, edit, archive, and restore items.
- Assign multiple librarians as item custodians.
- View items assigned to them and unassigned items.
- Issue requested items.
- Directly issue items.
- Process returns.
- Mark items as lost.
- Perform bulk returns.
- Export issued loan records.
- View dashboard statistics.
- View and dismiss overdue alerts.

### Member

A member can:

- Register and log in.
- Browse active catalogue items.
- Search and filter catalogue items.
- Request available items.
- View personal loan records and their statuses.
- View personal loan event history.

## 7. Loan Lifecycle

The loan lifecycle follows these statuses:

| Status | Description |
|---|---|
| REQUESTED | Member has requested an item |
| ISSUED | Item has been issued |
| RETURNED | Item has been returned |
| LOST | Item has been marked as lost |

### Business Rules

- An item cannot have more than one open loan at a time.
- Open loans include `REQUESTED` and `ISSUED` statuses.
- Only issued loans can be returned or marked as lost.
- Archived items cannot be requested or issued.
- Items with active loans cannot be archived.
- Overdue loans are identified dynamically when an issued loan passes its due date.
- Overdue status is calculated rather than stored in the database.

## 8. Security and Business Rules

- Passwords are hashed using bcrypt before storage.
- Authentication is handled using JWT.
- User roles are verified on the backend.
- Members cannot access librarian-only operations.
- Librarians can access unassigned items and items assigned to them.
- Librarians cannot access items assigned exclusively to other librarians.
- Loan operations use database transactions to prevent conflicting open loans.
- Loan events are maintained as historical records and are not exposed through normal update or delete operations.
- Overdue alerts can be dismissed individually by each librarian.
- Environment variables are used for sensitive configuration.

## 9. CSV Catalogue Import

Librarians can import multiple catalogue items using a CSV file.

### Expected CSV Format

The CSV file must contain these headers:

```csv
title,category,code,description
Dell Laptop,Electronics,AST101,Office laptop
HP Monitor,Electronics,AST102,External monitor
Office Chair,Furniture,AST103,Ergonomic chair
```

### Import Instructions

1. Log in using a librarian account.
2. Open the Catalogue page.
3. Use the CSV import functionality.
4. Select the CSV file.
5. Upload the file.

The backend processes the rows and reports successful and unsuccessful imports. Duplicate item codes and invalid rows are handled by the import process.

The CSV file must use the form-data field name `file`.

## 10. API Overview

### Authentication APIs

| Endpoint | Method | Description |
|---|---|---|
| `/api/auth/register` | POST | Register a member |
| `/api/auth/login` | POST | User login |
| `/api/auth/me` | GET | Get current user |
| `/api/auth/members` | GET | List members, if authorized |

### Catalogue APIs

| Endpoint | Method | Description |
|---|---|---|
| `/api/items` | GET | List catalogue items |
| `/api/items` | POST | Create an item |
| `/api/items/:id` | GET | Get item details |
| `/api/items/:id` | PUT | Update an item |
| `/api/items/:id/archive` | PATCH | Archive an item |
| `/api/items/:id/restore` | PATCH | Restore an item |
| `/api/items/import` | POST | Bulk CSV import |
| `/api/items/librarians` | GET | List librarians |
| `/api/items/:id/custodians` | PUT | Assign custodians to an item |

### Loan APIs

| Endpoint | Method | Description |
|---|---|---|
| `/api/loans` | GET | List loans (Librarian) |
| `/api/loans` | POST | Request a loan (Member) |
| `/api/loans/mine` | GET | View the current member's loans |
| `/api/loans/direct` | POST | Directly issue a loan |
| `/api/loans/:id/issue` | PATCH | Issue a requested loan |
| `/api/loans/:id/return` | PATCH | Return an issued loan |
| `/api/loans/:id/lost` | PATCH | Mark a loan as lost |
| `/api/loans/bulk-return` | POST | Bulk return loans |
| `/api/loans/export/csv` | GET | Export issued loans |

### Dashboard and Alert APIs

| Endpoint | Method | Description |
|---|---|---|
| `/api/dashboard` | GET | Dashboard statistics |
| `/api/alerts` | GET | Retrieve overdue alerts |
| `/api/alerts/:id/dismiss` | PATCH | Dismiss an overdue alert |

All protected endpoints require a valid JWT. Access to specific operations depends on the user's role.

## 11. Demo Credentials

The application supports two roles: Librarian and Member.

### Librarian Account
- Email: Prerana@example.com
- Password: [Prerana#admin]

### Member Account
- Email: Alice@example.com
- Password: [Alice@22]

Use these credentials to explore the role-specific dashboards and features.

## 12. Documentation

Additional project documentation:

- `architecture.md` - Application architecture and system design.
- `schema.md` - Database schema and entity relationships.
- `plan.md` - Development phases and testing strategy.
- `ai-prompts.md` - AI-assisted development documentation.
- `decisions.md` - Technical decisions and their reasoning.

## 13. Screenshots

Add screenshots of the main application pages to the `screenshots/` directory.

Suggested screenshots:

### Librarian Dashboard

![Librarian Dashboard](screenshots/librarian-dashboard.png)

### Catalogue Management

![Catalogue Management](screenshots/catalogue.png)

### Loan Management

![Loan Management](screenshots/loans.png)

### Custodian Management

![Custodian Management](screenshots/custodian-management.png)

### Member Dashboard

![Member Dashboard](screenshots/member-dashboard.png)

### Member Loans

![Member Loans](screenshots/member-loans.png)



## 14. Future Improvements

Potential enhancements include:

- Email notifications for overdue loans.
- Advanced reporting and analytics.
- Automated scheduled overdue reminders.
- More detailed audit and activity reports.
- Improved catalogue import error reporting.
- Automated testing and CI/CD integration.

## 15. Author

Developed as an Asset Lending Management System project using React, Node.js, Express, PostgreSQL, and Prisma.
