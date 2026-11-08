# EduConnect API Documentation

A simple API reference for frontend developers connecting to the EduConnect backend.

---

## 1. General Info

- **Base URL:** `http://localhost:5000/api`
- **Default Headers:**
  ```http
  Content-Type: application/json
  Accept: application/json
  ```

---

## 2. Standard Response Formats

### Success Response
```json
{
  "status": "success",
  "data": {}
}
```

### Error Response
```json
{
  "status": "error",
  "message": "Detailed error message here"
}
```

---

## 3. Active Endpoints

### Health Check

#### `GET /health`
Check if the backend server is running and reachable.

- **Authentication:** None (Public)
- **Request Body:** None
- **Response (200 OK):**
  ```json
  {
    "status": "ok",
    "message": "EduConnect Backend API is running",
    "timestamp": "2026-11-08T04:00:00.000Z"
  }
  ```

---

### Authentication

#### `POST /auth/register`
Register a new user account in the database.

- **Authentication:** None (Public)
- **Request Headers:**
  ```http
  Content-Type: application/json
  ```
- **Request Body Parameters:**
  - `name` or `fullName` (string, required): Full name of the user
  - `email` (string, required): Valid email address
  - `password` (string, required): Minimum 8 characters
  - `role` (string, optional): `'student'`, `'tutor'`, or `'admin'`. Defaults to `'student'`
  - `mobile` or `phone` (string, optional): Mobile phone number
  - `academicLevel` (string, optional): Academic level for students (e.g. `'GCE O/L'`, `'GCE A/L'`, `'Other'`)

- **Example Request Body:**
  ```json
  {
    "fullName": "Kasun Perera",
    "email": "kasun@example.com",
    "password": "Password123",
    "role": "student",
    "mobile": "+94 77 123 4567",
    "academicLevel": "GCE A/L"
  }
  ```

- **Success Response (201 Created):**
  ```json
  {
    "status": "success",
    "message": "User registered successfully",
    "data": {
      "user": {
        "id": 1,
        "fullName": "Kasun Perera",
        "email": "kasun@example.com",
        "role": "student",
        "mobile": "+94 77 123 4567",
        "academicLevel": "GCE A/L",
        "status": "active"
      }
    }
  }
  ```

- **Error Responses:**
  - Missing or invalid field (400 Bad Request):
    ```json
    {
      "status": "error",
      "message": "Full name is required"
    }
    ```
  - Email already exists (409 Conflict):
    ```json
    {
      "status": "error",
      "message": "An account with this email already exists"
    }
    ```
  - Database service unavailable (503 Service Unavailable):
    ```json
    {
      "status": "error",
      "message": "Database connection failed. Ensure your MySQL server is running in MySQL Workbench."
    }
    ```

---

## 4. Postman Collection

The Postman collection for this API is located at:
`server/postman/EduConnect.postman_collection.json`

To import into Postman:
1. Open Postman.
2. Click **Import**.
3. Select `server/postman/EduConnect.postman_collection.json`.
4. The collection variable `baseUrl` is set to `http://localhost:5000/api`.
