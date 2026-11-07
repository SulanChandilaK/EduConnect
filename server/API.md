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
    "timestamp": "2026-11-07T05:30:00.000Z"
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
