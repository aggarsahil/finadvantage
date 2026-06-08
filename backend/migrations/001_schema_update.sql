-- Create users table (sync from Clerk)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMP DEFAULT NOW(),
  last_login TIMESTAMP
);


-- Recreate reconciliations table with new schema
DROP TABLE IF EXISTS reconciliations CASCADE;

CREATE TABLE reconciliations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ledger_file_name TEXT,
  statement_file_name TEXT,
  result JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX idx_reconciliations_user_id ON reconciliations(user_id);
CREATE INDEX idx_reconciliations_created_at ON reconciliations(created_at DESC);
CREATE INDEX idx_users_role ON users(role);

-- Enable Row Level Security (RLS) for security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE reconciliations ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can only see their own reconciliations
CREATE POLICY user_reconciliation_access ON reconciliations
  FOR SELECT USING (auth.uid()::text = user_id OR EXISTS (
    SELECT 1 FROM users WHERE users.id = auth.uid()::text AND users.role = 'admin'
  ));

-- RLS Policy: Admins can see all users
CREATE POLICY admin_user_access ON users
  FOR SELECT USING (auth.uid()::text = id OR EXISTS (
    SELECT 1 FROM users WHERE users.id = auth.uid()::text AND users.role = 'admin'
  ));
