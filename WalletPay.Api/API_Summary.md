# WalletPay API Documentation

## General Configuration

- **CORS:** The API is configured to accept requests from `http://localhost:5173`. The React frontend must be running on this origin for API calls to succeed.

---

---

## Projects API

### GET /api/projects

- **Method:** `GET`
- **Description:** Retrieves a list of all projects.
- **Response:** `200 OK` with an array of project objects.

### GET /api/projects/{id}

- **Method:** `GET`
- **Description:** Retrieves a single project by its unique ID.
- **Response:** `200 OK` with the project object, or `404 Not Found`.

### POST /api/projects

- **Method:** `POST`
- **Description:** Creates a new project.
- **Request Body:** A project object (e.g., `{ "name": "New Project", "totalBudget": 50000, "status": "Active" }`).
- **Response:** `201 Created` with the newly created project.

### PUT /api/projects/{id}

- **Method:** `PUT`
- **Description:** Updates an existing project.
- **Request Body:** A project object with the updated fields.
- **Response:** `204 No Content` on success, or `404 Not Found`.

### DELETE /api/projects/{id}

- **Method:** `DELETE`
- **Description:** Deletes a project by its unique ID.
- **Response:** `204 No Content` on success, or `404 Not Found`.

---

## Accounts API

### GET /api/projects/{projectId}/accounts

- **Method:** `GET`
- **Description:** Retrieves all accounts for a specific project.
- **Response:** `200 OK` with an array of account objects.

### GET /api/projects/{projectId}/accounts/{accountId}

- **Method:** `GET`
- **Description:** Retrieves a single account within a specific project.
- **Response:** `200 OK` with the account object, or `404 Not Found`.

### POST /api/projects/{projectId}/accounts

- **Method:** `POST`
- **Description:** Creates a new account within a specific project.
- **Request Body:** An account object (e.g., `{ "name": "Travel Expenses", "balance": 5000 }`). The `projectId` is taken from the URL.
- **Response:** `201 Created` with the new account object.

### PUT /api/projects/{projectId}/accounts/{accountId}

- **Method:** `PUT`
- **Description:** Updates an existing account.
- **Request Body:** An account object with updated fields.
- **Response:** `204 No Content` on success, or `404 Not Found`.

### DELETE /api/projects/{projectId}/accounts/{accountId}

- **Method:** `DELETE`
- **Description:** Deletes an account from a project.
- **Response:** `204 No Content` on success, or `404 Not Found`.

---

### GET /api/accounts

- Method: `GET`
- Route: `/api/accounts`
- Description: Retrieves a master list of all accounts from all projects. (Admin Only)
- Response: `200 OK` with an array of account objects. Each object includes standard account fields plus `projectName`.
- Example Response:

```json
[
  {
    "id": 201,
    "name": "Master",
    "balance": 17000.0,
    "projectId": 1,
    "projectName": "Trip"
  },
  {
    "id": 202,
    "name": "Food & Beverages",
    "balance": 10000.0,
    "projectId": 1,
    "projectName": "Trip"
  }
]
```

---

## Users API

### GET /api/users

- **Method:** `GET`
- **Description:** Retrieves a list of all users.
- **Response:** `200 OK` with an array of user objects (fields: `id`, `name`, `email`, `role`).

### GET /api/users/{id}

- **Method:** `GET`
- **Description:** Retrieves a single user by ID.
- **Response:** `200 OK` with the user object, or `404 Not Found`.

### POST /api/users

- **Method:** `POST`
- **Description:** Creates a new user. Password is hashed server-side using SHA-256.
- **Request Body:** `{ "name": "New User", "email": "user@example.com", "password": "Password123!", "role": "AccountManager" }`
- **Response:** `201 Created` with the newly created user object (excluding password hash).

### PUT /api/users/{id}

- **Method:** `PUT`
- **Description:** Updates a user's `name`, `email`, or `role`.
- **Request Body:** `{ "name": "Updated Name", "email": "updated@example.com", "role": "ProjectAdmin" }`
- **Response:** `204 No Content` on success, or `404 Not Found`.

### DELETE /api/users/{id}

- **Method:** `DELETE`
- **Description:** Deletes a user by ID.
- **Response:** `204 No Content` on success, or `404 Not Found`.

Front-end usage tip: use a form to collect name, email, password, and role, then POST JSON to `/api/users`. On success, refresh the users list from `GET /api/users`.

---

## Super Admin :

- Added Super Admin User: Added a new User object with the exact specifications:

        id : 100
        Name: "Super Admin"
        Email: "superadmin@example.com"
        Role: "SuperAdmin"
        Password : Password123!
        PasswordHash:  Used the same defaultPasswordHash logic as other seeded users

---

## Role Management API

### POST /api/roles/project-admins

- **Method:** `POST`
- **Description:** Assigns a user as an admin for a project.
- **Request Body:** `{ "userId": 102, "projectId": 1 }`
- **Response:** `200 OK` on success, or `404 Not Found` if the user or project doesn't exist.

### DELETE /api/roles/project-admins

- **Method:** `DELETE`
- **Description:** Removes a user as an admin from a project.
- **Request Body:** `{ "userId": 102, "projectId": 1 }`
- **Response:** `204 No Content` on success, or `404 Not Found` if the assignment doesn't exist.

### POST /api/roles/account-managers

- **Method:** `POST`
- **Description:** Assigns a user as a manager for an account.
- **Request Body:** `{ "userId": 103, "accountId": 203 }`
- **Response:** `200 OK` on success, or `404 Not Found` if the user or account doesn't exist.

### DELETE /api/roles/account-managers

- **Method:** `DELETE`
- **Description:** Removes a user as a manager from an account.
- **Request Body:** `{ "userId": 103, "accountId": 203 }`
- **Response:** `204 No Content` on success, or `404 Not Found` if the assignment doesn't exist.

Front-end usage tip: provide UI controls (assign/remove) next to projects and accounts. Trigger the respective POST/DELETE requests with the selected user and project/account IDs, then refresh the view.

---

## Payment Requests API

### GET /api/payment-requests/pending

- **Method:** `GET`
- **Description:** Retrieves a list of all payment requests with a "Pending" status. Intended for Admins to review.
- **Response:** `200 OK` with an array of pending payment request objects, including account and requester details.

### POST /api/payment-requests

- **Method:** `POST`
- **Description:** Submits a new payment request for an account. The status is automatically set to "Pending".
- **Request Body:** A payment request object (e.g., `{ "accountId": 202, "requesterId": 102, "amount": 1500, "remarks": "Team Lunch" }`).
- **Response:** `201 Created` with the newly created payment request object.

### POST /api/payment-requests/{id}/process

- **Method:** `POST`
- **Description:** Approves or rejects a pending payment request. This is the core of the approval workflow. When approved, it automatically deducts funds and creates a transaction record.
- **Request Body:** `{ "action": "approve" }` or `{ "action": "reject" }`
- **Response:** `200 OK` on success, `400 Bad Request` for validation errors (like insufficient funds), or `404 Not Found`.

Front-end usage tip: Account Managers can use a form to submit payment requests by selecting an account they manage, entering amount and remarks. Admins can view pending requests from `GET /api/payment-requests/pending` to review and approve/reject them using the process endpoint.

---

## Transaction History API

### GET /api/projects/{projectId}/transactions

- Method: `GET`
- Route: `/api/projects/{projectId}/transactions`
- Description: Retrieves a list of all transactions for a specific project, sorted with the most recent first. (Admin Only; ProjectAdmin must be assigned to the project)
- Response: `200 OK` with an array of transaction DTOs, or `404 Not Found`.
- Example Response:

```json
[
  {
    "id": 1001,
    "type": "Deposit",
    "amount": 1000.0,
    "remarks": "Initial funding",
    "date": "2025-01-01T00:00:00Z",
    "fromAccountName": null,
    "toAccountName": "Master"
  },
  {
    "id": 1002,
    "type": "Internal Transfer",
    "amount": 500.0,
    "remarks": "Move to travel",
    "date": "2025-01-02T10:15:00Z",
    "fromAccountName": "Master",
    "toAccountName": "Travel"
  }
]
```

---

## Direct Transactions API

### POST /api/transactions/deposit

- **Method:** `POST`
- **Description:** Deposits funds directly into an account. (Admin Only)
- **Request Body:** `{ "accountId": 201, "amount": 10000, "remarks": "Additional funding" }`
- **Response:** `200 OK` with the created transaction object.

### POST /api/transactions/withdraw

- **Method:** `POST`
- **Description:** Withdraws funds directly from an account. (Admin Only)
- **Request Body:** `{ "accountId": 202, "amount": 500, "remarks": "Office supplies" }`
- **Response:** `200 OK` with the created transaction object, or `400 Bad Request` for insufficient funds.

### POST /api/transactions/pay

- **Method:** `POST`
- **Description:** Transfers funds between two accounts (Pay). (Admin Only)
- **Request Body:** `{ "fromAccountId": 201, "toAccountId": 203, "amount": 2000, "remarks": "Budget reallocation for travel" }`
- **Response:** `200 OK` with the created transaction object, or `400 Bad Request` for insufficient funds.

---

## Authentication API

### POST /api/auth/login

- **Method:** `POST`
- **Description:** Authenticates a user and returns a JWT if successful.
- **Request Body:** `{ "email": "superadmin@example.com", "password": "Password123!" }`
- **Response:** `200 OK` with a JWT object `{ "token": "..." }`, or `401 Unauthorized` on failure.
