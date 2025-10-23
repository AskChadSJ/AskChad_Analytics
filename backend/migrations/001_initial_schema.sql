-- ================================================
-- MIGRATION 001: Initial Schema
-- ================================================
-- Description: Create initial database schema for AskChad Analytics
-- Created: 2025-10-22
-- ================================================

-- ============================================
-- ENUMS
-- ============================================

-- Drop existing types if they exist (for clean re-deployment)
DROP TYPE IF EXISTS user_role CASCADE;
DROP TYPE IF EXISTS company_status CASCADE;
DROP TYPE IF EXISTS event_type CASCADE;

CREATE TYPE user_role AS ENUM ('platform_admin', 'company_admin', 'user');
CREATE TYPE company_status AS ENUM ('active', 'suspended', 'inactive', 'cancelled');
CREATE TYPE event_type AS ENUM ('lead_created', 'responded', 'won', 'lost', 'showed', 'no_show', 'canceled');

-- ============================================
-- TABLE 1: users
-- ============================================

DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role user_role NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Indexes for users
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- TABLE 2: companies
-- ============================================

DROP TABLE IF EXISTS companies CASCADE;

CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  address TEXT,
  city TEXT,
  state TEXT,
  zip TEXT,
  phone_number TEXT,
  status company_status DEFAULT 'active' NOT NULL,
  ghl_location_id TEXT NOT NULL UNIQUE,
  location_url TEXT,
  default_date_range TEXT DEFAULT 'last_7_days' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Indexes for companies
CREATE INDEX idx_companies_status ON companies(status);

-- Auto-update updated_at trigger
CREATE TRIGGER update_companies_updated_at
  BEFORE UPDATE ON companies
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- TABLE 3: users_companies (Junction Table)
-- ============================================

DROP TABLE IF EXISTS users_companies CASCADE;

CREATE TABLE users_companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(user_id, company_id)
);

-- Indexes for users_companies
CREATE INDEX idx_users_companies_user_id ON users_companies(user_id);
CREATE INDEX idx_users_companies_company_id ON users_companies(company_id);

-- ============================================
-- TABLE 4: data_analytics (Main Data Table)
-- ============================================

DROP TABLE IF EXISTS data_analytics CASCADE;

CREATE TABLE data_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ghl_contact_id TEXT NOT NULL,
  location_id TEXT NOT NULL,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  event_type event_type NOT NULL,
  event_timestamp TIMESTAMPTZ NOT NULL,
  assignee TEXT,
  state TEXT,
  new_tag TEXT,
  all_tags TEXT,

  -- UTM Parameters
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_audience TEXT,
  utm_ad TEXT,
  utm_leadform TEXT,

  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Indexes for data_analytics
CREATE INDEX idx_data_analytics_ghl_contact_id ON data_analytics(ghl_contact_id);
CREATE INDEX idx_data_analytics_location_id ON data_analytics(location_id);
CREATE INDEX idx_data_analytics_company_id ON data_analytics(company_id);
CREATE INDEX idx_data_analytics_event_type ON data_analytics(event_type);
CREATE INDEX idx_data_analytics_event_timestamp ON data_analytics(event_timestamp);
CREATE INDEX idx_data_analytics_created_at ON data_analytics(created_at);

-- ============================================
-- TABLE 5: oauth_connections
-- ============================================

DROP TABLE IF EXISTS oauth_connections CASCADE;

CREATE TABLE oauth_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT DEFAULT 'ghl' NOT NULL,
  access_token TEXT NOT NULL, -- ENCRYPTED
  refresh_token TEXT NOT NULL, -- ENCRYPTED
  token_expires_at TIMESTAMPTZ NOT NULL,
  scope TEXT NOT NULL,
  agency_id TEXT,
  is_active BOOLEAN DEFAULT true NOT NULL,
  created_by UUID REFERENCES users(id),
  last_refreshed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Indexes for oauth_connections
CREATE INDEX idx_oauth_connections_is_active ON oauth_connections(is_active);
CREATE INDEX idx_oauth_connections_token_expires_at ON oauth_connections(token_expires_at);
CREATE INDEX idx_oauth_connections_created_by ON oauth_connections(created_by);

-- Auto-update updated_at trigger
CREATE TRIGGER update_oauth_connections_updated_at
  BEFORE UPDATE ON oauth_connections
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- COMMENTS
-- ============================================

COMMENT ON TABLE users IS 'User accounts with role-based access';
COMMENT ON TABLE companies IS 'Client companies being tracked in the analytics platform';
COMMENT ON TABLE users_companies IS 'Many-to-many relationship between users and companies';
COMMENT ON TABLE data_analytics IS 'Append-only analytics data from GoHighLevel - NEVER UPDATE RECORDS';
COMMENT ON TABLE oauth_connections IS 'OAuth connection details for GoHighLevel integration';

COMMENT ON COLUMN data_analytics.ghl_contact_id IS 'Reference ID to contact in GoHighLevel';
COMMENT ON COLUMN data_analytics.event_type IS 'Type of event: lead_created, responded, won, lost, showed, no_show, canceled';
COMMENT ON COLUMN oauth_connections.access_token IS 'Encrypted access token for API calls';
COMMENT ON COLUMN oauth_connections.refresh_token IS 'Encrypted refresh token for renewing access';

-- Success message
SELECT 'Migration 001: Initial Schema completed successfully' as status;
