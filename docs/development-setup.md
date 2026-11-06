# EduConnect Development Setup

## Planned Application Structure

- client/ — React frontend with Tailwind CSS
- server/ — Node.js and Express backend
- docs/ — Shared development documentation

## Database and Authentication

- MySQL
- JWT authentication
- bcrypt password hashing

## Pending Decisions

- Final Node.js version for all team members
- ORM selection: Sequelize or Prisma
- Test framework selection

## Local Configuration

Each developer will use local environment files.

Actual database passwords, JWT secrets, and API keys must
not be committed.

Environment variable templates will be supplied through
.env.example files during application setup.

## Current Status

Repository cloned and initial folders created.
Application dependencies have not yet been installed.