# Product Management System

A full-stack product management system built with **Angular 19**, **Node.js/Express/TypeScript**, and **PostgreSQL**.

## Features

- **User CRUD** — Register, login, manage users with JWT authentication
- **Category CRUD** — Create, read, update, delete product categories
- **Product CRUD** — Full product management with image upload and category assignment
- **Bulk Upload** — Stream-based CSV upload handling large datasets without timeouts
- **Report Generation** — Streamed CSV/XLSX export without timeout errors
- **Server-side Pagination** — Paginated product listing with sorting and search
- **Security** — bcrypt hashing, JWT auth, input validation, rate limiting, CSP headers
- **Automated Testing** — 100% backend test coverage with comprehensive frontend component testing
- **Shared Components** — Reusable `ConfirmDialog` component replacing native browser alerts

## Prerequisites

- **Node.js** >= 18.x
- **PostgreSQL** >= 17.x
- **npm** >= 8.x

## Quick Start

### Option A: Docker (Recommended)

The easiest way to run the entire stack (Database, Backend, Frontend) is using Docker.

```bash
# Build and start all services in the background
docker-compose up -d --build
```

- **Frontend**: http://localhost:4200
- **Backend API**: http://localhost:3000
- **Database**: localhost:5432

### Option B: Manual Setup

#### 1. Database Setup

```bash
# Create the PostgreSQL database
createdb product_management
```

### 2. Backend Setup

```bash
cd backend

# Copy environment file and configure
cp .env.example .env
# Edit .env with your PostgreSQL credentials

# Install dependencies
npm install

# Start development server
npm run dev
```

The backend runs at `http://127.0.0.1:3000`

### 3. Database Seeding (Categories)

To use the system effectively, you will need some product categories (especially for the bulk upload feature).
There is a built-in seeding script to create the initial categories (`Books`, `Home & Garden`, `Health & Beauty`, `Clothing`, `Electronics`, etc.).

```bash
cd backend
npm run build
npx ts-node src/scripts/seed-categories.ts
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm start
```

The frontend runs at `http://localhost:4200`

### 4. API Testing with Postman

Import the collection from `postman/Product-Management-System.postman_collection.json` into Postman.

1. Run the **Register** or **Login** request first — the token is auto-saved
2. All other requests will use the saved token automatically

## Project Structure

```
product-management-system/
├── backend/
│   ├── src/
│   │   ├── config/          # Database & secret configuration
│   │   ├── controllers/     # Request handlers
│   │   ├── dtos/            # Validation DTOs
│   │   ├── entities/        # TypeORM entities
│   │   ├── middleware/       # Auth, upload, validation middleware
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # Business logic
│   │   └── index.ts         # App entry point
│   ├── uploads/             # Product images (gitignored)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/        # Services, guards, interceptors, models
│   │   │   ├── components/  # Feature components (auth, dashboard, etc.)
│   │   │   └── shared/      # Shared components (ConfirmDialog, etc.)
│   │   ├── environments/    # Environment configs
│   │   └── styles.css       # Global design system
│   └── package.json
├── postman/                  # Postman collection for API testing
└── README.md
```

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List all users |
| GET | `/api/users/:id` | Get user by ID |
| PUT | `/api/users/:id` | Update user |
| DELETE | `/api/users/:id` | Delete user |

### Categories
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/categories` | Create category |
| GET | `/api/categories` | List categories |
| GET | `/api/categories/:id` | Get category |
| PUT | `/api/categories/:id` | Update category |
| DELETE | `/api/categories/:id` | Delete category |

### Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/products` | Create product (form-data with image) |
| GET | `/api/products` | List products (paginated) |
| GET | `/api/products/:id` | Get product |
| PUT | `/api/products/:id` | Update product |
| DELETE | `/api/products/:id` | Delete product |
| POST | `/api/products/bulk-upload` | Bulk CSV upload |
| GET | `/api/products/report/csv` | Download CSV report |
| GET | `/api/products/report/xlsx` | Download XLSX report |

### Query Parameters for `GET /api/products`
| Param | Description |
|-------|-------------|
| `page` | Page number (default: 1) |
| `limit` | Items per page (default: 10, max: 100) |
| `sortBy` | Sort field: `price`, `name`, `createdAt` |
| `sortOrder` | `asc` or `desc` |
| `search` | Search by product name |
| `category` | Filter by category name |

## CSV Bulk Upload Format

```csv
name,price,category_id
"Wireless Mouse",29.99,<category-uuid-or-name>
"USB Cable",9.99,Electronics
```

## Security

- Passwords hashed with **bcrypt** (12 rounds)
- JWT tokens with **HS256** algorithm (none algorithm rejected)
- Input validation via **class-validator** DTOs
- File uploads validated with **magic bytes** inspection
- **Rate limiting** on all endpoints (20/15min for auth)
- **CORS** strict origin (no wildcard)
- **Security headers**: CSP, X-Frame-Options, X-Content-Type-Options
- Server binds to **127.0.0.1** (localhost only)
