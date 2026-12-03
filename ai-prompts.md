
# AI Usage and Prompts Documentation

## 1. Overview

AI tools were used during the development of AssetFlow as supporting tools for planning, implementation, debugging, testing, and documentation.

AI assistance helped accelerate development and clarify technical concepts. Generated suggestions and code were reviewed, modified where necessary, and tested before being incorporated into the application.

## 2. Areas Where AI Was Used

### 2.1 Project Planning and Architecture

AI assistance was used to:
- Break down the assignment requirements into development phases.
- Identify the major frontend and backend modules.
- Plan the database entities and their relationships.
- Understand the application architecture and data flow.

**Representative prompt:**

> Analyze the requirements for an Asset Lending Management System and suggest a modular architecture using React, Node.js, Express, PostgreSQL, and Prisma.

### 2.2 Database Design

AI assistance was used to:
- Identify the required database models.
- Design relationships between users, items, loans, and custodians.
- Understand foreign keys, unique constraints, and indexes.
- Review the database schema against application requirements.

**Representative prompt:**

> Design a Prisma database schema for an asset lending application with librarians, members, catalogue items, loan records, custodians, loan events, and overdue alert dismissals.

### 2.3 Backend Development

AI assistance was used for:
- Structuring Express routes and controllers.
- Implementing authentication and authorization middleware.
- Developing catalogue CRUD operations.
- Implementing loan lifecycle operations.
- Handling validation and error responses.
- Implementing bulk operations and CSV processing.
- Improving database transaction handling.

**Representative prompt:**

> Help implement a secure Express API for loan management with request, issue, direct issue, return, and lost-item operations. Include validation and prevent multiple open loans for the same item.

### 2.4 Frontend Development

AI assistance was used for:
- Structuring React pages and reusable components.
- Integrating frontend pages with backend APIs.
- Implementing forms, search, filters, and pagination.
- Displaying loan statuses and dashboard statistics.
- Handling API errors and loading states.
- Improving the user interface and navigation.

**Representative prompt:**

> Help build a React catalogue management page that integrates with an Express API and supports searching, filtering, pagination, item creation, editing, archiving, and restoration.

### 2.5 Debugging and Testing

AI assistance was used to:
- Understand backend and frontend errors.
- Debug API request and response mismatches.
- Identify issues in Prisma queries.
- Improve CSV import and export functionality.
- Review loan lifecycle validation.
- Suggest API test cases and edge cases.

**Representative prompt:**

> Analyze this controller and identify why the API is not behaving as expected. Explain the issue and suggest the smallest reliable correction.

### 2.6 Documentation

AI assistance was used to:
- Prepare architecture documentation.
- Explain database models and relationships.
- Organize the development plan.
- Document technical decisions.
- Prepare setup and execution instructions.

## 3. Human Review and Validation

AI-generated suggestions were not treated as automatically correct.

The following practices were followed:

- Reviewed generated code before using it.
- Modified implementations to match the actual project structure and database schema.
- Tested API endpoints using Postman.
- Verified frontend behavior in the browser.
- Corrected errors identified during integration.
- Checked business rules such as role-based access, loan lifecycle transitions, and custodian restrictions.

## 4. Limitations and Responsible Use

AI tools can produce incorrect assumptions, incomplete code, or implementations that do not match an existing project.

To address these limitations:

- Project-specific code was checked against the existing implementation.
- Database operations were reviewed for consistency.
- Security-sensitive operations were enforced on the backend.
- Important business rules were validated through testing.
- No credentials or secret environment variable values are included in this documentation.

## 5. Conclusion

AI served as a development assistant throughout the AssetFlow project. It supported faster implementation, debugging, technical understanding, and documentation.

The final application was assembled and validated through iterative development and manual verification.
