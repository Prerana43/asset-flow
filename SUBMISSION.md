# AssetFlow - Project Submission

## Project Information

- **Project Name:** AssetFlow
- **Project Type:** Asset Lending Management System
- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL (Supabase)
- **ORM:** Prisma
- **Authentication:** JWT-based authentication

## Project Links

- **Live Application:** https://asset-flow-fawn.vercel.app/
- **Backend API:** https://asset-flow-api.onrender.com
- **GitHub Repository:** https://github.com/Prerana43/asset-flow

## Application Roles

AssetFlow provides two role-based interfaces:

### 1. Librarian

- Manage the asset catalogue.
- Create, edit, archive, and restore items.
- Assign custodians to items.
- Issue and return assets.
- Manage loan requests.
- View loan history and overdue alerts.
- Import and export CSV data.
- View dashboard statistics.

### 2. Member

- Browse available assets.
- Search and explore the catalogue.
- Request assets for borrowing.
- View personal loan history and statuses.
- Access a personalized dashboard.

## Key Features

- Role-based authentication and authorization.
- Asset catalogue management.
- Complete loan lifecycle management.
- Prevention of duplicate active loans.
- Multiple custodians per asset.
- Server-side search, filtering, sorting, and pagination.
- Bulk CSV catalogue import.
- Bulk loan returns and CSV export.
- Dashboard analytics and return trends.
- Overdue loan alerts with dismissal functionality.
- Loan event history for tracking lifecycle changes.

## Database and Setup

The project uses PostgreSQL with Prisma ORM. Database schema migrations are included in the `server/prisma/migrations/` directory.

For local setup instructions, environment variables, and database configuration, refer to the main [README.md](README.md).

## Documentation

The following supporting documents are included:

- `docs/architecture.md` - System architecture and application structure.
- `docs/schema.md` - Database schema and entity relationships.
- `docs/plan.md` - Project implementation plan.
- `docs/ai-prompts.md` - AI tools and prompts used during development.
- `docs/decisions.md` - Technical and architectural decisions.

## Deployment Information

- Frontend deployed on Vercel.
- Backend deployed on Render.
- PostgreSQL database hosted on Supabase.

**Note:** The backend is hosted on Render's free tier. The first request after a period of inactivity may take some time while the service starts.

---

**Submitted Project:** AssetFlow  
**Repository:** https://github.com/Prerana43/asset-flow