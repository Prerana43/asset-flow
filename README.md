
# AssetFlow - Asset Lending Management System

AssetFlow is a web-based Asset Lending Management System designed to simplify the management of organizational assets and their lending lifecycle.

It provides separate interfaces for librarians and members, allowing organizations to manage their asset catalogue, handle borrowing requests, track issued items, process returns, and monitor overdue loans.

## 1. Key Features

### Authentication and Role-Based Access
- User registration and login.
- JWT-based authentication.
- Separate Librarian and Member roles.
- Protected frontend routes and backend APIs.

### Catalogue Management
- Create, view, and update catalogue items.
- Archive and restore items.
- Search and filter catalogue records.
- Server-side pagination.
- Bulk catalogue import using CSV files.

### Custodian Management
- Assign multiple librarians to catalogue items.
- Restrict librarian access based on custodian assignments.
- Allow access to unassigned items.

### Loan Management
- Members can request items.
- Librarians can issue requested items.
- Librarians can directly issue items.
- Process item returns.
- Mark items as lost.
- Prevent multiple open loans for the same item.

### Loan History
- Maintain chronological loan event records.
- Track requests, issues, returns, and lost-item declarations.

### Bulk Operations
- Perform bulk loan returns.
- Export issued loan records as CSV.

### Dashboard and Reporting
- View catalogue statistics.
- Track active and overdue loans.
- View weekly return statistics.
- Display loan status breakdown.
- View custodian-wise statistics.
- Display an eight-week return chart.

### Overdue Alerts
- Automatically identify overdue issued loans.
- Display overdue alerts to librarians.
- Allow individual librarians to dismiss alerts.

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
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── services/
│       ├── App.jsx
│       └── main.jsx
│
├── server/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seedLibrarian.js
│   │
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── routes/
│       └── server.js
│
├── architecture.md
├── schema.md
├── plan.md
├── ai-prompts.md
├── decisions.md
└── README.md
```

## 4. Prerequisites

Make sure the following are installed:

- Node.js
- npm
- PostgreSQL database through Supabase
- Git

## 5. Installation and Setup

### Step 1: Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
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

```bash
npx prisma migrate deploy
```

If setting up the database for the first time without existing migrations, create the initial migration using:

```bash
npx prisma migrate dev --name init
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

Open another terminal:

```bash
cd asset-flow/client
npm install
```

### Step 9: Configure Frontend Environment Variables

Create a `.env` file inside the `client` directory.

```env
VITE_API_URL=http://localhost:5000/api
```

### Step 10: Start the Frontend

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
- Assign item custodians.
- Issue requested items.
- Directly issue items.
- Process returns.
- Mark items as lost.
- Perform bulk returns.
- Export issued loan records.
- View dashboard statistics.
- Manage overdue alerts.

### Member

A member can:

- Register and log in.
- Browse active catalogue items.
- Search and filter catalogue items.
- Request available items.
- View personal loan records and their statuses.

## 7. Loan Lifecycle

The loan lifecycle follows these statuses:

| Status | Description |
|---|---|
| REQUESTED | Member has requested an item |
| ISSUED | Item has been issued |
| RETURNED | Item has been returned |
| LOST | Item has been marked as lost |

An item cannot have more than one open loan at a time.

Overdue loans are identified dynamically when an issued loan passes its due date.

## 8. API Overview

| Endpoint | Method | Description |
|---|---|---|
| `/api/auth/register` | POST | Register a member |
| `/api/auth/login` | POST | User login |
| `/api/auth/me` | GET | Get current user |
| `/api/items` | GET | List catalogue items |
| `/api/items` | POST | Create an item |
| `/api/items/:id` | GET | Get item details |
| `/api/items/:id` | PUT | Update an item |
| `/api/items/:id/archive` | PATCH | Archive an item |
| `/api/items/:id/restore` | PATCH | Restore an item |
| `/api/items/import` | POST | Bulk CSV import |
| `/api/items/librarians` | GET | List librarians |
| `/api/loans` | GET | List loans |
| `/api/loans` | POST | Request a loan |
| `/api/loans/direct` | POST | Directly issue a loan |
| `/api/loans/:id/issue` | PATCH | Issue a requested loan |
| `/api/loans/:id/return` | PATCH | Return an issued loan |
| `/api/loans/:id/lost` | PATCH | Mark a loan as lost |
| `/api/loans/bulk-return` | POST | Bulk return loans |
| `/api/loans/export/csv` | GET | Export issued loans |
| `/api/dashboard` | GET | Dashboard statistics |
| `/api/alerts` | GET | Retrieve overdue alerts |
| `/api/alerts/:id/dismiss` | PATCH | Dismiss an overdue alert |

All endpoints requiring authentication must be accessed with a valid JWT.

## 9. Demo Credentials

The initial librarian account is created using the environment variables configured during setup.

For submission, provide the evaluator with:

| Account | Email | Password |
|---|---|---|
| Librarian | Your configured librarian email | Share securely |
| Member | Register a new member account | Chosen during registration |

Do not publish actual passwords or secret credentials in the public repository.

## 10. Documentation

Additional project documentation:

- `architecture.md` - Application architecture and system design.
- `schema.md` - Database schema and entity relationships.
- `plan.md` - Development phases and testing strategy.
- `ai-prompts.md` - AI-assisted development documentation.
- `decisions.md` - Technical decisions and their reasoning.

## 11. Future Improvements

Potential enhancements include:

- Email notifications for overdue loans.
- Advanced reporting and analytics.
- Automated scheduled overdue reminders.
- More detailed audit and activity reports.
- Improved catalogue import error reporting.

## 12. Author

Developed as an Asset Lending Management System project using React, Node.js, Express, PostgreSQL, and Prisma.
