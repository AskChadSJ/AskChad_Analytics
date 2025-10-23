# AskChad Analytics - Database Schema

**Version**: 1.0 (FINAL)
**Database**: PostgreSQL
**Created**: 2025-10-22

---

## Complete Schema Overview

```
users (authentication & roles)
  ↓
users_companies (junction table - many-to-many)
  ↓
companies (client businesses)
  ↓
data_analytics (all tracking data from GHL - append only)

oauth_connections (platform admin only - encrypted tokens)
notifications (future)
```

---

## TABLE 1: users

**Purpose**: Authentication and role-based access control

### Fields:
- `id` - UUID (primary key)
- `email` - VARCHAR(255) UNIQUE NOT NULL
- `password_hash` - TEXT NOT NULL
- `name` - VARCHAR(255) NOT NULL
- `role` - VARCHAR(20) NOT NULL (platform_admin | company_admin | user)
- `created_at` - TIMESTAMP DEFAULT NOW()
- `updated_at` - TIMESTAMP DEFAULT NOW()

### Roles:
- **platform_admin** - Full system access, all companies, OAuth management
- **company_admin** - Admin access to assigned companies only
- **user** - View-only access to assigned companies only

### Indexes:
- Primary key: `id`
- Unique: `email`
- Index: `role`

---

## TABLE 2: companies

**Purpose**: Client businesses/locations being tracked for analytics

### Fields:
- `id` - UUID (primary key)
- `name` - VARCHAR(255) NOT NULL
- `address` - VARCHAR(255)
- `city` - VARCHAR(100)
- `state` - VARCHAR(50)
- `zip` - VARCHAR(20)
- `phone_number` - VARCHAR(50)
- `status` - VARCHAR(20) NOT NULL DEFAULT 'active' (active | suspended | inactive | cancelled)
- `ghl_location_id` - VARCHAR(50) UNIQUE NOT NULL
- `location_url` - TEXT
- `default_date_range` - VARCHAR(20) DEFAULT 'last_7_days'
- `created_at` - TIMESTAMP DEFAULT NOW()
- `updated_at` - TIMESTAMP DEFAULT NOW()

### Status Values:
- **active** - Company is active and tracking data
- **suspended** - Temporarily suspended
- **inactive** - No longer tracking
- **cancelled** - Account cancelled

### Indexes:
- Primary key: `id`
- Unique: `ghl_location_id`
- Index: `status`

---

## TABLE 3: users_companies

**Purpose**: Many-to-many relationship between users and companies

### Fields:
- `id` - UUID (primary key)
- `user_id` - UUID NOT NULL (foreign key → users.id ON DELETE CASCADE)
- `company_id` - UUID NOT NULL (foreign key → companies.id ON DELETE CASCADE)
- `created_at` - TIMESTAMP DEFAULT NOW()
- UNIQUE constraint on (user_id, company_id)

### Access Control Rules:
- **platform_admin**: No entries needed (access all companies)
- **company_admin**: Assigned to specific companies (admin access)
- **user**: Assigned to specific companies (view-only access)

### Indexes:
- Primary key: `id`
- Index: `user_id`
- Index: `company_id`
- Unique: `(user_id, company_id)`

---

## TABLE 4: data_analytics

**Purpose**: All tracking data from GoHighLevel - append-only event log

**CRITICAL RULE**: NEVER UPDATE EXISTING RECORDS - ALWAYS CREATE NEW

### Fields:
- `id` - UUID (primary key)
- `ghl_contact_id` - TEXT NOT NULL (GHL contact reference only)
- `location_id` - VARCHAR(30) NOT NULL
- `company_id` - UUID (foreign key → companies.id ON DELETE CASCADE)
- `event_type` - VARCHAR(50) NOT NULL (lead_created | responded | won | lost | showed | no_show | canceled)
- `event_timestamp` - TIMESTAMP NOT NULL (when event occurred)
- `assignee` - VARCHAR(50)
- `state` - VARCHAR(20)
- `new_tag` - VARCHAR(50)
- `all_tags` - TEXT
- `utm_source` - VARCHAR(50)
- `utm_medium` - VARCHAR(50)
- `utm_campaign` - TEXT
- `utm_audience` - TEXT
- `utm_ad` - TEXT
- `utm_leadform` - VARCHAR(50)
- `created_at` - TIMESTAMP DEFAULT NOW()

### Event Types:
- **lead_created** - New lead entered system
- **responded** - First response from lead
- **won** - Lead converted/won (can have multiple per contact)
- **lost** - Lead marked as lost
- **showed** - Lead showed up for appointment
- **no_show** - Lead didn't show for appointment
- **canceled** - Lead canceled appointment

### UTM Parameters (6 total):
- **utm_source** - Traffic source (facebook, google, etc.)
- **utm_medium** - Marketing medium (cpc, email, social)
- **utm_campaign** - Campaign name
- **utm_audience** - Target audience segment
- **utm_ad** - Specific ad creative
- **utm_leadform** - Lead form identifier

### Usage Rules:
- Append-only table (no updates)
- Create new record for every event
- Same contact can have multiple events
- Same contact can have multiple "won" events (different products)
- First record for contact = first-touch attribution
- All records = multi-touch attribution analysis

### Indexes:
- Primary key: `id`
- Index: `ghl_contact_id`
- Index: `location_id`
- Index: `company_id`
- Index: `event_type`
- Index: `event_timestamp`
- Index: `created_at`

---

## TABLE 5: oauth_connections

**Purpose**: Encrypted OAuth tokens for GHL agency access (Platform Admin Only)

### Fields:
- `id` - UUID (primary key)
- `provider` - VARCHAR(20) NOT NULL DEFAULT 'ghl'
- `access_token` - TEXT NOT NULL (ENCRYPTED with AES-256-GCM)
- `refresh_token` - TEXT NOT NULL (ENCRYPTED with AES-256-GCM)
- `token_expires_at` - TIMESTAMP NOT NULL
- `scope` - TEXT NOT NULL
- `agency_id` - VARCHAR(50)
- `is_active` - BOOLEAN DEFAULT true
- `created_by` - UUID (foreign key → users.id)
- `last_refreshed_at` - TIMESTAMP
- `created_at` - TIMESTAMP DEFAULT NOW()
- `updated_at` - TIMESTAMP DEFAULT NOW()

### Security:
- All tokens encrypted with AES-256-GCM before storage
- Encryption key stored in environment variables (NEVER in database)
- Only platform_admin role can access this table
- Auto-refresh mechanism checks daily

### Indexes:
- Primary key: `id`
- Index: `is_active`
- Index: `token_expires_at`
- Index: `created_by`

---

## TABLE 6: notifications (FUTURE)

**Purpose**: User notifications (Phase 2+)

*To be defined when implemented*

---

## Key Relationships

```
users.id ←→ users_companies.user_id
companies.id ←→ users_companies.company_id

companies.id → data_analytics.company_id
companies.ghl_location_id = data_analytics.location_id

users.id → oauth_connections.created_by
```

---

## Sample Queries

### Dashboard Metric: Total New Leads

```sql
SELECT COUNT(DISTINCT ghl_contact_id) as total_new_leads
FROM data_analytics
WHERE event_type = 'lead_created'
  AND event_timestamp >= $start_date
  AND event_timestamp <= $end_date
  AND company_id IN (
    -- Filter by user's accessible companies
    SELECT company_id FROM users_companies WHERE user_id = $current_user_id
  );
```

### Dashboard Metric: % Responded

```sql
WITH new_leads AS (
  SELECT DISTINCT ghl_contact_id
  FROM data_analytics
  WHERE event_type = 'lead_created'
    AND event_timestamp >= $start_date
    AND event_timestamp <= $end_date
    AND company_id IN (user's accessible company IDs)
),
responded_leads AS (
  SELECT DISTINCT ghl_contact_id
  FROM data_analytics
  WHERE event_type = 'responded'
    AND ghl_contact_id IN (SELECT ghl_contact_id FROM new_leads)
)
SELECT
  (COUNT(responded_leads.ghl_contact_id) * 100.0 /
   NULLIF(COUNT(new_leads.ghl_contact_id), 0)) AS percent_responded
FROM new_leads
LEFT JOIN responded_leads USING (ghl_contact_id);
```

### First-Touch Attribution

```sql
SELECT DISTINCT ON (ghl_contact_id)
  ghl_contact_id,
  utm_source,
  utm_campaign,
  utm_ad,
  event_timestamp
FROM data_analytics
ORDER BY ghl_contact_id, event_timestamp ASC;
```

### Multi-Touch Attribution

```sql
SELECT
  ghl_contact_id,
  event_type,
  utm_source,
  utm_campaign,
  utm_ad,
  event_timestamp
FROM data_analytics
WHERE ghl_contact_id = $contact_id
ORDER BY event_timestamp ASC;
```

---

## Access Control Implementation

### Platform Admin
```sql
-- No filtering needed - access all companies
SELECT * FROM data_analytics;
```

### Company Admin / User
```sql
-- Filter by assigned companies
SELECT * FROM data_analytics
WHERE company_id IN (
  SELECT company_id
  FROM users_companies
  WHERE user_id = $current_user_id
);
```

---

## Security Notes

### Encryption
- OAuth tokens: AES-256-GCM encryption
- Passwords: bcrypt hashing (cost factor 12)
- Encryption keys: Environment variables only

### Access Control
- Row-level security via application logic
- Platform admin: No company restrictions
- Company admin/user: Filter by users_companies assignments

### Data Validation
- Validate location_id exists in companies table
- Validate user has access to company before insert/query
- Enforce append-only rule on data_analytics (no updates)

---

## Migration Order

1. Create `users` table
2. Create `companies` table
3. Create `users_companies` junction table
4. Create `oauth_connections` table
5. Create `data_analytics` table
6. Create all indexes
7. Seed initial platform_admin user

---

## Performance Optimization

### Indexes
- All foreign keys indexed
- Date/timestamp fields indexed for range queries
- Event type indexed for filtering
- Contact ID indexed for lookups

### Future Optimizations
- Partition `data_analytics` by month when > 10M records
- Materialized views for daily metrics
- Query result caching

---

**Schema Version**: 1.0 FINAL
**Last Updated**: 2025-10-22
**Status**: Ready for implementation ✅
