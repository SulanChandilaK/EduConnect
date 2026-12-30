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

### Admin: Accounts and Settings

All `/admin` endpoints need `Authorization: Bearer <token>` from an admin account. Other roles get `403`.

#### `GET /admin/users`
All student and tutor accounts, newest first. Admin accounts are not listed.

- **Success Response (200 OK):**
  ```json
  {
    "status": "success",
    "data": {
      "users": [
        {
          "id": 12,
          "fullName": "Kasun Perera",
          "email": "kasun@example.com",
          "role": "student",
          "mobile": "0771234567",
          "academicLevel": "GCE A/L",
          "status": "active",
          "createdAt": "2026-12-26T10:00:00.000Z"
        }
      ]
    }
  }
  ```

#### `POST /admin/users`
Creates a student or tutor account. A tutor also gets an empty draft profile.

- **Body:** `{ "fullName", "email", "mobile", "role": "student" | "tutor", "password", "academicLevel" }` (`academicLevel` is optional and only saved for students; `password` needs 8 or more characters)
- **Success (201):** `{ "user": { ... } }` in `data`
- **Errors:** `400` invalid field, `409` email already used

#### `PATCH /admin/users/:id`
Edits, suspends or reactivates an account. Send only the fields to change.

- **Body:** any of `fullName`, `email`, `mobile`, `academicLevel`, `status` (`"active"` or `"suspended"`)
- **Success (200):** `{ "user": { ... } }` in `data`
- **Errors:** `400` invalid field, `404` not found (also for admin accounts), `409` email already used

A suspended user can't log in, and their current token stops working straight away. Their bookings stay as they are.

#### `DELETE /admin/users/:id`
Deletes an account that has no bookings and no uploaded documents.

- **Success (200):** `"message": "Account deleted."`
- **Errors:** `404` not found, `409` the account has bookings or documents (suspend it instead)

#### `GET /admin/settings`
- **Success Response (200 OK):**
  ```json
  {
    "status": "success",
    "data": {
      "subjects": [{ "id": 1, "name": "Physics", "isActive": true }],
      "levels": [{ "id": 1, "name": "GCE A/L", "isActive": true }],
      "commissionRate": 10
    }
  }
  ```

#### `POST /admin/subjects` and `POST /admin/levels`
- **Body:** `{ "name": "Physics" }` (subjects up to 100 characters, levels up to 50)
- **Success (201):** `{ "item": { "id", "name", "isActive" } }` in `data`
- **Errors:** `400` invalid name, `409` already in the list

#### `PATCH /admin/subjects/:id` and `PATCH /admin/levels/:id`
Renames, hides or shows one item. Renaming does not change profiles that already use the old name.

- **Body:** `{ "name": "..." }`, `{ "isActive": false }` or both
- **Success (200):** `{ "item": { ... } }` in `data`
- **Errors:** `400` invalid value, `404` not found, `409` name already in the list

#### `PUT /admin/commission`
- **Body:** `{ "commissionRate": 12.5 }` (0 to 100, up to 2 decimal places)
- **Success (200):** `{ "commissionRate": 12.5 }` in `data`

The new rate applies to payments that succeed after the change. Older payments keep their saved amounts.

#### `GET /admin/reports`
All-time platform totals for the admin Reports page.

- **Success Response (200 OK):**
  ```json
  {
    "status": "success",
    "data": {
      "users": { "students": 42, "tutors": 12 },
      "bookings": { "pending": 6, "accepted": 9, "completed": 31, "declined": 4, "cancelled": 5 },
      "revenue": 68000,
      "commission": 6800,
      "tutors": [
        { "id": 1, "name": "Kasun Perera", "sessions": 14, "earnings": 25200, "rating": 4.7, "reviewCount": 9 }
      ]
    }
  }
  ```

- `users` includes suspended accounts, but not admins.
- `revenue` and `commission` are in LKR and count successful payments only.
- `tutors` lists tutors with at least one completed session, highest earnings first. `id` is the tutor profile id, `earnings` is after commission, and `rating` is `0` when there are no reviews.

### Disputes

#### `POST /disputes`
Student or tutor of the session. Reports a problem with an accepted or completed session, after its start time. Each person can have one open dispute per session.

- **Body:** `{ "bookingId": 12, "description": "The tutor did not join the session." }` (1 to 1000 characters)
- **Success Response (201 Created):**
  ```json
  {
    "status": "success",
    "message": "Your problem was reported. An administrator will review it.",
    "data": {
      "dispute": {
        "id": 1,
        "bookingId": 12,
        "description": "The tutor did not join the session.",
        "status": "open",
        "resolution": null,
        "createdAt": "2026-12-26T10:00:00.000Z"
      }
    }
  }
  ```
- **Errors:** `400` invalid field, `404` booking not found or not yours, `409` session not started, not accepted or completed, or you already have an open dispute for it

#### `GET /disputes/me`
The disputes the logged-in student or tutor raised, newest first: `{ "disputes": [ ... ] }` in `data`, with the same fields as above.

#### `GET /admin/disputes?status=open`
Admin only. `status` is `open` (default) or `resolved`. Oldest first.

- **Success (200):** `{ "disputes": [ ... ] }` in `data`. Each one also has `raisedBy` (name) and `raisedByRole` (`student` or `tutor`).

#### `PATCH /admin/disputes/:id/resolve`
Admin only. Closes the dispute and sends the decision to the student and the tutor as a notification.

- **Body:** `{ "resolution": "..." }` (1 to 1000 characters)
- **Success (200):** `{ "dispute": { ... } }` in `data`
- **Errors:** `400` invalid resolution, `404` not found, `409` already resolved

### Catalogue

#### `GET /catalogue`
The visible subjects and levels, for dropdowns. No login needed.

- **Success (200):** `{ "subjects": [{ "id", "name" }], "levels": [{ "id", "name" }] }` in `data`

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
  - `minRating` (number, 1 to 5): only tutors whose average rating is at least this. Tutors with no reviews are left out.
  - `day` (string): full day name, `Monday` to `Sunday` (case-sensitive, same as the availability API). Only tutors with at least one weekly slot on that day are returned.
  - `sort` (string): `recommended` (default), `newest`, `price_asc`, `price_desc`
  - `page` (number, default 1), `limit` (number, default 12, max 50)
- **Recommended order:**
  1. Higher average rating (a tutor with no reviews is ranked as if rated 3 out of 5)
  2. Most open slots (on the chosen `day`, or across the whole week if no day is given)
  3. Earliest start time on the chosen day (only when `day` is given)
  4. Lower hourly rate
- **Success Response (200 OK):** `data.tutors` (array with `id`, `fullName`, `headline`, `bio`, `hourlyRate`, `subjects`, `levels`, `availableSlots`, `rating`, `reviewCount`) and `data.pagination` (`page`, `limit`, `total`, `totalPages`). `availableSlots` is the number of weekly slots on the chosen day, or for the whole week if no day is given. It does not subtract bookings; use `GET /bookings/booked-slots` for a real date. `rating` is the average rating to 1 decimal place. If `reviewCount` is 0, `rating` is 0 and means "no reviews yet".
- **Error Response (400):** invalid `minPrice`, `maxPrice` or `minRating`, or a `day` that is not `Monday` to `Sunday`

#### `GET /tutors/:id`

Returns the public profile of one verified tutor. Available to any logged-in user (student, tutor or admin).

**Headers:** `Authorization: Bearer <token>`

**Path parameter:** `id` is the tutor profile id, the same `id` returned by `GET /tutors`. It must be a number.

**Success response (200):**

```json
{
  "status": "success",
  "data": {
    "tutor": {
      "id": 1,
      "fullName": "Test Tutor One",
      "headline": "ICT tutor for A/L and O/L",
      "bio": "Test bio",
      "hourlyRate": 2000,
      "qualifications": ["BSc Information Systems"],
      "subjects": ["ICT"],
      "levels": ["GCE A/L", "GCE O/L"],
      "offerings": [
        { "subject": "ICT", "academicLevel": "GCE A/L" },
        { "subject": "ICT", "academicLevel": "GCE O/L" }
      ],
      "photo": null,
      "status": "verified",
      "rating": 0,
      "reviewCount": 0,
      "availability": { "Monday": ["16:00", "17:00"], "Saturday": ["09:00"] }
    }
  }
}
```

**Notes:**
- Only verified tutors with an active account are returned.
- `rating` is the average rating to 1 decimal place. If `reviewCount` is 0, `rating` is 0 and means "no reviews yet".
- `availability` is the tutor's weekly one-hour slots, in the same format as `GET /tutors/me/availability`. Days with no slots are left out, and `{}` means the tutor has not saved any slots. It does not subtract bookings; use `GET /bookings/booked-slots` for a real date.
- `photo` is still a placeholder.
- Email, mobile number, user id and documents are never included.

**Errors:**

| Status | When |
|---|---|
| 401 | Token missing, invalid or expired |
| 404 | Tutor does not exist, is not verified, or the account is suspended (same message for all three) |

A non-numeric id such as `/tutors/me` is not handled by this endpoint. `GET /tutors/me` remains the tutor-only "my profile" endpoint.

#### `GET /tutors/me/availability`

Tutor only. Returns the logged-in tutor's weekly one-hour slots. Days with no slots are left out.

**Response 200**
```json
{ "status": "success", "data": { "availability": { "Monday": ["16:00", "17:00"], "Saturday": ["09:00"] } } }
```

#### `PUT /tutors/me/availability`

Tutor only. Replaces the whole week. Saving does **not** change the tutor's verification status.

**Body**
```json
{ "availability": { "Monday": ["16:00", "17:00"], "Saturday": ["09:00"] } }
```

- Days: full names, `Monday` to `Sunday`.
- Times: one-hour slots on the hour, `"HH:00"` (for example `"08:00"`, `"16:00"`). Duplicates are ignored.
- Send `{ "availability": {} }` to clear the week.

**Responses:** 200 saved (returns the saved week) · 400 bad day, time or shape · 401 no or invalid token · 403 not a tutor · 404 tutor profile missing

### Bookings

All booking endpoints need `Authorization: Bearer <token>`. A booking object looks like this:

```json
{
  "id": 3,
  "tutorId": 1,
  "tutorName": "Tutor A",
  "studentId": 4,
  "studentName": "Student B",
  "subject": "ICT",
  "date": "2026-12-21",
  "time": "16:00",
  "rescheduleRequest": null,
  "note": "",
  "hourlyRate": 2500,
  "status": "pending",
  "isPaid": false,
  "canReview": false,
  "createdAt": "2026-12-18T17:53:09.000Z"
}
```

`tutorId` is the tutor profile id (the same `id` as `GET /tutors`). `status` is `pending`, `accepted`, `declined`, `cancelled` or `completed`. Only `pending` and `accepted` bookings hold a time slot. `isPaid` is `true` once the session has a successful payment. Show the Pay button to the student when `status` is `completed` and `isPaid` is `false`. `canReview` is `true` when the student can leave a review: the booking is completed, paid and not reviewed yet. `rescheduleRequest` is `null`, or `{ "date": "2026-12-28", "time": "17:00" }` while the student's new time is waiting for the tutor's answer. `date` and `time` keep the original time until the tutor accepts.

#### `GET /bookings/booked-slots?tutorId=1&date=2026-12-21`

Any logged-in user. Returns the times already taken (pending or accepted) for that tutor on that date.

**Response 200:** `{ "status": "success", "data": { "slots": ["16:00"] } }`

**Errors:** 400 missing or invalid `tutorId` / `date`

#### `POST /bookings`

Student only. Sends a booking request. It starts as `pending`.

**Body**
```json
{ "tutorId": 1, "subject": "ICT", "date": "2026-12-21", "time": "16:00", "note": "Optional message" }
```

Rules checked by the server:
- The tutor must be verified and active (otherwise 404).
- The tutor must teach the subject, and the date's weekday and time must be in the tutor's weekly availability (otherwise 400).
- The date and time must be in the future, in Sri Lanka time (otherwise 400).
- Only one pending or accepted booking can exist per tutor, date and time. This is enforced by the database, so two students sending the same slot at the same moment cannot both succeed (the second gets 409).

**Responses:** 201 `data.booking` · 400 invalid input or rule broken · 403 not a student · 404 tutor not found · 409 slot just taken

#### `GET /bookings/me`

Student or tutor. A student gets the bookings they made; a tutor gets the bookings made to them.

**Query (optional):** `view=upcoming`, `view=past`, `view=cancelled` or `view=rescheduled`. Without `view`, every booking is returned (sorted by date and time).

| view | What it returns | Order |
|---|---|---|
| `upcoming` | `pending` or `accepted` bookings whose start time is still in the future (Sri Lanka time) | soonest first |
| `cancelled` | `cancelled` bookings | newest first |
| `rescheduled` | `accepted` future bookings with a reschedule request waiting for the tutor's answer (they are in `upcoming` too). Once answered, they are only in `upcoming` | soonest first |
| `past` | everything else: `completed`, `declined`, and `pending`/`accepted` bookings whose start time has passed | newest first |

**Response 200:** `{ "status": "success", "data": { "bookings": [ ...booking objects ] } }`

**Errors:** 400 invalid `view`

#### `PATCH /bookings/:id`

Tutor only, and only for their own bookings. Accepts or declines a pending request. A declined booking frees the slot for other students.

**Body:** `{ "status": "accepted" }` or `{ "status": "declined" }`

**Responses:** 200 `data.booking` · 400 invalid status · 403 not a tutor · 404 booking not found (or belongs to another tutor) · 409 already accepted or declined

#### `PATCH /bookings/:id/cancel`

Student or tutor of this booking. Cancels a `pending` or `accepted` booking before the session starts (Sri Lanka time). The time slot becomes free again. No body needed.

**Responses:** 200 `data.booking` (status `cancelled`) · 400 invalid id · 403 not a student or tutor · 404 booking not found (or not yours) · 409 already declined/cancelled/completed, or the session has already started

#### `PATCH /bookings/:id/complete`

Tutor only, and only for their own bookings. Marks an `accepted` booking as `completed` once its start time has passed (Sri Lanka time). No body needed. The student can review the session once it is completed and paid.

**Responses:** 200 `data.booking` (status `completed`) · 400 invalid id · 403 not a tutor · 404 booking not found (or belongs to another tutor) · 409 not accepted, or the session has not started yet

#### `PATCH /bookings/:id/reschedule`

Student only, and only for their own bookings. Asks the tutor to move an `accepted` booking to a new date and time. The booking keeps its old time until the tutor accepts.

**Body:** `{ "date": "2026-12-28", "time": "17:00" }`

Rules checked by the server:
- The booking must be `accepted`, its session must not have started, and no other request may be waiting (otherwise 409).
- The new time must be different, in the future (Sri Lanka time) and in the tutor's weekly availability (otherwise 400).
- The new slot must not be booked (otherwise 409).
- Asking does not hold the new slot. Another student can still book it before the tutor answers.

**Responses:** 200 `data.booking` (with `rescheduleRequest`) · 400 invalid input or rule broken · 403 not a student · 404 booking not found (or not yours) · 409 see the rules above

#### `PATCH /bookings/:id/reschedule/answer`

Tutor only, and only for their own bookings. Answers a waiting reschedule request before the original start time.

**Body:** `{ "answer": "accepted" }` or `{ "answer": "rejected" }`

- `accepted`: the new time is checked again, then the booking moves to it and the old slot becomes free.
- `rejected`: the booking keeps its old time. The student can ask again.

**Responses:** 200 `data.booking` · 400 invalid answer · 403 not a tutor · 404 booking not found (or belongs to another tutor) · 409 no request waiting, the session has already started, or the new time has passed, was taken or is no longer in the availability (the request stays, so the tutor can reject it)

### Notifications

In-app notifications for students and tutors. All endpoints need `Authorization: Bearer <token>`, and each user only sees their own. A notification object looks like this:

```json
{
  "id": 7,
  "bookingId": 3,
  "message": "Tut One accepted your ICT session on 2027-01-04 at 16:00.",
  "isRead": false,
  "createdAt": "2026-12-22T03:00:12.000Z"
}
```

The server creates them automatically:

| Event | Who gets it |
|---|---|
| New booking request | tutor |
| Booking accepted or declined | student |
| Booking cancelled | the other person (student or tutor) |
| Reschedule requested | tutor |
| Reschedule accepted or rejected | student |
| Session completed | student ("You can leave a review after you pay for it.") |
| Payment successful | student and tutor |
| Dispute resolved | student and tutor (includes the admin's decision) |
| Reminder, 24 hours before an accepted session | student and tutor (one each per session time, so a rescheduled session gets a new one) |

Reminders are checked every 10 minutes while the server is running.

#### `GET /notifications`

The logged-in user's latest 50 notifications, newest first, plus the number of unread ones.

**Response 200:** `{ "status": "success", "data": { "notifications": [ ...notification objects ], "unreadCount": 2 } }`

#### `PATCH /notifications/:id/read`

Marks one notification as read. No body needed.

**Responses:** 200 `data.notification` · 400 invalid id · 404 not found (or belongs to someone else)

#### `PATCH /notifications/read-all`

Marks all of the user's notifications as read. No body needed.

**Response 200:** `{ "status": "success", "message": "All notifications marked as read.", "data": { "updated": 2 } }`

### Reviews

#### `POST /reviews`

Student only. Reviews one of the student's own bookings. The booking must be `completed` and paid (a `succeeded` payment), and each booking can be reviewed once. Reviews cannot be edited or deleted.

**Body**
```json
{ "bookingId": 5, "rating": 5, "comment": "Explained loops very clearly." }
```

- `rating`: whole number from 1 to 5.
- `comment`: optional, up to 1000 characters.

**Response 201**
```json
{
  "status": "success",
  "message": "Thank you for your review.",
  "data": {
    "review": { "id": 1, "bookingId": 5, "tutorId": 5, "rating": 5, "comment": "Explained loops very clearly." }
  }
}
```

**Errors:** 400 invalid `bookingId`, `rating` or `comment` · 401 no or invalid token · 403 not a student · 404 booking not found (or belongs to another student) · 409 not completed, not paid, or already reviewed

#### `GET /tutors/:id/reviews`

Any logged-in user. Returns a verified tutor's average rating and reviews, newest first. Only the student's first name is shown.

**Query (optional):** `page` (default 1), `limit` (default 10, max 50)

**Response 200**
```json
{
  "status": "success",
  "data": {
    "rating": 5,
    "reviewCount": 1,
    "reviews": [
      {
        "id": 1,
        "studentName": "Test",
        "subject": "ICT",
        "rating": 5,
        "comment": "Explained loops very clearly.",
        "createdAt": "2026-12-23T07:10:00.000Z"
      }
    ],
    "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
  }
}
```

**Errors:** 400 invalid tutor id · 401 no or invalid token · 404 tutor not found, not verified or suspended

#### `GET /tutors/me/rating-trend`

Tutor only. Returns the logged-in tutor's overall rating, review count and average rating per month. No body or query. It counts every review and works for unverified tutors too.

**Response 200**
```json
{
  "status": "success",
  "data": {
    "rating": 4.3,
    "reviewCount": 3,
    "months": [
      { "month": "2026-11", "average": 4, "count": 2 },
      { "month": "2026-12", "average": 5, "count": 1 }
    ]
  }
}
```

- Months are in Sri Lanka time, oldest first. Months with no reviews are left out.
- With no reviews yet, `rating` and `reviewCount` are `0` and `months` is `[]`.

**Errors:** 401 no or invalid token · 403 not a tutor · 404 tutor profile missing

### Payments

Payments use the **PayHere sandbox**, so no real money moves. A student pays after the session is `completed`. The price is the booking's `hourlyRate` for one hour, in LKR.

#### `POST /payments/checkout`

Student only, for their own completed and unpaid booking. Prepares a signed payment request.

**Body:** `{ "bookingId": 5 }`

**Response 200**
```json
{
  "status": "success",
  "data": {
    "paymentId": 12,
    "checkoutUrl": "https://sandbox.payhere.lk/pay/checkout",
    "fields": {
      "merchant_id": "1200000",
      "return_url": "http://localhost:5173/student",
      "cancel_url": "http://localhost:5173/student",
      "notify_url": "https://example.trycloudflare.com/api/payments/notify",
      "order_id": "EDU-12",
      "items": "ICT tutoring session",
      "currency": "LKR",
      "amount": "2000.00",
      "first_name": "Test",
      "last_name": "Student",
      "email": "test.student@example.com",
      "phone": "0771234567",
      "address": "Not provided",
      "city": "Not provided",
      "country": "Sri Lanka",
      "hash": "E5616E22ED05D3AFFF53BE24A6EB37CB"
    }
  }
}
```

**Frontend:** create an HTML form with `method="POST"` and `action` set to `checkoutUrl`, add one hidden input for each item in `fields`, and submit it. Do not change any value, or PayHere rejects the hash. PayHere sends the student back to `return_url` **without** saying if the payment worked, so load `GET /bookings/me` again and check `isPaid`.

If a payment fails or is cancelled, call this endpoint again to retry.

**Errors:** 400 invalid `bookingId`, or no mobile number on the profile · 401 no or invalid token · 403 not a student · 404 booking not found (or belongs to another student) · 409 not completed, or already paid · 503 PayHere is not set up on the server

#### `POST /payments/notify`

Called by PayHere only, not by the frontend. PayHere sends the payment result here as form data. The server checks the `md5sig` signature, the amount and the currency, then saves the payment as `succeeded` with the commission and the tutor's earning, plus the payment date. Repeated messages change nothing.

**Responses:** 200 received · 400 wrong signature or amount · 404 payment not found

#### `GET /payments/me`

Student only. The student's own payments, newest first, including `pending` and `failed` ones. The commission is not shown to students. No body needed.

**Response 200**
```json
{
  "status": "success",
  "data": {
    "payments": [
      {
        "id": 12,
        "bookingId": 5,
        "tutorName": "Test Tutor",
        "subject": "ICT",
        "date": "2026-12-15",
        "time": "14:00",
        "amount": 2000,
        "currency": "LKR",
        "status": "succeeded",
        "paidAt": "2026-12-25T10:15:30.000Z",
        "createdAt": "2026-12-25T10:14:02.000Z"
      }
    ]
  }
}
```

- `status`: `pending` (the student clicked Pay but PayHere has not confirmed it), `succeeded` or `failed`.
- `paidAt` is the time PayHere confirmed the payment. It is `null` if the payment is not paid, or if it was paid before migration 006. Show "Not recorded" for a `succeeded` payment with no `paidAt`. `createdAt` is only the time the student clicked Pay.

**Errors:** 401 no or invalid token · 403 not a student

#### `GET /payments/earnings`

Tutor only. The tutor's paid sessions, newest first, and the totals. Earnings are only recorded. EduConnect does not send money to tutors in this version.

**Response 200**
```json
{
  "status": "success",
  "data": {
    "summary": {
      "paidSessions": 1,
      "totalAmount": 2000,
      "totalCommission": 200,
      "totalEarning": 1800,
      "currency": "LKR"
    },
    "payments": [
      {
        "id": 12,
        "bookingId": 5,
        "studentName": "Test Student",
        "subject": "ICT",
        "date": "2026-12-15",
        "time": "14:00",
        "amount": 2000,
        "commission": 200,
        "tutorEarning": 1800,
        "paidAt": "2026-12-25T10:15:30.000Z"
      }
    ]
  }
}
```

With no paid sessions, the totals are `0` and `payments` is `[]`. `paidAt` can be `null` for payments made before migration 006.

**Errors:** 401 no or invalid token · 403 not a tutor

#### `GET /payments/:id/receipt`

Student only, for one of their own `succeeded` payments. `id` is the payment id from `GET /payments/me`, not the booking id.

**Response 200**
```json
{
  "status": "success",
  "data": {
    "receipt": {
      "receiptNumber": "EDU-12",
      "paidAt": "2026-12-25T10:15:30.000Z",
      "paymentReference": "320032707511",
      "studentName": "Test Student",
      "tutorName": "Test Tutor",
      "bookingId": 5,
      "subject": "ICT",
      "date": "2026-12-15",
      "time": "14:00",
      "hours": 1,
      "amount": 2000,
      "currency": "LKR"
    }
  }
}
```

`paymentReference` is the PayHere payment number. `paidAt` can be `null` for payments made before migration 006.

**Errors:** 400 invalid id · 401 no or invalid token · 403 not a student · 404 payment not found (or belongs to another student) · 409 the payment has not succeeded

#### `GET /tutors/me/rating-trend`

Tutor only. Returns the logged-in tutor's overall rating, review count and average rating per month. No body or query. It counts every review and works for unverified tutors too.

**Response 200**
```json
{
  "status": "success",
  "data": {
    "rating": 4.3,
    "reviewCount": 3,
    "months": [
      { "month": "2026-11", "average": 4, "count": 2 },
      { "month": "2026-12", "average": 5, "count": 1 }
    ]
  }
}
```

- Months are in Sri Lanka time, oldest first. Months with no reviews are left out.
- With no reviews yet, `rating` and `reviewCount` are `0` and `months` is `[]`.

**Errors:** 401 no or invalid token · 403 not a tutor · 404 tutor profile missing