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
- **Authorization Header (for protected routes):**
  ```http
  Authorization: Bearer <JWT_TOKEN>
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

### Authentication & Session

#### `POST /auth/register`
Register a new user account in the database.

- **Authentication:** None (Public)
- **Request Body Parameters:**
  - `name` or `fullName` (string, required): Full name of the user
  - `email` (string, required): Valid email address
  - `password` (string, required): Minimum 8 characters
  - `role` (string, optional): `'student'`, `'tutor'`, or `'admin'`. Defaults to `'student'`
  - `mobile` or `phone` (string, required): Valid mobile phone number with 9 to 15 digits (e.g. `'+94 77 123 4567'` or `'0771234567'`)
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
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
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

---

#### `POST /auth/login`
Authenticate user credentials and receive a JWT session token.

- **Authentication:** None (Public)
- **Request Body Parameters:**
  - `email` (string, required): Registered user email
  - `password` (string, required): User password
  - `role` (string, optional): `'student'`, `'tutor'`, or `'admin'`. Verifies account matches the selected role.

- **Example Request Body:**
  ```json
  {
    "email": "kasun@example.com",
    "password": "Password123",
    "role": "student"
  }
  ```

- **Success Response (200 OK):**
  ```json
  {
    "status": "success",
    "message": "Login successful",
    "data": {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": {
        "id": 1,
        "fullName": "Kasun Perera",
        "email": "kasun@example.com",
        "role": "student",
        "mobile": "+94 77 123 4567",
        "academicLevel": "GCE A/L",
        "status": "active",
        "tutorProfile": null
      }
    }
  }
  ```

- **Error Responses:**
  - Missing field (400 Bad Request):
    ```json
    {
      "status": "error",
      "message": "Email and password are required"
    }
    ```
  - Invalid credentials or role mismatch (401 Unauthorized):
    ```json
    {
      "status": "error",
      "message": "Invalid email or password"
    }
    ```

---

#### `GET /auth/me`
Retrieve profile of the currently authenticated user session.

- **Authentication:** Required (Bearer Token)
- **Request Header:**
  ```http
  Authorization: Bearer <JWT_TOKEN>
  ```
- **Success Response (200 OK):**
  ```json
  {
    "status": "success",
    "data": {
      "user": {
        "id": 1,
        "fullName": "Kasun Perera",
        "email": "kasun@example.com",
        "role": "student",
        "mobile": "+94 77 123 4567",
        "academicLevel": "GCE A/L",
        "status": "active",
        "createdAt": "2026-11-08T05:30:00.000Z",
        "tutorProfile": null
      }
    }
  }
  ```
- **Error Response (401 Unauthorized):**
  - Missing token:
    ```json
    {
      "status": "error",
      "message": "Authentication token is missing"
    }
    ```
  - Revoked or expired token:
    ```json
    {
      "status": "error",
      "message": "Token has been revoked. Please log in again."
    }
    ```

---

#### `POST /auth/logout`
Revoke active session token on the server and add it to the database blacklist.

- **Authentication:** Optional Header (`Authorization: Bearer <JWT_TOKEN>`) or Body (`{"token": "..."}`)
- **Success Response (200 OK):**
  ```json
  {
    "status": "success",
    "message": "Logout successful"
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
5. The `token` collection variable can be set to test protected requests like `GET /auth/me`.

### Tutors

#### `GET /tutors`
Search verified tutors. Only tutors with an approved profile and an active account are returned.

- **Authentication:** Required (Bearer Token, any role)
- **Query Parameters (all optional):**
  - `subject` (string): exact subject, e.g. `ICT`
  - `level` (string): exact academic level, e.g. `GCE A/L`
  - `minPrice`, `maxPrice` (number): hourly rate range
  - `sort` (string): `newest` (default), `price_asc`, `price_desc`
  - `page` (number, default 1), `limit` (number, default 12, max 50)
- **Success Response (200 OK):** `data.tutors` (array with `id`, `fullName`, `headline`, `bio`, `hourlyRate`, `subjects`, `levels`, `rating`, `reviewCount`) and `data.pagination` (`page`, `limit`, `total`, `totalPages`)
- **Error Response (400):** invalid `minPrice` or `maxPrice`