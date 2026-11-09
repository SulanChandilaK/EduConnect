# EduConnect

A student–tutor matching and booking platform developed for
CIS3012 by Group 03 at the University of Sri Jayewardenepura.

## User Roles

- Student
- Tutor
- Administrator

## Planned Technology Stack

- Frontend: React.js and Tailwind CSS
- Backend: Node.js and Express.js
- Database: MySQL
- Authentication: JWT and bcrypt
- Payments: Stripe sandbox

The ORM and test framework will be confirmed during setup.

## Repository Structure

- client/ — React frontend
- server/ — Express backend
- docs/ — Project documentation

## Backend Setup & Commands

1. Database setup: run [server/database/schema.sql](server/database/schema.sql) in MySQL Workbench to initialize `educonnect_db` and tables.
2. Environment config: create `server/.env` from `server/.env.example` and configure MySQL credentials.
3. Seed administrator account:
   ```bash
   cd server
   npm install
   npm run seed
   ```
4. Run backend server:
   ```bash
   npm run dev
   ```
5. API documentation: refer to [server/API.md](server/API.md) for endpoint details and test formats.

## Default Admin Credentials

To sign in as an administrator on the frontend (`/login`) or test administrative endpoints:

- **Email:** `admin@educonnect.com`
- **Password:** `AdminPassword123!`
- **Role:** `admin`

If the database was freshly created, run `npm run seed` in the `server` directory to create this account.

## Team Workflow

- Create a separate branch for each task.
- Open a pull request when the task is ready.
- Ask another team member to review changes before merging.
- Keep unrelated changes out of the same pull request.
- Never commit passwords, API keys, tokens, or real user data.

## Current Milestone

Repository setup, followed by authentication and role-based login.
