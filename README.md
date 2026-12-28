# trip.ilam

A tourism marketplace web app for the Ilam district of Nepal — travelers can browse trekking/touring packages posted by local guides, book them, and pay online. Guides can create and manage packages and apply for guide status; admins approve/reject guide applications.

## Tech Stack

| Layer    | Technology                                                        |
| -------- | ----------------------------------------------------------------- |
| Frontend | React 19, Vite, TypeScript, Tailwind CSS 4, React Router 7        |
| Backend  | Node.js, Express 5, TypeScript                                    |
| Database | MongoDB (Mongoose 9)                                              |
| Storage  | Supabase (signed upload URLs for images & documents)              |
| Payments | eSewa, Khalti, Stripe                                             |
| Auth     | JWT (Bearer token)                                                |

## Project Structure

```
.
├── client/                     # React + Vite frontend
│   └── src/
│       ├── api.ts              # Axios instance + error helpers
│       ├── components/         # UI components & popups
│       ├── context/            # AuthContext
│       ├── pages/              # Route pages
│       ├── utils/              # text helpers, map/location helpers
│       └── types.ts
└── server/                     # Express API
    └── src/
        ├── app.ts              # Express app + route mounting
        ├── index.ts            # Server entry (DB connect + listen)
        ├── config/             # DB + Supabase config
        ├── controllers/        # Route handlers
        ├── middleware/         # Auth (protect, requireRole), rate limiting
        ├── models/             # Mongoose schemas (User, Package, Booking)
        ├── routes/             # Express routers
        └── services/
            ├── storage.service.ts        # Supabase file upload/delete
            └── payment/                  # eSewa, Khalti, Stripe
```

## Getting Started

### Prerequisites

- Node.js (18+)
- MongoDB instance
- Supabase project (storage bucket)
- Payment credentials (eSewa, Khalti, Stripe) — optional for local dev

### Setup

1. Clone the repo and install dependencies:

```bash
cd client && npm install
cd ../server && npm install
```

2. Configure environment variables.

**Server** (`server/.env`):

```env
PORT=3000
BACKEND_URL=http://localhost:3000
FRONTEND_URL=http://localhost:5173

# MongoDB connection string
DB=mongodb://localhost:27017/trip-ilam

# JWT secret for signing tokens
JWT_SECRET=your-secret

# Supabase — storage bucket stores package images, avatars, guide docs
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_BUCKET=

# eSewa (ePay v2) — defaults point at eSewa's public RC (sandbox)
ESEWA_PRODUCT_CODE=
ESEWA_SECRET_KEY=
ESEWA_FORM_URL=
ESEWA_STATUS_URL=

# Khalti (ePayment / KPG-2)
KHALTI_SECRET_KEY=
KHALTI_BASE_URL=

# Stripe (card payments)
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
```

**Client** (`client/.env`) — sets the API base URL:

```env
VITE_API_URL=http://localhost:3000/api
```

The Vite dev server proxies `/api` to `http://localhost:3000`, so the client also works without `VITE_API_URL` set.

3. Run the servers:

```bash
# server
cd server && npm run dev

# client (separate terminal)
cd client && npm run dev
```

- Server: http://localhost:3000
- Client: http://localhost:5173

## Roles

| Role  | Description                                                              |
| ----- | ------------------------------------------------------------------------ |
| user  | Can browse, book, and apply to become a guide                            |
| guide | Approved guides can create/manage their own packages                     |
| admin | Approves/rejects guide applications (set an admin role directly in DB)   |

## Features

- **Auth** — register, login, JWT refresh, profile update, avatar upload
- **Packages** — browse with tag/search/guide filters; guides create, edit, delete their own packages with up to 6 images (Supabase signed-URL upload flow)
- **Guide applications** — users submit citizenship/license documents + experience; admins approve or reject
- **Booking** — protected booking flow showing a user's bookings
- **Payments** — eSewa redirect, Khalti verification, Stripe webhook

## API Overview

Auth routes are rate-limited. Protected endpoints use `Authorization: Bearer <token>`.

### Auth — `/api/auth`

| Method | Path           | Access  | Description                                   |
| ------ | -------------- | ------- | --------------------------------------------- |
| POST   | `/register`    | Public  | Register a user                               |
| POST   | `/login`       | Public  | Login, returns JWT                            |
| GET    | `/refresh-token` | User  | Refresh the JWT                               |
| POST   | `/avatar-url`  | User    | Get signed upload URL for an avatar           |
| PATCH  | `/me`          | User    | Update profile (e.g. set avatar path)         |

### Guides — `/api/guides`

| Method | Path                | Access      | Description                              |
| ------ | ------------------- | ----------- | ---------------------------------------- |
| GET    | `/`                 | Public      | List approved guides                     |
| POST   | `/apply`            | user        | Submit a guide application               |
| GET    | `/pending`          | admin       | List pending applications                |
| POST   | `/upload-url`       | user        | Signed upload URL for a document         |
| PATCH  | `/approve/:id`      | admin       | Approve a guide application              |
| PATCH  | `/reject/:id`       | admin       | Reject a guide application               |
| GET    | `/document-url/:id` | admin       | Get a download URL for a document        |

### Packages — `/api/packages`

| Method | Path                       | Access  | Description                                            |
| ------ | -------------------------- | ------- | ------------------------------------------------------ |
| GET    | `/`                        | Public  | List packages (`?tag=`, `?search=`, `?guide=`)         |
| GET    | `/:id`                     | Public  | Get one package (by slug or id)                        |
| POST   | `/`                        | User    | Create a package (owner = logged-in guide)             |
| PATCH  | `/:id`                     | Owner   | Update a package                                       |
| DELETE | `/:id`                     | Owner   | Delete a package + its storage images                  |
| POST   | `/upload-url/:packageId`   | Owner   | Signed upload URL for a package image                  |
| POST   | `/images/:packageId`       | Owner   | Register an uploaded image path on the package         |

### Booking — `/api/booking`

| Method | Path     | Access | Description                |
| ------ | -------- | ------ | -------------------------- |
| POST   | `/`      | User   | Create a booking           |
| GET    | `/mine`  | User   | List the current user's bookings (with package + guide info) |

### Payments — `/api/payments`

| Method | Path             | Access  | Description                                  |
| ------ | ---------------- | ------- | -------------------------------------------- |
| POST   | `/initiate`      | User    | Initiate payment for a booking               |
| GET    | `/esewa/success` | Public  | eSewa redirect callback (success)            |
| GET    | `/esewa/failure` | Public  | eSewa redirect callback (failure)            |
| POST   | `/khalti/verify` | User    | Verify a Khalti payment                      |
| POST   | `/stripe/webhook`| Public  | Stripe webhook (raw body)                    |

### Other

| Method | Path          | Description                     |
| ------ | ------------- | ------------------------------- |
| GET    | `/`           | Health check – "API running"    |
| GET    | `/api/health` | Health check                    |

## Package Image Upload Flow

1. `POST /api/packages` → create the package, returns `_id`
2. `POST /api/packages/upload-url/:packageId` with `{ fileType }` → returns a Supabase signed `uploadUrl`, `token`, and storage `path`
3. `PUT <uploadUrl>` the raw file directly to Supabase
4. `POST /api/packages/images/:packageId` with `{ path }` → register the path on the package

The API always returns image storage paths converted to public URLs. Allowed MIME types: `image/jpeg`, `image/png`, `image/webp` (max 5 MB, 6 per package client-side).

## Scripts

| Location | Command         | Description                    |
| -------- | --------------- | ------------------------------ |
| server   | `npm run dev`   | Start server with tsx watch    |
| client   | `npm run dev`   | Start Vite dev server          |
| client   | `npm run build` | Type-check + production build  |
| client   | `npm run lint`  | Run ESLint                     |

## License

[MIT](LICENSE)