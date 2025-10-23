# AskChad Analytics - Project Review Document

**Document Created**: 2025-10-22
**Project Type**: Marketing Analytics Dashboard
**Primary Integration**: GoHighLevel (GHL)

---

## Executive Summary

AskChad Analytics is a mobile-first marketing analytics platform designed to track and analyze lead generation, conversion metrics, and campaign performance. The system integrates with GoHighLevel at the agency level, providing comprehensive insights into marketing efforts across all sub-accounts.

### Key Capabilities
- Real-time lead tracking and conversion analytics
- Agency-level GHL integration via OAuth
- Mobile-first responsive design with PWA support
- UTM parameter tracking for campaign attribution
- Message tracking integration with marketplace apps
- Role-based access control (Platform Admin, Admin, User)

---

## 1. Core Features

### 1.1 Dashboard Analytics
The main dashboard provides at-a-glance metrics for marketing performance:

**Top-Line Metrics (4 Key Numbers)**
- Total new leads in selected timeframe
- New leads that received first response
- New leads that converted (won)
- Leads marked as lost

**Performance Percentages**
- % Responded
- % Won
- % Lost
- % Showed (for appointments)
- % No-showed
- % Canceled

**Visual Analytics**
- New leads per day (line graph)
- Lost leads per day (line graph)
- Won leads per day (line graph)
- Tags by day of week (bar chart)

**Filtering Options**
- Date range selector (Today, Last 7 days, Last 30 days, Custom)
- Tag-based filtering (from statistics table)
- Company/location filtering

### 1.2 User Management

**Three-Tier Role System**

| Role | Permissions |
|------|-------------|
| **Platform Admin** | - Full system access<br>- Manage GHL OAuth connections<br>- View/manage all companies and contacts<br>- Access all analytics<br>- Manage user accounts |
| **Admin** | - Create/edit companies and contacts<br>- View analytics for assigned locations<br>- No OAuth management access |
| **User** | - View-only access to analytics<br>- Cannot create/edit data |

### 1.3 Company Management

**Three Ways to Create Companies:**

1. **Automatic Creation** (via GHL Webhook)
   - Triggered when new location is detected in GHL
   - Auto-populates all fields from GHL data

2. **Manual Entry via Location URL**
   - User pastes GHL location URL
   - System extracts location ID
   - Fetches data via GHL API (using agency OAuth)
   - Previews data for confirmation
   - Saves to database

3. **Traditional Manual Entry**
   - Fill out form with company details
   - Manually enter all fields

**Company Fields:**
- Name
- Address
- Phone Number
- Status (Active/Inactive)
- GHL Location ID (unique identifier)
- Location URL (for reference)

### 1.4 Contact Management

Each contact record contains:
- Company association
- Name, Address, Phone Number
- GHL Contact ID (unique identifier - primary key for contact data)
- **Initial UTM Parameters** (captured only on first creation):
  - initial_utm_source
  - initial_utm_medium
  - initial_utm_campaign
  - initial_utm_term
  - initial_utm_content

**Important**: Initial UTM values are never updated after first contact creation. All subsequent UTM data goes into the statistics table.

### 1.5 Statistics Tracking

The statistics table tracks every meaningful event in the lead lifecycle:

**Event Types:**
- `lead_created` - New lead entered system
- `responded` - First response from lead
- `won` - Lead converted/won
- `lost` - Lead marked as lost
- `showed` - Lead showed up for appointment
- `no_show` - Lead didn't show for appointment
- `canceled` - Lead canceled appointment

**Each Event Record Contains:**
- GHL Contact ID (link to contact)
- GHL Location ID (link to company/location)
- UTM parameters (for this specific event)
- `new_tag` - Current action indicator
- `tags` - Array of all historical tags (JSONB)
- Event timestamp

**Tag System:**
- `new_tag`: Single field showing the most recent action
- `tags`: JSONB array storing complete tag history
- Used for filtering and day-of-week analysis

### 1.6 Message Tracking

**Integration with Marketplace App:**
- Dashboard displays message history (read-only)
- Actual sending/receiving happens in marketplace app
- Webhook receives message data from marketplace app
- Messages linked to contacts via GHL Contact ID

**Message Record Fields:**
- GHL Contact ID
- GHL Location ID
- Direction (inbound/outbound)
- Message content
- Message type (SMS, email, call, WhatsApp)
- Marketplace message ID (unique reference)
- Timestamp

**User Experience:**
- View message history in timeline format
- Click to open marketplace app for sending messages
- Filter by contact, location, date

---

## 2. Technical Architecture

### 2.1 Technology Stack

**Backend:**
- Node.js with TypeScript
- Express or NestJS framework
- PostgreSQL database
- Prisma or TypeORM
- JWT authentication
- AES-256-GCM encryption for OAuth tokens

**Frontend:**
- React with TypeScript
- Tailwind CSS + shadcn/ui components
- Recharts or Apache ECharts for visualizations
- React Query for data fetching
- Zustand for state management
- PWA (Progressive Web App) capabilities

**Integrations:**
- GHL OAuth 2.0 (agency-level)
- GHL REST API
- Marketplace app webhooks

### 2.2 Database Schema Overview

**Core Tables:**

1. **users** - Authentication and role management
2. **oauth_connections** - Encrypted OAuth tokens (platform admin only)
3. **companies** - Location/company records
4. **contacts** - Contact records with initial UTM data
5. **statistics** - Event tracking with UTM attribution
6. **messages** - Message history from marketplace app

**Key Relationships:**
- Contacts belong to Companies (via company_id)
- Statistics linked to Contacts (via ghl_contact_id)
- Messages linked to Contacts (via ghl_contact_id)
- All records tied to Locations (via ghl_location_id)

### 2.3 Security Features

**Authentication:**
- JWT token-based authentication
- bcrypt password hashing
- Role-based access control (RBAC)
- Protected API routes with middleware

**OAuth Security:**
- AES-256-GCM encryption for access/refresh tokens
- Encryption keys stored in environment variables
- Platform admin-only access to OAuth management
- Token expiration monitoring
- Auto-refresh mechanism

**Data Protection:**
- Environment variables for sensitive config
- HTTPS-only in production
- SQL injection protection via ORM
- Input validation and sanitization

---

## 3. Mobile-First Design

### 3.1 Design Principles

**Mobile Layout Strategy:**
- Vertical scrolling card layouts
- Bottom navigation bar for primary actions
- Touch targets minimum 44x44px
- Swipe gestures for navigation
- Pull-to-refresh functionality
- Sticky headers with filters

**Responsive Breakpoints:**
- xs: 0-639px (mobile portrait)
- sm: 640px-767px (mobile landscape)
- md: 768px-1023px (tablet)
- lg: 1024px-1279px (desktop)
- xl: 1280px+ (large desktop)

**Mobile UI Patterns:**
- Cards instead of tables on mobile
- Horizontal scroll for percentage metrics
- Full-width charts stacked vertically
- Bottom sheets for modals/selections
- Infinite scroll for lists
- Skeleton loaders for better perceived performance

### 3.2 Progressive Web App (PWA)

**PWA Features:**
- Installable on mobile devices
- Offline mode with cached data
- Service worker for background sync
- App icons and splash screens
- Native-like experience
- Push notifications (future enhancement)

---

## 4. GoHighLevel Integration

### 4.1 Agency-Level OAuth

**Why Agency-Level Access?**
- Single OAuth connection for entire agency
- Automatic access to all sub-accounts
- No need to connect each location separately
- Centralized token management

**OAuth Flow:**
1. Platform admin clicks "Connect GHL Agency"
2. Redirects to GHL consent page
3. User authorizes agency-level access
4. System receives authorization code
5. Exchanges code for access + refresh tokens
6. Encrypts tokens with AES-256
7. Stores in oauth_connections table
8. Background job auto-refreshes tokens

**Token Management:**
- Daily expiration checks via cron job
- Auto-refresh before expiration
- Alert platform admin on refresh failure
- Manual refresh option in UI
- Revoke/deactivate connections

### 4.2 Webhook Integration

**Webhook Endpoints:**

1. **Contact Created**
   - `POST /webhooks/ghl/contact-created`
   - Captures initial UTM parameters
   - Creates contact record
   - Creates initial statistics entry

2. **Contact Updated**
   - `POST /webhooks/ghl/contact-updated`
   - Updates contact information
   - Creates new statistics entry for events
   - Updates tags

### 4.3 API Integration

**GHL API Calls:**
- Fetch location data by ID
- Get location list for agency
- Validate location access
- Pull contact information

**Used For:**
- Company creation via location URL
- Data validation
- Sync verification

---

## 5. UTM Tracking Strategy

### 5.1 The Five Standard UTM Parameters

| Parameter | Description | Example |
|-----------|-------------|---------|
| **utm_source** | Traffic source | facebook, google, newsletter |
| **utm_medium** | Marketing medium | cpc, email, social |
| **utm_campaign** | Campaign name | spring_sale, product_launch |
| **utm_term** | Paid search keywords | running_shoes, best_laptop |
| **utm_content** | Content differentiation | logo_link, navbar_link |

### 5.2 Two-Phase UTM Capture

**Phase 1: Initial Contact Creation**
- Store in contacts table with `initial_` prefix
- Fields: initial_utm_source, initial_utm_medium, etc.
- **Rule**: These values are NEVER updated

**Phase 2: Subsequent Events**
- Store in statistics table WITHOUT `initial_` prefix
- Fields: utm_source, utm_medium, etc.
- New record created for each event
- Allows tracking of multi-touch attribution

**Why This Approach?**
- Preserves first-touch attribution
- Enables multi-touch analysis
- Historical UTM tracking per event
- Campaign effectiveness over time

---

## 6. Dashboard Metrics Calculations

### 6.1 Core Metric Formulas

```javascript
// Total new leads in timeframe
SELECT COUNT(*) FROM contacts
WHERE created_at >= start_date
  AND created_at <= end_date

// New leads with first response (in same timeframe)
SELECT COUNT(*) FROM statistics s
JOIN contacts c ON c.ghl_contact_id = s.ghl_contact_id
WHERE c.created_at >= start_date
  AND c.created_at <= end_date
  AND s.event_type = 'responded'
  AND s.event_timestamp >= start_date
  AND s.event_timestamp <= end_date

// New leads won (in timeframe)
SELECT COUNT(*) FROM statistics s
JOIN contacts c ON c.ghl_contact_id = s.ghl_contact_id
WHERE c.created_at >= start_date
  AND c.created_at <= end_date
  AND s.event_type = 'won'

// Leads lost (in timeframe)
SELECT COUNT(*) FROM statistics
WHERE event_type = 'lost'
  AND event_timestamp >= start_date
  AND event_timestamp <= end_date
```

### 6.2 Percentage Calculations

```javascript
total_new_leads = [count from query above]

% Responded = (leads_with_response / total_new_leads) * 100
% Won = (leads_won / total_new_leads) * 100
% Lost = (leads_lost / total_new_leads) * 100
% Showed = (leads_showed / total_new_leads) * 100
% No-showed = (leads_no_showed / total_new_leads) * 100
% Canceled = (leads_canceled / total_new_leads) * 100
```

### 6.3 Time-Series Graphs

```javascript
// New leads per day
SELECT DATE(created_at) as date, COUNT(*) as count
FROM contacts
WHERE created_at >= start_date AND created_at <= end_date
GROUP BY DATE(created_at)
ORDER BY date

// Lost leads per day
SELECT DATE(event_timestamp) as date, COUNT(*) as count
FROM statistics
WHERE event_type = 'lost'
  AND event_timestamp >= start_date
  AND event_timestamp <= end_date
GROUP BY DATE(event_timestamp)
ORDER BY date

// Won leads per day
SELECT DATE(event_timestamp) as date, COUNT(*) as count
FROM statistics
WHERE event_type = 'won'
  AND event_timestamp >= start_date
  AND event_timestamp <= end_date
GROUP BY DATE(event_timestamp)
ORDER BY date
```

### 6.4 Day of Week Analysis

```javascript
// Tags by day of week
SELECT
  EXTRACT(DOW FROM event_timestamp) as day_of_week,
  new_tag,
  COUNT(*) as count
FROM statistics
WHERE event_timestamp >= start_date
  AND event_timestamp <= end_date
GROUP BY day_of_week, new_tag
ORDER BY day_of_week, count DESC
```

---

## 7. Development Phases

### Phase 1: Foundation (Weeks 1-2)
- Project setup and configuration
- Database schema creation
- Authentication system with roles
- OAuth encryption service
- Mobile-first UI framework setup

### Phase 2: Data Models & GHL Integration (Weeks 2-3)
- Database migrations
- GHL OAuth implementation
- Webhook endpoints
- Marketplace app integration
- Token refresh mechanism

### Phase 3: API Development (Weeks 3-4)
- Company management API (including URL import)
- Contact management API
- Statistics API
- Analytics API with aggregations
- OAuth management API (platform admin)

### Phase 4: Dashboard UI (Weeks 4-5)
- Mobile-responsive layout
- Dashboard metrics components
- Charts and visualizations
- Filters and date pickers
- Company/contact management UI
- Add company via location URL flow

### Phase 5: Additional Features (Weeks 5-6)
- Message tracking view
- Platform admin OAuth UI
- PWA setup
- Advanced filtering
- Performance optimization

### Phase 6: Testing & Deployment (Weeks 6-7)
- Unit and integration tests
- Mobile device testing
- OAuth flow end-to-end testing
- Production deployment
- Webhook configuration
- Performance optimization

---

## 8. Key Environment Variables

The system requires the following environment configuration:

```env
# Database
DATABASE_URL - PostgreSQL connection string

# JWT Authentication
JWT_SECRET - Secret key for JWT signing
JWT_EXPIRES_IN - Token expiration time

# Token Encryption
ENCRYPTION_KEY - 32-byte key for AES-256
ENCRYPTION_ALGORITHM - aes-256-gcm

# GHL OAuth
GHL_CLIENT_ID - GoHighLevel OAuth client ID
GHL_CLIENT_SECRET - GoHighLevel OAuth secret
GHL_REDIRECT_URI - OAuth callback URL
GHL_AGENCY_SCOPE - Requested permissions

# GHL API
GHL_API_BASE_URL - Base URL for GHL API

# Application
NODE_ENV - Environment (development/production)
PORT - Server port
FRONTEND_URL - Frontend application URL
```

---

## 9. User Workflows

### 9.1 Platform Admin - Initial Setup

1. Log in as platform admin
2. Navigate to OAuth Settings
3. Click "Connect GHL Agency"
4. Authorize agency-level access in GHL
5. System stores encrypted tokens
6. Verify connection status shows "Active"

### 9.2 Admin - Adding a Company via Location URL

1. Navigate to Companies page
2. Click "Add Company"
3. Select "Import from GHL Location URL"
4. Paste location URL (e.g., https://app.gohighlevel.com/location/abc123)
5. System extracts location ID and fetches data
6. Review company preview
7. Click "Confirm" to save
8. Company appears in company list

### 9.3 User - Viewing Analytics

1. Log in to dashboard
2. Select date range filter
3. Optionally filter by tag or company
4. View top-line metrics
5. Scroll to see percentage breakdowns
6. Review time-series graphs
7. Check day-of-week tag distribution
8. Export reports (future feature)

### 9.4 Automated - Contact Creation Flow

1. New contact created in GHL
2. GHL sends webhook to system
3. System receives contact data + UTM parameters
4. Creates contact record with initial_utm_* fields
5. Creates first statistics entry (lead_created)
6. Contact appears in dashboard metrics
7. Subsequent events create new statistics records

---

## 10. Mobile User Experience

### 10.1 Mobile Dashboard Layout

```
┌─────────────────────┐
│  📊 Dashboard    ☰  │ ← Sticky header with hamburger menu
├─────────────────────┤
│ [Filter] 📅 Last 7d │ ← Tap to open filter modal
├─────────────────────┤
│ ┌─────────┬─────────┐│
│ │   234   │   156   ││ ← 2x2 metric grid
│ │New Leads│Response ││   Tap for details
│ └─────────┴─────────┘│
│ ┌─────────┬─────────┐│
│ │    89   │    12   ││
│ │   Won   │  Lost   ││
│ └─────────┴─────────┘│
├─────────────────────┤
│ ━ Percentages ━━━━▶ │ ← Horizontal scroll
│ 67% 38% 5% 95%      │   Swipe left/right
├─────────────────────┤
│ New Leads Per Day    │
│ [~~~Chart~~~]        │ ← Full-width chart
│ Touch to zoom/pan    │
├─────────────────────┤
│ Lost Leads Per Day   │
│ [~~~Chart~~~]        │
├─────────────────────┤
│ Won Leads Per Day    │
│ [~~~Chart~~~]        │
└─────────────────────┘
│ 🏠  📊  👥  💬      │ ← Bottom nav bar
└─────────────────────┘
  Home Dash Cont Msg
```

### 10.2 Touch Interactions

- **Tap**: Select cards, buttons, nav items
- **Swipe**: Navigate between sections, dismiss modals
- **Pull down**: Refresh data
- **Pinch/zoom**: Chart interactions
- **Long press**: Additional options (future)

---

## 11. Questions for Review

Please review the following and provide feedback:

### 11.1 Business Logic
- ✅ Does the UTM tracking approach (initial vs. ongoing) make sense?
- ✅ Are the event types complete (lead_created, responded, won, lost, showed, no_show, canceled)?
- ✅ Should we track any additional metrics on the dashboard?
- ✅ Is the percentage calculation approach correct?

### 11.2 User Roles & Permissions
- ✅ Are the three role levels appropriate (platform_admin, admin, user)?
- ✅ Should admins have access to specific locations only, or all locations?
- ✅ Any additional permissions needed for each role?

### 11.3 Company Management
- ✅ Is the location URL import flow clear and useful?
- ✅ Should we support bulk import of companies?
- ✅ Any additional company fields needed?

### 11.4 Mobile Design
- ✅ Are there any specific mobile features you want prioritized?
- ✅ Should we include offline mode in the first release?
- ✅ Any specific device sizes to target?

### 11.5 Marketplace App Integration
- ✅ What marketplace app will be used for messaging?
- ✅ What data format does it send in webhooks?
- ✅ Should we support multiple marketplace apps?

### 11.6 Timeline & Priorities
- ✅ Is the 6-7 week timeline acceptable?
- ✅ Which features are must-have for v1.0?
- ✅ Which features can be deferred to v2.0?

---

## 12. Next Steps

Once you've reviewed this document:

1. **Approve or Request Changes**
   - Review all sections
   - Note any concerns or changes
   - Clarify any questions

2. **Finalize Requirements**
   - Lock down must-have features for v1.0
   - Identify nice-to-have features for future
   - Set timeline expectations

3. **Begin Development**
   - Start with Phase 1 (Foundation)
   - Set up project structure
   - Initialize backend and frontend
   - Create database schema

4. **Establish Communication**
   - Regular check-ins for progress
   - Demo key features as completed
   - Gather feedback iteratively

---

## 13. Project Files

All project documentation is located in:
**C:\Development\AskChad_Analytics\**

**Key Files:**
- `REVIEW_DOCUMENT.md` - This file (executive overview)
- `PROJECT_PLAN.md` - Detailed technical implementation plan
- `README.md` - To be created (project setup instructions)

---

## Contact & Feedback

Please review this document and provide feedback on:
- Missing features or requirements
- Changes to existing requirements
- Priority adjustments
- Timeline expectations
- Technical concerns

**Ready to build AskChad Analytics!**
