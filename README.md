# Zorvyn Assignment - Finance Dashboard Backend

A RESTful API backend for a finance dashboard system with role-based access control, built with Node.js, Express, and MongoDB.

## Features

- **User Management**: Registration, login, profile management with JWT authentication
- **Role-Based Access Control**: Three roles (Viewer, Analyst, Admin) with different permission levels
- **Financial Records**: CRUD operations for income/expense tracking with filtering
- **Dashboard Analytics**: Summary statistics, category breakdown, monthly trends, recent activity
- **Input Validation**: Joi-based validation for all endpoints
- **Security**: Helmet, CORS, rate limiting, bcrypt password hashing

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (jsonwebtoken)
- **Password Hashing**: bcryptjs
- **Validation**: Joi
- **Security**: Helmet, CORS, express-rate-limit
- **Testing**: Jest, Supertest, mongodb-memory-server

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- MongoDB (v6 or higher)
- pnpm (v10 or higher)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd zorvyn-assignment

# Install dependencies
pnpm install

# Copy environment variables
cp .env.example .env

# Update .env with your configuration
# MONGODB_URI=mongodb://localhost:27017/zorvyn-assignment
# JWT_SECRET=your-secret-key
```

### Running the Server

```bash
# Development mode
pnpm run dev

# Production mode
pnpm start
```

Server runs on `http://localhost:3000`

### API Documentation

Interactive API documentation is automatically generated and available at `http://localhost:3000/api-docs` when the server is running.

The documentation is **automatically generated** from your route files using `swagger-autogen`. No manual documentation needed!

**Features:**
- All available endpoints discovered automatically
- Request/response examples
- Try-it-out functionality
- JWT authentication support (click "Authorize" button)

**Regenerate documentation** (if you add new routes):
```bash
pnpm run swagger
```

The documentation regenerates automatically after `pnpm install` via the postinstall script.

### Database Seeding

**Create admin user only:**
```bash
pnpm run seed
```

**Create sample data with all users and financial records:**
```bash
pnpm run seed:data
```

This creates three users with 35 sample financial records across 3 months.

**User Credentials:**

```
# Viewer - Dashboard access only (own data)
Email:    viewer@zorvyn.com
Password: password123
Records:  10 personal records
Income:   $12,500

# Analyst - Read-only access to own records + full dashboard
Email:    analyst@zorvyn.com
Password: password123
Records:  10 personal records
Income:   $23,000

# Admin - Full access to everything
Email:    admin@zorvyn.com
Password: password123
Records:  15 personal records
Income:   $32,500
```

**Total:** 35 records, $68,000 total income

**Test the API:**

1. Seed the data: `pnpm run seed:data`
2. Start server: `pnpm dev`
3. **Login as viewer** at `http://localhost:3000/api-docs` → `/auth/login`
   - Email: `viewer@zorvyn.com`, Password: `password123`
4. Use the token to access `/dashboard/summary` - you'll see $12,500 income (viewer's own data)
5. Access `/records` - 403 Forbidden (viewers cannot access raw records)
6. **Login as analyst** - you'll see 10 own records, dashboard shows $68,000 total income
7. **Login as admin** - you'll see all 35 records with $68,000 total income
8. **Test pagination:** `GET /api/records?page=1&limit=5`
9. **Test search:** `GET /api/records?search=salary`
10. **Create a record as admin:**
   ```json
   POST /api/records
   {
     "amount": 5000,
     "type": "income",
     "category": "bonus",
     "notes": "Team performance bonus"
   }
   ```

## Testing

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm run test:watch

# Run with coverage
pnpm test -- --coverage

# Run integration tests only
pnpm run test:integration
```

## Error Handling

The API uses standard HTTP status codes:

- `200 OK` - Success
- `201 Created` - Resource created
- `400 Bad Request` - Invalid input
- `401 Unauthorized` - Missing or invalid token
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error