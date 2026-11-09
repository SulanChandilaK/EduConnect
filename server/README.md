# EduConnect Backend

The backend REST API service for EduConnect.

## Project Environment & Versions

- **Node.js Version:** `v24.16.0` (Recommended: `>= 20.x`)
- **Express Version:** `^5.3.0`
- **Database:** MySQL 8.x

## Database & Setup

- **Schema Script:** [database/schema.sql](database/schema.sql)
- **Database Name:** `educonnect_db`
- **Seed Admin Script:** `npm run seed` (seeds initial administrator account)

## Default Admin Credentials

- **Email:** `admin@educonnect.com`
- **Password:** `AdminPassword123!`
- **Role:** `admin`

Run `npm run seed` to create this account if it has not been seeded yet.

## Documentation & Testing

- **API Documentation:** [API.md](API.md)
- **Postman Collection:** [postman/EduConnect.postman_collection.json](postman/EduConnect.postman_collection.json)
