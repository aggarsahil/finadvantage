# Bank Reconciliation Tool

Full-stack application for comparing bank ledgers with bank statements, featuring role-based access control and Clerk authentication.

## Features

✅ **Clerk Authentication** - Secure user authentication with JWT tokens
✅ **Role-Based Access Control** - Admin and User roles with different permissions
✅ **File Upload** - Support for CSV, Excel, and PDF files
✅ **Smart Reconciliation** - Automatic matching of transactions
✅ **Admin Dashboard** - View all users and their reconciliation history
✅ **User History** - Track past reconciliation results
✅ **Privacy-First** - Bank data stays in memory, never persisted
✅ **Audit Trail** - All reconciliations recorded for compliance

## Quick Start

### 1. Prerequisites
- Node.js 18+
- Clerk account
- Supabase account

### 2. Installation

```bash
# Install frontend
npm install --prefix frontend

# Install backend
npm install --prefix backend
```

### 3. Configuration

Create `.env` file in project root:
```env
# Clerk
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Supabase
SUPABASE_URL=https://...supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

### 4. Database Setup

Run SQL migration in Supabase (see SETUP.md for details)

### 5. Start Development

```bash
# Terminal 1: Frontend
npm run dev --prefix frontend

# Terminal 2: Backend
npm run dev --prefix backend
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000

---

## Project Structure

```
finadvantage/
├── frontend/                    # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── AdminDashboard.jsx      # Admin user interface
│   │   │   ├── FileUpload.jsx          # File upload form
│   │   │   ├── ReconciliationResult.jsx # Results display
│   │   │   └── ReconciliationHistory.jsx # User history
│   │   ├── hooks/
│   │   │   └── useAuth.js              # Auth & role checking
│   │   ├── lib/
│   │   │   └── supabaseClient.js       # Supabase config
│   │   ├── App.tsx                     # Main app with routing
│   │   └── main.tsx
│   └── package.json
│
├── backend/                     # Node.js/Express backend
│   ├── src/
│   │   ├── middleware/
│   │   │   └── auth.js                 # Clerk JWT verification
│   │   ├── routes/
│   │   │   ├── upload.js               # File upload endpoints
│   │   │   ├── reconcile.js            # Comparison endpoints
│   │   │   └── admin.js                # Admin endpoints
│   │   ├── utils/
│   │   │   ├── fileParser.js           # CSV/Excel/PDF parsing
│   │   │   └── reconciler.js           # Comparison logic
│   │   └── index.js                    # Express server
│   ├── migrations/
│   │   └── 001_schema_update.sql       # Database schema
│   └── package.json
│
├── .env.example                 # Environment variables template
├── README.md                    # This file
├── SETUP.md                     # Detailed setup guide
└── .gitignore
```

---

## Technologies

- **Frontend**: React 19, Vite, TypeScript, Clerk
- **Backend**: Node.js, Express, Supabase
- **Database**: PostgreSQL (via Supabase)
- **Authentication**: Clerk
- **File Parsing**: csv-parse, xlsx, pdf-parse

---

## User Roles

### Regular User
- Upload files (CSV/Excel/PDF)
- Compare bank reconciliations
- View own history
- Cannot see other users' data

### Admin User
- View all users in system
- See any user's reconciliation history
- Access admin dashboard
- Manage user roles (future)

---

## How It Works

### 1. Authentication
- User logs in via Clerk
- Backend verifies JWT token
- User synced to Supabase `users` table
- Role determined from database

### 2. File Upload
- Frontend uploads file
- Backend parses CSV/Excel/PDF
- Data returned to frontend (not stored)
- Frontend keeps in component state

### 3. Reconciliation
- Frontend sends both datasets to backend
- Backend compares in-memory
- Results stored in `reconciliations` table
- User sees matched/unmatched records

### 4. History
- Users view their own past reconciliations
- Admins view all users' reconciliations
- Results searchable by date and filename

---

## Data Flow

```
User Login → Clerk Auth → JWT Token
    ↓
Backend: Verify Token → Sync User → Check Role
    ↓
User Upload → Parse Files → Keep in Frontend State
    ↓
User Compare → Send Datasets + Auth → Backend Compare
    ↓
Store Result → Return to Frontend → Display Results
    ↓
View History → Query DB → Show Past Reconciliations
```

---

## API Reference

### Protected Routes
All routes require Clerk JWT token in Authorization header

**Upload:**
- `POST /api/upload/bank-ledger` - Upload and parse ledger file
- `POST /api/upload/bank-statement` - Upload and parse statement file

**Reconciliation:**
- `POST /api/reconcile/compare` - Compare datasets
- `GET /api/reconcile/history/:userId` - User's past reconciliations

**Admin Only:**
- `GET /api/admin/users` - List all users
- `GET /api/admin/users/:userId/history` - Any user's history
- `POST /api/admin/users/:userId/role` - Change user role

---

## Supported File Formats

| Format | Extensions | Parsing |
|--------|-----------|---------|
| CSV | `.csv` | csv-parse with headers |
| Excel | `.xlsx`, `.xls` | xlsx first sheet |
| PDF | `.pdf` | pdf-parse with pattern matching |

---

## Security

✅ JWT authentication on all API endpoints
✅ Supabase service role key never exposed to frontend
✅ Temporary files cleaned up after upload
✅ Role-based access control
✅ User data isolation

---

## Troubleshooting

**"No authorization token"**
- Check Clerk keys in `.env`
- Ensure you're logged in

**File upload fails**
- Only CSV, XLSX, XLS, PDF supported
- File size limit: 10MB (configurable)

**Admin dashboard not showing**
- User must have role='admin' in database
- Log out and back in to refresh

See SETUP.md for more detailed troubleshooting.

---

## Development

### Running Tests
```bash
# Frontend tests
npm test --prefix frontend

# Backend tests
npm test --prefix backend
```

### Building
```bash
# Frontend build
npm run build --prefix frontend

# Backend: No build step (Node.js)
```

---

## Deployment

See SETUP.md for production deployment instructions.

---

## License

ISC

---

## Support

For issues or questions, check SETUP.md or refer to:
- Clerk Docs: https://clerk.com/docs
- Supabase Docs: https://supabase.com/docs
- Vite Docs: https://vitejs.dev
- Express Docs: https://expressjs.com
