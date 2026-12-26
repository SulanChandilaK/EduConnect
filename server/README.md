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

## Tutor Document Storage

Uploaded tutor documents are saved in a private folder, never in the repository. The server creates the folder on the first upload.

- **Your own computer:** `EduConnect-private/tutor-documents` in your home folder. No setup needed.
- **Hosted server (Railway):** files outside a volume are lost on every deployment. Add a volume with the mount path `/data` and set `DOCUMENT_DIR=/data/tutor-documents`.
- On Mac and Linux, only the owner may open the folder. If uploads fail with an "owner-only permissions" error in the server log, run `chmod 700` on it.

## Default Admin Credentials

- **Email:** `admin@educonnect.com`
- **Password:** `AdminPassword123!`
- **Role:** `admin`

Run `npm run seed` to create this account if it has not been seeded yet.

## Documentation & Testing

- **API Documentation:** [API.md](API.md)
- **Postman Collection:** [postman/EduConnect.postman_collection.json](postman/EduConnect.postman_collection.json)