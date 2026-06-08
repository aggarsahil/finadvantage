# Bank Reconciliation Project - Setup Guide

## Overview

This is a full-stack bank reconciliation application with:
- **Frontend**: React + Vite + TypeScript
- **Backend**: Node.js/Express
- **Auth**: Clerk (Authentication & Authorization)
- **Database**: Supabase (PostgreSQL)
- **Features**: File upload (CSV/Excel/PDF), reconciliation comparison, role-based access control

---

## Architecture

### Key Principles
- **Privacy-First**: Bank statement data is never persisted (stays in memory during session)
- **Audit Trail**: Reconciliation results are stored for compliance/history
- **Role-Based**: Admin users can view all reconciliations; regular users see only their own
- **Stateless Processing**: Files are parsed on upload and sent with comparison request

### Data Flow
```
1. User logs in via Clerk
2. Backend creates/syncs user in Supabase users table
3. User uploads files → Backend parses → Returns data to frontend
4. Frontend stores in component state (not database)
5. User clicks compare → Frontend sends both datasets to backend
6. Backend compares in-memory → Stores RESULT in reconciliations table
7. For history: User/Admin can view past reconciliation results
```

---

## Database Schema

### users table
```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,          -- Clerk user ID
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  role TEXT DEFAULT 'user',     -- 'user' or 'admin'
  created_at TIMESTAMP,
  last_login TIMESTAMP
)
```

### reconciliations table
```sql
CREATE TABLE reconciliations (
  id UUID PRIMARY KEY,
  user_id TEXT REFERENCES users(id),
  ledger_file_name TEXT,        -- Just the filename (no raw data)
  statement_file_name TEXT,
  result JSONB,                 -- Comparison result object
  created_at TIMESTAMP
)
```

**Note:** Old `bank_ledgers` and `bank_statements` tables are removed. Data is not persisted.

---

## Setup Instructions

### 1. Prerequisites
- Node.js 18+
- npm/yarn
- Clerk account (https://clerk.com)
- Supabase account (https://supabase.com)

### 2. Clone & Install Dependencies

```bash
# Install frontend dependencies
npm install --prefix frontend

# Install backend dependencies
npm install --prefix backend
```

### 3. Clerk Setup

1. Go to https://clerk.com and create a project
2. Copy your **Publishable Key** (for frontend)
3. Copy your **Secret Key** (for backend)
4. Add Redirect URIs:
   - Development: `http://localhost:5173` (frontend)
   - Production: Your production domain

### 4. Supabase Setup

1. Create a new Supabase project at https://supabase.com
2. Copy your project **URL** and **Service Role Key**
3. Open SQL Editor and run the migration:

```sql
-- Create users table
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMP DEFAULT NOW(),
  last_login TIMESTAMP
);

-- Create reconciliations table
CREATE TABLE reconciliations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ledger_file_name TEXT,
  statement_file_name TEXT,
  result JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_reconciliations_user_id ON reconciliations(user_id);
CREATE INDEX idx_reconciliations_created_at ON reconciliations(created_at DESC);
CREATE INDEX idx_users_role ON users(role);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE reconciliations ENABLE ROW LEVEL SECURITY;
```

### 5. Environment Variables

**Create `.env` in project root:**
```bash
# Clerk
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Supabase
SUPABASE_URL=https://...supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Backend
PORT=5000
NODE_ENV=development
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760
```

### 6. Run Development Servers

```bash
# Terminal 1: Frontend
cd frontend
npm run dev
# Runs on http://localhost:5173

# Terminal 2: Backend
cd backend
npm run dev
# Runs on http://localhost:5000
```

---

## User Roles & Features

### Regular User
- ✅ Upload bank ledger (CSV/Excel/PDF)
- ✅ Upload bank statement (CSV/Excel/PDF)
- ✅ Compare files and see results
- ✅ View own reconciliation history
- ❌ Cannot see other users' data
- ❌ Cannot access admin features

### Admin User
- ✅ View all users in the system
- ✅ View user profiles (name, email)
- ✅ View any user's reconciliation history
- ✅ See reconciliation statistics
- ❌ Cannot edit user data (future feature)
- ❌ Cannot delete reconciliations (audit trail)

**To make a user admin:**
1. Log in to Supabase
2. In `users` table, update the `role` column to 'admin'

---

## File Upload Support

### CSV Files
- Standard comma-separated values
- First row should contain headers
- Headers are automatically detected

### Excel Files
- `.xlsx` and `.xls` formats
- First sheet is processed
- Headers are automatically detected

### PDF Files
- Text extraction from bank statement PDFs
- Pattern matching for:
  - Transaction dates (DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD)
  - Amounts and descriptions
- **Limitation**: PDF parsing depends on document structure
- **Tip**: Scanned images need OCR first

---

## API Endpoints

### Upload (Protected)
- `POST /api/upload/bank-ledger` - Parse and return ledger data
- `POST /api/upload/bank-statement` - Parse and return statement data

### Reconciliation (Protected)
- `POST /api/reconcile/compare` - Compare datasets, store result
- `GET /api/reconcile/history/:userId` - Get user's past reconciliations
- `GET /api/reconcile/:reconciliationId` - Get specific reconciliation

### Admin Only
- `GET /api/admin/users` - List all users with counts
- `GET /api/admin/users/:userId/history` - Get any user's history
- `POST /api/admin/users/:userId/role` - Change user role

### Public
- `GET /health` - Health check

---

## Reconciliation Algorithm

The system matches records using these fields:
1. Transaction date
2. Description/Memo
3. Withdrawal/Debit amount
4. Deposit/Credit amount
5. Running balance

**Matching Logic:**
- Records are normalized to handle different column name variations
- Field names are case-insensitive and synonym-aware
- One-to-one matching (no splitting/combining transactions)
- First perfect match wins (greedy algorithm)
- Unmatched records from both sources are listed

---

## Troubleshooting

### Authentication Issues
**Problem:** "No authorization token"
- Solution: Ensure Clerk keys are correct in `.env`
- Check browser: Should see Clerk login modal
- Clear browser cache and try again

### File Upload Errors
**Problem:** "Invalid file type"
- Solution: Only CSV, XLSX, XLS, PDF files are supported
- Check file extension matches the format

**Problem:** "File too large"
- Solution: Default limit is 10MB
- Increase `MAX_FILE_SIZE` in `.env` if needed

### Database Connection Errors
**Problem:** "Could not fetch data" / Connection timeout
- Solution: Verify SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
- Check network access to Supabase (may need firewall rules)
- Ensure PostgreSQL role has permissions

### Role-Based Access Not Working
**Problem:** Admin dashboard not showing
- Solution: User must be in `users` table with role = 'admin'
- Check Supabase: SELECT * FROM users WHERE email = 'your@email.com'
- Log out and log back in to refresh role

---

## Performance Tips

1. **Large Files**: Split statements into smaller chunks
2. **PDF Quality**: Use high-resolution PDFs for better text extraction
3. **Matching Speed**: Reduces with more complex data patterns
4. **Database**: Add indexes on frequently queried columns (already done)

---

## Security Considerations

✅ **Enabled:**
- Clerk handles authentication securely
- JWT tokens verified on all protected endpoints
- Supabase Service Role Key never exposed to frontend
- Temporary file cleanup after processing
- Row-level security policies (RLS) on Supabase tables

⚠️ **To Implement (Future):**
- HTTPS enforcement in production
- Rate limiting on file uploads
- Audit logging for admin actions
- Data encryption at rest

---

## Common Workflows

### As a Regular User
1. Login with Clerk
2. Upload bank ledger file
3. Upload bank statement file
4. Click "Compare Files"
5. View results (matched & unmatched)
6. Check "Your Past Comparisons" below upload form

### As an Admin
1. Login with admin account
2. See Admin Dashboard (all users listed)
3. Click on a user to view their reconciliations
4. Analyze patterns across users

### Setting Up a New Team
1. Create Supabase project
2. Invite team members to Clerk project
3. Users auto-register on first login
4. Promote specific users to admin via Supabase
5. Share the deployment URL with team
