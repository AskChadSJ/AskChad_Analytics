# AskChad Analytics - Development Plan

## Project Overview
AskChad Analytics is a mobile-first marketing analytics dashboard integrated with GoHighLevel (GHL) for tracking leads, conversions, and campaign performance.

---

## 1. Technology Stack (Mobile-First Approach)

### Backend
- **Framework**: Node.js with Express or NestJS
- **Database**: PostgreSQL (robust relational DB for complex queries)
- **ORM**: Prisma or TypeORM
- **Authentication**: JWT with bcrypt for password hashing
- **API**: RESTful API with mobile-optimized responses

### Frontend (Mobile-First)
- **Framework**: React with TypeScript
- **UI Library**: Tailwind CSS + shadcn/ui (highly responsive, mobile-optimized)
- **Alternative**: React Native Web (if you want native mobile app later)
- **Charts**: Recharts (responsive charts) or Apache ECharts
- **State Management**: React Query + Zustand
- **Mobile Features**:
  - Touch-optimized interactions
  - Swipe gestures for navigation
  - Progressive Web App (PWA) capabilities
  - Offline support with service workers
  - Mobile viewport optimization

### Integration
- **GHL API**: REST API integration with webhook support
- **GHL OAuth**: Agency-level OAuth 2.0 for accessing all sub-accounts
- **Messaging**: Marketplace app integration (API endpoints to receive message data)
- **API Documentation**: Swagger/OpenAPI
- **Security**: Token encryption for OAuth credentials (AES-256)

---

## 2. Database Schema

### **users**
```sql
- id (UUID, primary key)
- email (unique)
- password_hash
- name
- role (ENUM: 'platform_admin', 'admin', 'user')
- created_at
- updated_at
```

### **oauth_connections**
```sql
- id (UUID, primary key)
- provider (ENUM: 'ghl') -- For future expansion
- access_token (encrypted)
- refresh_token (encrypted)
- token_expires_at
- scope (agency-level access)
- agency_id
- is_active (BOOLEAN)
- created_by (foreign key to users, platform_admin only)
- last_refreshed_at
- created_at
- updated_at
```

### **companies**
```sql
- id (UUID, primary key)
- name
- address
- phone_number
- status (ENUM: 'active', 'inactive')
- ghl_location_id (unique, indexed)
- location_url (GHL location URL for manual import)
- created_at
- updated_at
```

### **user_companies** (Junction Table - Many-to-Many)
```sql
- id (UUID, primary key)
- user_id (foreign key to users)
- company_id (foreign key to companies)
- created_at
- UNIQUE constraint on (user_id, company_id)
```
**Purpose**: Allows users to be assigned to multiple companies/locations.
**Access Control**: Only platform_admin users can access all companies. Regular users only see data for their assigned companies.

### **contacts**
```sql
- id (UUID, primary key)
- ghl_contact_id (unique, indexed) -- Primary unique identifier
- company_id (foreign key)
- company_name
- name
- address
- phone_number
- initial_utm_source
- initial_utm_medium
- initial_utm_campaign
- initial_utm_term
- initial_utm_content
- created_at
- updated_at
```

### **statistics**
```sql
- id (UUID, primary key)
- ghl_contact_id (foreign key, indexed)
- ghl_location_id (foreign key, indexed)
- utm_source
- utm_medium
- utm_campaign
- utm_term
- utm_content
- new_tag (current action indicator)
- tags (JSONB array - historical tags)
- event_type (ENUM: 'lead_created', 'responded', 'won', 'lost', 'showed', 'no_show', 'canceled')
- event_timestamp
- created_at
```

### **messages**
```sql
- id (UUID, primary key)
- ghl_contact_id (foreign key, indexed)
- ghl_location_id (foreign key, indexed)
- direction (ENUM: 'inbound', 'outbound')
- message_content (TEXT)
- message_type (ENUM: 'sms', 'email', 'call', 'whatsapp')
- marketplace_message_id (unique, indexed) -- ID from marketplace app
- timestamp
- created_at
```

---

## 3. Core Features Implementation Plan

### Phase 1: Foundation (Week 1-2)
1. **Project Setup**
   - Initialize Node.js backend with TypeScript
   - Set up PostgreSQL database
   - Configure Prisma/TypeORM
   - Initialize React frontend with mobile-first approach
   - Configure Tailwind CSS with mobile breakpoints
   - Set up PWA configuration
   - Set up development environment

2. **Authentication System (Mobile-Optimized)**
   - User registration/login endpoints
   - JWT token generation and validation
   - Password hashing with bcrypt
   - Role-based access control (platform_admin, admin, user)
   - **Company-level access control**:
     - Platform admins: Access ALL companies/locations
     - Regular users (admin/user): Access ONLY assigned companies
     - Users can be assigned to multiple companies via user_companies table
   - Protected route middleware with role + company access checks
   - Mobile-friendly login/logout UI
   - Touch-optimized forms
   - Biometric authentication support (future)

2a. **Platform Admin - OAuth Management (Platform Admin Only)**
   - GHL OAuth 2.0 flow implementation
   - Agency-level authorization
   - Token encryption (AES-256) for storage
   - Token refresh mechanism
   - OAuth connection dashboard (platform_admin only)
   - Manage active/inactive connections
   - Monitor token expiration

### Phase 2: Data Models & GHL Integration (Week 2-3)
3. **Database Implementation**
   - Create all database migrations
   - Seed initial data
   - Create indexes for performance
   - Optimize queries for mobile data usage

4. **GHL Integration**
   - **Contact Sync**: Webhook endpoint for new contacts
   - **Initial UTM Capture**: Store UTM parameters only on first contact creation
   - **Location Sync**: Fetch and store GHL location data
   - **Tag Updates**: Handle tag changes from GHL

5. **Marketplace App Integration**
   - **Webhook Endpoint**: Receive message data from marketplace app
   - **Message Storage**: Store inbound/outbound message records
   - **Sync Logic**: Link messages to contacts via GHL Contact ID
   - **Data Mapping**: Map marketplace app fields to our schema
   - Note: Actual sending/receiving happens in marketplace app

### Phase 3: API Development (Week 3-4)
6. **Company Management API**
   - CRUD endpoints for companies
   - Auto-create from GHL location data via webhook
   - Manual company creation with location URL
     - Parse GHL location URL to extract location ID
     - Fetch location data via GHL API (using agency OAuth)
     - Auto-populate company fields (name, address, phone)
     - Store location_url for reference
   - Manual company creation (traditional form entry)
   - **User-Company Assignment API**:
     - Assign users to companies (platform_admin only)
     - Remove user assignments (platform_admin only)
     - Get companies for a user
     - Get users for a company
   - Mobile-optimized payloads (minimal data transfer)

7. **Contact Management API**
   - CRUD endpoints for contacts
   - Link contacts to companies
   - GHL contact ID as unique identifier
   - **Automatic filtering**: Non-platform_admin users only see contacts from their assigned companies
   - Pagination for mobile performance

8. **Statistics API**
   - Record events (new lead, responded, won, lost, showed, no-show, canceled)
   - Tag management (new_tag + historical tags)
   - UTM tracking for each event
   - **Automatic filtering**: Respects user's company assignments
   - Efficient aggregation queries

9. **Analytics API**
   - Date range filtering
   - Aggregate queries for dashboard metrics
   - Tag-based filtering
   - Day-of-week aggregation
   - **Company filtering logic**:
     - **Platform_admin**: Can filter by any company or view all (dropdown shows all companies + "All" option)
     - **Users with multiple companies**: Dropdown to switch between their assigned companies
     - **Users with single company**: No dropdown needed, automatically filtered to that company
   - Optimized for mobile bandwidth

### Phase 4: Mobile-First Dashboard UI (Week 4-5)

10. **Responsive Layout & Navigation**
    - Mobile-first responsive layout
    - Bottom navigation bar (mobile) / Side nav (desktop)
    - Hamburger menu for mobile
    - Touch-optimized interactions
    - Swipe gestures
    - Pull-to-refresh functionality

11. **Overview Dashboard Components (Mobile-Optimized)**

    **Mobile Layout Strategy:**
    - Vertical scrolling card layout
    - Collapsible sections
    - Sticky header with filters
    - Touch-friendly tap targets (min 44x44px)

    **Top Metrics (7 Responsive Cards):**
    Each card shows count and corresponding percentage:
    1. Total new leads in timeframe
    2. Responded (leads with first response)
    3. Won (leads converted)
    4. Lost (leads marked as lost)
    5. Showed (showed up for appointments)
    6. No-Showed (didn't show for appointments)
    7. Canceled (canceled appointments)
    - Layout: 3-3-1 grid on mobile, 4-3 or 7 across on tablet+

    **Percentage Metrics (Horizontal Scroll or Accordion):**
    - % Responded
    - % Won
    - % Lost
    - % Showed
    - % No-showed
    - % Canceled
    - Mobile: Horizontal scroll cards
    - Desktop: Single row

    **Charts (Mobile-Optimized):**
    - Responsive chart sizing
    - Touch-enabled pan/zoom
    - Simplified mobile view (fewer data points)
    - Line graph: New leads per day
    - Line graph: Lost leads per day
    - Line graph: Leads won per day
    - Bar chart: Tags by day of the week
    - Mobile: Stack vertically, full width
    - Desktop: Grid layout

12. **Filters & Controls (Mobile-First)**
    - Sticky filter button (opens modal/drawer on mobile)
    - Date range picker with mobile-friendly calendar
    - Presets: Today, Last 7 days, Last 30 days, Custom
    - Tag dropdown (native mobile select or bottom sheet)
    - **Company/Location filter (conditional)**:
      - **Platform_admin**: Dropdown with all companies + "All Companies" option
      - **Users with 2+ companies**: Dropdown to switch between assigned companies
      - **Users with 1 company**: No dropdown (auto-filtered, company name shown)
    - Apply/Reset buttons
    - Active filter chips/badges
    - Swipe to dismiss filters

### Phase 5: Additional Features (Week 5-6)

13. **Message Tracking View (Read-Only)**
    - Display message history per contact
    - Data sourced from marketplace app webhooks
    - Filter by contact, location, date
    - Message timeline view (chat-like UI)
    - Mobile: Full-screen view
    - Link to open marketplace app for sending messages

14. **Company & Contact Management UI (Mobile)**
    - Company list with search (virtual scrolling)
    - Contact list with infinite scroll
    - Mobile-optimized detail views
    - Bottom sheet modals for add/edit
    - Touch-friendly forms
    - **Add Company via Location URL**:
      - Input field for GHL location URL
      - Parse and validate URL
      - Fetch location data preview
      - Confirm and save company
    - Manual company entry form
    - Link contacts to companies

14a. **Platform Admin UI (Platform Admin Only)**
    - OAuth Connection Management page
    - "Connect GHL Agency" button (OAuth flow)
    - Display active connections with status
    - Token expiration warnings
    - Refresh token manually
    - Revoke/Deactivate connection
    - View agency ID and scope
    - Mobile-responsive admin panel

15. **PWA Features**
    - Install prompt for mobile devices
    - Offline mode with cached data
    - Service worker for background sync
    - Push notifications (future)
    - App icons and splash screens

### Phase 6: Testing & Deployment (Week 6-7)

16. **Testing**
    - Unit tests for API endpoints
    - Integration tests for GHL webhooks
    - Marketplace app webhook testing
    - Mobile responsiveness testing (multiple devices)
    - Touch interaction testing
    - Performance testing on mobile networks
    - PWA functionality testing

17. **Deployment**
    - Set up production database
    - Configure environment variables
    - Deploy backend (AWS, DigitalOcean, or Heroku)
    - Deploy frontend (Vercel, Netlify) with PWA support
    - Set up SSL certificates
    - Configure GHL webhook URLs
    - Configure marketplace app webhook URLs
    - Mobile performance optimization (CDN, compression)

---

## 4. Mobile-First Design Principles

### Breakpoints (Tailwind CSS)
```javascript
- xs: 0-639px (mobile portrait)
- sm: 640px-767px (mobile landscape)
- md: 768px-1023px (tablet)
- lg: 1024px-1279px (desktop)
- xl: 1280px+ (large desktop)
```

### Mobile UI Patterns
- **Cards over Tables**: Use card layouts for mobile, tables for desktop
- **Progressive Disclosure**: Show summary on mobile, expand for details
- **Bottom Navigation**: Primary navigation at bottom for thumb reach
- **Drawer Menus**: Side drawers for secondary navigation
- **Bottom Sheets**: Modal alternatives for mobile selections
- **Skeleton Loaders**: Show loading states for better perceived performance
- **Infinite Scroll**: Better than pagination on mobile
- **Sticky Headers**: Keep key info visible while scrolling

### Performance Optimization
- Lazy load components and images
- Code splitting by route
- Compress images (WebP format)
- Minimize API payload sizes
- Cache API responses
- Optimize chart rendering
- Use virtual scrolling for long lists

---

## 5. Key Technical Considerations

### GHL Integration Strategy
- **Webhook Endpoints Needed:**
  - `POST /webhooks/ghl/contact-created` - Initial contact creation with UTM data
  - `POST /webhooks/ghl/contact-updated` - Tag updates and status changes

### OAuth 2.0 Implementation (Agency-Level)
- **Platform Admin Only**: Only users with `platform_admin` role can manage OAuth
- **Agency-Level Scope**: Request agency-level access to all sub-accounts/locations
- **OAuth Flow**:
  1. Platform admin clicks "Connect GHL Agency"
  2. Redirect to GHL OAuth consent page
  3. User authorizes agency-level access
  4. Receive authorization code
  5. Exchange code for access_token + refresh_token
  6. Encrypt tokens with AES-256 before storage
  7. Store in `oauth_connections` table
- **Token Management**:
  - Auto-refresh tokens before expiration
  - Background job to check token expiration daily
  - Alert platform admin when refresh fails
  - Store agency_id with connection
- **Security**:
  - Encryption key stored in environment variables (never in database)
  - Use crypto library for AES-256-GCM encryption
  - Rotate encryption keys periodically
  - Log all OAuth activities for audit trail

### Company Creation via Location URL
- **URL Format Examples**:
  - `https://app.gohighlevel.com/location/{location_id}`
  - `https://app.gohighlevel.com/v2/location/{location_id}/dashboard`
- **Implementation**:
  1. User inputs location URL in "Add Company" form
  2. Extract location_id using regex pattern
  3. Call GHL API: `GET /locations/{location_id}` (using agency OAuth)
  4. Parse response for company data:
     - name → company.name
     - address → company.address
     - phone → company.phone_number
     - id → company.ghl_location_id
  5. Show preview to user for confirmation
  6. Save to companies table with location_url
- **Error Handling**:
  - Invalid URL format → Show validation error
  - Location not accessible → Check OAuth permissions
  - Location already exists → Prompt to update or cancel
  - Network errors → Retry mechanism with exponential backoff

### Marketplace App Integration
- **Webhook Endpoint:**
  - `POST /webhooks/marketplace/message-received` - Store message data from marketplace app
- **Required Fields from Marketplace App:**
  - ghl_contact_id (to link message to contact)
  - ghl_location_id
  - direction (inbound/outbound)
  - message_content
  - message_type
  - marketplace_message_id (unique identifier)
  - timestamp
- **Note**: Dashboard is read-only for messages. Users open marketplace app to send messages.

### UTM Parameter Logic
- **First Contact Creation**: Capture all 5 UTM parameters with `initial_` prefix in contacts table
- **Subsequent Events**: Store UTM data in statistics table without `initial_` prefix
- **Business Rule**: Never update initial_utm_* fields after first creation

### Statistics Event Types
- `lead_created` - New lead entered system
- `responded` - First response from lead
- `won` - Lead converted/won
- `lost` - Lead marked as lost
- `showed` - Lead showed up for appointment
- `no_show` - Lead didn't show for appointment
- `canceled` - Lead canceled appointment

### Tag System
- **new_tag**: Single field storing the most recent action/event
- **tags**: JSONB array storing all historical tags for reporting
- Tags used for filtering and day-of-week analysis

---

## 6. Dashboard Calculations

### Metric Calculations
```javascript
// New leads in timeframe
WHERE created_at >= start_date AND created_at <= end_date

// New leads with first response in timeframe
WHERE created_at >= start_date
  AND created_at <= end_date
  AND first_response_at >= start_date
  AND first_response_at <= end_date

// Percentage calculations
% Responded = (leads_responded / total_new_leads) * 100
% Won = (leads_won / total_new_leads) * 100
% Lost = (leads_lost / total_new_leads) * 100
// etc.
```

---

## 7. File Structure
```
/AskChad_Analytics
├── /backend
│   ├── /src
│   │   ├── /controllers
│   │   │   ├── auth.controller.ts
│   │   │   ├── company.controller.ts
│   │   │   ├── contact.controller.ts
│   │   │   ├── oauth.controller.ts (platform_admin only)
│   │   │   └── analytics.controller.ts
│   │   ├── /models
│   │   ├── /routes
│   │   │   ├── auth.routes.ts
│   │   │   ├── company.routes.ts
│   │   │   ├── oauth.routes.ts
│   │   │   └── analytics.routes.ts
│   │   ├── /middleware
│   │   │   ├── auth.middleware.ts
│   │   │   └── role.middleware.ts (check platform_admin)
│   │   ├── /services
│   │   │   ├── ghl.service.ts (GHL API calls)
│   │   │   ├── oauth.service.ts (OAuth flow & token management)
│   │   │   ├── encryption.service.ts (AES-256 encryption)
│   │   │   └── location.service.ts (parse URL, fetch location)
│   │   ├── /webhooks
│   │   │   ├── ghl.controller.ts
│   │   │   └── marketplace.controller.ts
│   │   ├── /jobs
│   │   │   └── token-refresh.job.ts (cron job)
│   │   └── server.ts
│   ├── /prisma
│   │   └── schema.prisma
│   ├── .env.example
│   └── package.json
│
├── /frontend
│   ├── /public
│   │   ├── manifest.json (PWA)
│   │   ├── service-worker.js
│   │   └── icons/
│   ├── /src
│   │   ├── /components
│   │   │   ├── /mobile
│   │   │   ├── /charts
│   │   │   ├── /ui
│   │   │   └── /admin (platform_admin components)
│   │   │       ├── OAuthManager.tsx
│   │   │       └── ConnectionStatus.tsx
│   │   ├── /pages
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Contacts.tsx
│   │   │   ├── Companies.tsx
│   │   │   │   └── AddCompanyModal.tsx (with URL input)
│   │   │   ├── Messages.tsx
│   │   │   └── AdminSettings.tsx (platform_admin only)
│   │   ├── /hooks
│   │   │   └── useAuth.ts (role-based access)
│   │   ├── /services
│   │   │   ├── api.service.ts
│   │   │   └── oauth.service.ts
│   │   ├── /utils
│   │   │   └── urlParser.ts (parse GHL location URL)
│   │   └── App.tsx
│   ├── tailwind.config.js
│   └── package.json
│
├── PROJECT_PLAN.md
└── README.md
```

---

## 8. Mobile UI Wireframe Concept

### Mobile Dashboard View (Portrait)
```
┌──────────────────────────┐
│  📊 Dashboard         ☰  │ <- Sticky header
├──────────────────────────┤
│ [Filter] 📅 Last 7 days  │ <- Filter bar
├──────────────────────────┤
│ ┌──────┬──────┬────────┐ │
│ │ 234  │ 156  │  89    │ │ <- 7 Metric cards
│ │ New  │Resp. │ Won    │ │    (3-3-1 grid)
│ └──────┴──────┴────────┘ │
│ ┌──────┬──────┬────────┐ │
│ │  12  │ 145  │  18    │ │
│ │ Lost │Show  │No-Show │ │
│ └──────┴──────┴────────┘ │
│ ┌──────┐                 │
│ │  23  │                 │
│ │Cancel│                 │
│ └──────┘                 │
├──────────────────────────┤
│ ━━ Percentages ━━━━━━━▶ │ <- Horizontal scroll
│ 67% 38% 5% 62% 8% 10%   │    (6 percentages)
├──────────────────────────┤
│ New Leads Per Day        │
│ [~~~~~Chart~~~~~]        │ <- Full width chart
├──────────────────────────┤
│ Lost Leads Per Day       │
│ [~~~~~Chart~~~~~]        │
├──────────────────────────┤
│ Won Leads Per Day        │
│ [~~~~~Chart~~~~~]        │
└──────────────────────────┘
│ 🏠  📊  👥  💬          │ <- Bottom nav
└──────────────────────────┘
```

---

## 9. Environment Variables Required

### Backend (.env)
```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/askchad_analytics"

# JWT Authentication
JWT_SECRET="your-jwt-secret-key"
JWT_EXPIRES_IN="7d"

# Token Encryption (for OAuth tokens)
ENCRYPTION_KEY="your-32-byte-encryption-key"
ENCRYPTION_ALGORITHM="aes-256-gcm"

# GHL OAuth
GHL_CLIENT_ID="your-ghl-client-id"
GHL_CLIENT_SECRET="your-ghl-client-secret"
GHL_REDIRECT_URI="https://yourdomain.com/api/oauth/ghl/callback"
GHL_AGENCY_SCOPE="agency.read locations.read contacts.read"

# GHL API
GHL_API_BASE_URL="https://rest.gohighlevel.com/v1"

# Application
NODE_ENV="development"
PORT=3000
FRONTEND_URL="http://localhost:5173"
```

---

## 10. Next Steps

Ready to start building! Here's the recommended order:

1. **Initial Setup** (Start here)
   - Create backend folder structure
   - Initialize Node.js + TypeScript + Prisma
   - Create frontend with React + Tailwind CSS
   - Configure mobile-first settings
   - Set up environment variables

2. **Database & Auth**
   - Create Prisma schema (including oauth_connections table)
   - Build authentication system with role-based access
   - Implement encryption service for OAuth tokens
   - Test login flow on mobile

3. **Platform Admin OAuth Setup**
   - Implement GHL OAuth 2.0 flow
   - Create OAuth management UI (platform_admin only)
   - Build token refresh mechanism
   - Test agency-level access

4. **GHL & Marketplace Integration**
   - Build webhook endpoints
   - Implement location URL parsing and import
   - Test data flow

5. **Dashboard Development**
   - Build mobile UI components
   - Implement charts and metrics
   - Add filtering
   - Build company creation with location URL

6. **Testing & Deployment**
   - Test on multiple mobile devices
   - Test OAuth flow end-to-end
   - Deploy as PWA
   - Configure webhook URLs in production

---

## 11. Key Features Summary

### ✅ New Features Added
1. **Agency-Level OAuth Integration**
   - Platform admin can connect GHL agency account
   - Access all sub-accounts/locations automatically
   - Encrypted token storage with auto-refresh

2. **Company Creation via Location URL**
   - Paste GHL location URL to import company data
   - Automatic data population from GHL API
   - Manual entry still available as fallback

3. **Role-Based Access Control**
   - Platform Admin: Full access + OAuth management
   - Admin: Manage companies, contacts, view analytics
   - User: View analytics only

4. **Mobile-First Design**
   - Touch-optimized interface
   - Progressive Web App (PWA)
   - Responsive charts and data visualizations
   - Bottom navigation for mobile

5. **Marketplace App Integration**
   - Read-only message tracking
   - Webhook-based message sync
   - Link to marketplace app for sending

**Ready to begin? Which phase would you like to start with?**
