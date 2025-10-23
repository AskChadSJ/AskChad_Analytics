# AskChad Analytics - Requirements Document

**Document Purpose**: Define WHAT the system needs to do (features, functions, business rules)
**Created**: 2025-10-22
**Note**: This document is technology-agnostic. Implementation details are handled by the Attack Kit framework.

---

## 1. System Overview

### What Is This System?
A marketing analytics platform that tracks lead generation, conversions, and campaign performance across multiple business locations.

### Primary Integration
GoHighLevel (GHL) CRM system - agency-level access to all sub-accounts/locations

### Core Purpose
- Track leads from creation through conversion
- Measure marketing campaign effectiveness
- Provide real-time analytics and insights
- Support multi-location agencies

---

## 2. User Roles & Access Control

### Role Definitions

**Platform Administrator**
- Can access ALL locations/companies in the system
- Can manage OAuth connections to GoHighLevel
- Can create and manage user accounts
- Can assign users to specific companies
- Full system access without restrictions

**Administrator**
- Can access ONLY assigned companies/locations
- Can create and edit companies
- Can create and edit contacts
- Can view analytics for assigned locations
- Cannot manage OAuth connections
- Cannot access unassigned locations

**User (View-Only)**
- Can access ONLY assigned companies/locations
- Can view analytics and reports
- Cannot create or edit any data
- Read-only access

### Multi-Company Access Rules

**User Assignment Logic:**
- Users can be assigned to multiple companies
- Platform Admin sees all companies automatically
- Regular users only see assigned companies

**Dashboard Filtering Behavior:**
- Platform Admin: Dropdown shows "All Companies" + individual companies
- User with 2+ companies: Dropdown shows only assigned companies
- User with 1 company: No dropdown needed, auto-filtered to that company
- User with 0 companies: Show "No companies assigned" message

---

## 3. Company/Location Management

### What is a Company?
A client business/location being tracked for analytics. These are your customers using the analytics platform.

### Company Data Fields
- Company name
- Physical address
- Phone number
- Status (Active or Inactive)
- GoHighLevel Location ID (unique identifier)
- GoHighLevel Location URL (for reference)

### Three Ways to Create Companies

**Method 1: Automatic Creation**
- GoHighLevel sends notification when new location is detected
- System automatically creates company record
- All fields populated from GoHighLevel data

**Method 2: Import via Location URL**
- User pastes GoHighLevel location URL
- System extracts location ID from URL
- System fetches location data from GoHighLevel
- User previews data before saving
- User confirms to create company

**Method 3: Manual Entry**
- User fills out form with all company details
- Traditional form submission

### Company Management Functions
- List all companies (filtered by user access)
- Search companies by name
- Filter by status (active/inactive)
- Edit company information
- Deactivate companies (soft delete)
- View company analytics

---

## 4. Data Table (NOT Contact Management)

### What is the "contacts" Table?
**IMPORTANT**: This is NOT a contact management system. This is a **DATA table** for analytics.

**What It Stores:**
- GoHighLevel Contact ID (reference back to GHL only - not for display)
- Company association (which client this data belongs to)
- Geographic data (for location-based reports)
- Initial campaign attribution (UTM parameters)
- Other metrics-relevant data points

**What It Does NOT Store:**
- We are NOT storing contact names, emails, phone numbers for management
- We are NOT building a CRM
- Contact information lives in GoHighLevel - we just reference it

### Purpose of This Table
- Enable geographic reports (where leads come from)
- Track initial attribution (first-touch campaign data)
- Link statistics events to specific leads
- Calculate metrics and analytics

### Data Fields (Exact Schema)

**Core Tracking Fields:**
- `contact_id` (text) - GoHighLevel Contact ID (reference only)
- `location_id` (varchar 30) - GHL Location ID
- `timestamp` (timestamp) - When this data was recorded
- `assignee` (varchar 50) - Who is assigned to this lead in GHL
- `state` (varchar 20) - Lead state/status in GHL
- `new_tag` (varchar 50) - Current tag
- `all_tags` (text) - All tags (full history)

**UTM Campaign Attribution:**
- `utm_source` (varchar 50) - Traffic source
- `utm_medium` (varchar 50) - Marketing medium
- `utm_campaign` (text) - Campaign name
- `utm_audience` (text) - Target audience
- `utm_ad` (text) - Specific ad
- `utm_leadform` (varchar 50) - Lead form identifier
- `utm_leadid` (varchar 50) - Lead ID from ad platform

**Note:** This table stores ANALYTICS DATA, not contact management info. All fields come from GoHighLevel for tracking and reporting purposes.

### Data Creation Rules

**When GHL Contact Created:**
- Capture contact_id for reference
- Capture geographic data (if available)
- Capture initial UTM attribution
- Store with "initial_" prefix
- NEVER update initial values

**Purpose:**
- Calculate "where leads come from" reports
- Track first-touch attribution
- Enable metrics calculations

---

## 5. Lead Lifecycle Tracking

### What Events Need Tracking?

The system tracks these lead lifecycle events:

1. **Lead Created** - Contact enters the system
2. **Responded** - Lead provides first response (replies, answers call, etc.)
3. **Won** - Lead converts to customer
4. **Lost** - Lead marked as lost/disqualified
5. **Showed** - Lead showed up for scheduled appointment
6. **No-Show** - Lead didn't show for scheduled appointment
7. **Canceled** - Lead canceled appointment

### Statistics Table = Running Log (CRITICAL RULE)

**NEVER UPDATE PREVIOUS RECORDS - ALWAYS CREATE NEW**

This is a **running log** of everything that happens:
- Every time a contact event occurs in GHL, create a NEW statistics record
- NEVER update existing statistics records
- If a contact is marked "won" twice, create TWO "won" records (they bought again)
- If tags change 10 times, you'll have 10 statistics records
- Reports query this log to calculate metrics
- The rest is just documentation of what happened on the GHL contact record

**Keep it VERY simple**: Statistics table = append-only event log

### Event Data to Capture

For each event, record:
- Which contact (GoHighLevel Contact ID)
- Which company/location (GoHighLevel Location ID)
- When it happened (timestamp)
- Current campaign attribution (source, medium, campaign, term, content)
- Current action tag (new_tag field)
- Full tag history (tags field)

### Tag System

**Current Tag (new_tag field):**
- Single field showing most recent action/status
- Example: "scheduled", "hot-lead", "follow-up-needed"

**Tag History (tags field):**
- Sent with every statistics update
- Keep it simple - no aggregation needed
- Use queries to analyze tag data
- Statistics table keeps updating with each event

**Rule**: Don't overcomplicate - let the database and queries handle analysis

### Multi-Touch Attribution

**Why Track Attribution Per Event?**
- Leads interact with multiple campaigns over time
- Need to track which campaigns influenced each stage
- Enables multi-touch attribution analysis

**Example:**
- Initial contact from Facebook campaign
- Later showed interest from email campaign
- Finally converted after Google Ads campaign
- Each event captures the campaign active at that time

---

## 6. Dashboard Analytics

### Top-Line Metrics (7 Cards)

Display these counts for selected timeframe:

1. **Total New Leads** - All new contacts created
2. **Responded** - Leads that provided first response
3. **Won** - Leads that converted to customers
4. **Lost** - Leads marked as lost
5. **Showed** - Leads that showed for appointments
6. **No-Showed** - Leads that missed appointments
7. **Canceled** - Leads that canceled appointments

### Percentage Metrics (6 Values)

Calculate these as percentages of total new leads:

1. **% Responded** = (Responded / Total New Leads) × 100
2. **% Won** = (Won / Total New Leads) × 100
3. **% Lost** = (Lost / Total New Leads) × 100
4. **% Showed** = (Showed / Total New Leads) × 100
5. **% No-Showed** = (No-Showed / Total New Leads) × 100
6. **% Canceled** = (Canceled / Total New Leads) × 100

**IMPORTANT RULE**:
- Denominator = Leads created in selected timeframe
- Numerator = Those leads that responded (anytime, not restricted to timeframe)
- Example: 234 leads created in January, 156 of them responded (could be Jan, Feb, or later) = 67% responded

### Time-Series Graphs (4 Charts)

**Chart 1: New Leads Per Day**
- X-axis: Dates in selected range
- Y-axis: Count of new leads created
- Chart type: Line graph

**Chart 2: Lost Leads Per Day**
- X-axis: Dates in selected range
- Y-axis: Count of leads lost
- Chart type: Line graph

**Chart 3: Won Leads Per Day**
- X-axis: Dates in selected range
- Y-axis: Count of leads won
- Chart type: Line graph

**Chart 4: Tags by Day of Week**
- X-axis: Days of week (Monday through Sunday)
- Y-axis: Count of events
- Grouped by tag
- Chart type: Bar chart

### Filtering Options

Users can filter dashboard by:

**Date Range:**
- Preset: Today
- Preset: Last 7 days
- Preset: Last 30 days
- Custom: User selects start and end date

**Tag Filter:**
- Dropdown of all available tags
- Filter all metrics by selected tag

**Company Filter:**
- Platform Admin: "All Companies" + individual companies
- Regular user with multiple companies: Dropdown of assigned companies
- Regular user with one company: No filter (auto-filtered)

### Metric Calculation Rules

**Important Business Rule:**
For percentage calculations, the denominator is always "Total New Leads in Selected Timeframe"

**Example:**
- Timeframe: Last 7 days
- 234 new leads created in last 7 days
- 156 of those leads responded (could be same timeframe or later)
- % Responded = (156 / 234) × 100 = 67%

**Lead Response Rule:**
A lead counts as "Responded" only if:
- Lead was created in the selected timeframe, AND
- Lead's first response also occurred in the selected timeframe

---

## 7. Message Tracking

### What is Message Tracking?

Display communication history between company and leads:
- SMS messages
- Emails
- Phone calls
- WhatsApp messages

### Message Data Fields

For each message, record:
- Which contact
- Which company/location
- Direction (inbound from lead, or outbound to lead)
- Message content/summary
- Message type (SMS, email, call, WhatsApp)
- When it occurred (timestamp)
- Unique message identifier from source system

### Message Integration Rules

**Important**: This system is READ-ONLY for messages
- Display message history only
- Do NOT send or receive messages in this system
- Actual messaging happens in external marketplace app
- This system receives message data via notifications
- User can click to open marketplace app for sending messages

### Message Viewing Functions

- View message timeline for a contact (chat-like interface)
- Filter messages by contact
- Filter messages by location
- Filter messages by date range
- Filter by message type (SMS, email, call, WhatsApp)
- Click to open marketplace app for composing/sending

---

## 8. GoHighLevel Integration

### Agency-Level Access Requirements

**What We Need:**
- Single connection that provides access to ALL sub-accounts/locations
- Eliminates need to connect each location individually
- Centralized management of access credentials

**How It Works:**
- Agency OAuth = access to ALL locations in GoHighLevel
- Organizations/companies have GHL location_id field
- As long as location_id exists in GHL, we can create the organization
- All contacts have location_id - must match organization's location_id
- Simple validation: Does this location_id exist in our companies table?
- If yes, record the data. If no, ignore or alert.

### OAuth Connection Management (Platform Admin Only)

**Platform Admin Can:**
- Initiate connection to GoHighLevel agency account
- View status of connection (active, expired, failed)
- Manually refresh the connection
- Revoke/disconnect the connection
- See when connection expires
- Receive alerts when connection fails

**Connection Data to Store:**
- Agency ID
- Access credentials (encrypted)
- Refresh credentials (encrypted)
- Expiration date/time
- Scope of access
- Connection status (active/inactive)
- Who created the connection
- When connection was last refreshed

### Automated Connection Management

**System Must:**
- Check connection status daily
- Automatically refresh before expiration
- Alert platform admin if refresh fails
- Never store unencrypted access credentials

### GoHighLevel Webhook Integration

**Contact Created Webhook:**
- Triggered when new contact is created in GoHighLevel
- Receives contact data + campaign attribution
- System creates contact record
- System creates first event (lead_created)

**Contact Updated Webhook:**
- Triggered when contact information changes in GoHighLevel
- Receives updated contact data
- System updates contact record
- If event occurred (responded, won, etc.), create new event record

### GoHighLevel API Calls

**When System Needs to Call GoHighLevel:**
- Importing company via location URL (fetch location data)
- Validating location access
- Verifying connection status
- Pulling contact information on demand

---

## 9. Mobile-First Experience

### Why Mobile-First?

Users need to check analytics on mobile devices frequently:
- Check campaign performance on-the-go
- Review leads during client meetings
- Quick status checks throughout the day

### Mobile Layout Requirements

**Portrait Mobile (Phone):**
- Metric cards in 3-3-1 grid (3 across, 3 across, 1 final)
- Percentage metrics in horizontal scrolling row
- Charts stacked vertically, full width
- Bottom navigation bar for primary actions

**Landscape Mobile (Phone Rotated):**
- Utilize wider screen
- Show more data per row
- Maintain touch-friendly targets

**Tablet:**
- Multi-column layouts
- Side navigation instead of bottom nav
- More data density

**Desktop:**
- Full dashboard in single view
- All 7 metrics visible without scrolling
- Side navigation
- Charts in grid layout

### Touch Interaction Requirements

**Minimum Touch Target Size:**
- All buttons, links, cards: 44x44 pixels minimum
- Adequate spacing between interactive elements

**Gesture Support:**
- Pull-down to refresh data
- Swipe to navigate between sections
- Swipe to dismiss modals/filters
- Pinch/zoom on charts
- Horizontal swipe on percentage metrics

### Mobile UI Patterns

**Cards vs. Tables:**
- Mobile: Use card layouts for lists
- Desktop: Use table layouts with more columns

**Filters on Mobile:**
- Sticky filter button at top
- Opens modal/drawer when tapped
- Easy to apply and dismiss

**Charts on Mobile:**
- Full-width charts
- Simplified view (fewer data points if needed)
- Touch-enabled pan and zoom
- Horizontal scroll if too wide

### Progressive Web App (PWA) Requirements

**Must Support:**
- Install on mobile home screen
- Works offline with cached data
- Shows data even without internet
- Syncs when connection restored
- Native app-like experience

**Nice to Have:**
- Push notifications for important events
- Background data sync
- Badge counts for new leads

---

## 10. Security & Data Protection

### Authentication Requirements

**Login System Must:**
- Require strong passwords (minimum length, complexity)
- Securely hash passwords (never store plain text)
- Issue session tokens for authenticated users
- Automatically expire sessions after inactivity
- Support "Remember Me" option (longer session)

### Role-Based Access Control

**System Must Enforce:**
- Users can only access assigned companies
- Platform admin can access all companies
- API endpoints validate user permissions
- Database queries filtered by user access
- Prevent unauthorized data access

### OAuth Credential Security

**Critical Security Rules:**
- NEVER store access credentials unencrypted
- Use strong encryption (industry standard)
- Store encryption key separately (not in database)
- Encrypt both access and refresh credentials
- Log all access to OAuth credentials

### Data Protection Best Practices

**System Must:**
- Use secure connections (HTTPS) in production
- Validate all user inputs
- Protect against injection attacks
- Sanitize data before display
- Store sensitive config in environment variables (not in code)

---

## 11. Campaign Attribution (UTM Parameters)

### Extended UTM Parameters (7 Total)

**Standard UTM Parameters:**

**utm_source** (varchar 50) - Where traffic came from
- Examples: facebook, google, newsletter, partner-site

**utm_medium** (varchar 50) - Type of marketing channel
- Examples: cpc (paid ads), email, social, referral

**utm_campaign** (text) - Specific campaign name
- Examples: spring-sale, product-launch-2024, black-friday

**Extended UTM Parameters (Additional Tracking):**

**utm_audience** (text) - Target audience segment
- Examples: homeowners-30-45, small-business-owners, enterprise-cto

**utm_ad** (text) - Specific ad creative/copy
- Examples: ad-variant-a, headline-test-1, video-testimonial

**utm_leadform** (varchar 50) - Lead form identifier
- Examples: contact-form-v2, webinar-registration, free-trial-signup

**utm_leadid** (varchar 50) - Unique lead ID from ad platform
- Examples: fb-lead-12345, gads-conversion-67890

### UTM Tracking Approach

**Simple Event-Based Tracking:**
- Each record in the data table captures UTM parameters at that moment
- No "initial_" prefix needed
- Statistics table = running log of all events with UTM data
- First record = first-touch attribution
- Subsequent records = multi-touch attribution
- Use queries to analyze first-touch vs. multi-touch

**Example Timeline:**
```
Event 1: Lead Created
  - utm_source: facebook
  - utm_campaign: spring-sale
  - utm_ad: video-testimonial

Event 2: Responded
  - utm_source: email
  - utm_campaign: follow-up-sequence

Event 3: Won
  - utm_source: google
  - utm_campaign: retargeting
  - utm_ad: conversion-focused
```

**Analysis:**
- First-touch: Facebook (first record)
- Multi-touch: Email + Google influenced conversion
- All data available via queries on statistics table

---

## 12. Data Import & Export

### Importing Companies

**Three Methods Required:**
1. Automatic via GoHighLevel webhook
2. Paste GoHighLevel location URL
3. Manual form entry

### Importing Contacts

**Primary Method:**
- Automatic via GoHighLevel webhooks
- Real-time as contacts created

**Future Enhancement:**
- Bulk import via CSV
- Initial data migration tool

### Exporting Data

**Must Support:**
- Export dashboard metrics to CSV
- Export filtered lead lists
- Export analytics reports
- Date range selection for exports

**Future Enhancements:**
- Scheduled email reports
- PDF report generation
- Integration with Google Sheets

---

## 13. User Workflows

### Platform Admin - Initial Setup Flow

1. Log in as platform administrator
2. Navigate to OAuth settings page
3. Click "Connect to GoHighLevel Agency"
4. Authorize access in GoHighLevel
5. Return to system
6. Verify connection status shows "Active"
7. View expiration date
8. System is now ready to receive data

### Admin - Adding a Company via URL

1. Navigate to Companies page
2. Click "Add Company" button
3. Select "Import from GoHighLevel URL"
4. Paste location URL from GoHighLevel
5. System fetches data and shows preview
6. Review company name, address, phone
7. Click "Confirm" to save
8. Company appears in company list
9. System begins receiving data for this location

### User - Daily Dashboard Check

1. Log in to system
2. Dashboard loads with default view (Last 7 days)
3. Review top-line metrics (new leads, responded, won, etc.)
4. Scroll to see percentage breakdowns
5. Review trend graphs (leads per day)
6. Change date range if needed
7. Filter by specific campaign/tag if needed
8. Switch company view if assigned to multiple companies

### Automated - New Lead Flow

1. New contact created in GoHighLevel with UTM parameters
2. GoHighLevel sends webhook notification
3. System receives contact data + UTM parameters
4. System creates contact record with initial UTM values
5. System creates first event record (lead_created)
6. Contact appears in dashboard new leads count
7. User sees updated metrics

### Automated - Lead Converts Flow

1. Lead status changes to "Won" in GoHighLevel
2. GoHighLevel sends webhook notification
3. System receives update with current UTM parameters
4. System creates new event record (won)
5. Dashboard "Won" metric increases
6. "% Won" percentage recalculates
7. "Won per day" chart updates

---

## 14. User Interface Requirements

### Dashboards Page (Main Interface)

**Navigation:**
- Dashboards dropdown/tabs to switch between different views
- Default: Overview Dashboard

**Overview Dashboard Must Display:**
- 7 metric cards (new leads, responded, won, lost, showed, no-showed, canceled)
- 6 percentage values
- 4 time-series charts
- Date range filter
- Tag filter
- Company filter (if applicable to user access)
- Refresh button

**For v1.0:**
- ONLY Overview Dashboard
- Other dashboard views in future phases

**Interactions:**
- Click metric card to see drill-down
- Click chart to see detail view
- Apply filters to update all metrics

### Settings Page

**User Settings:**
- Update email address
- Update password (via SMS verification through GHL)
  - User requests password change
  - System sends verification code via SMS (through GHL)
  - User enters code + new password
  - Password updated
- Default preferences (date range, dashboard view)
- Notification settings (future)

**Platform Admin Settings:**
- OAuth connection management
- User management (create, edit, assign to companies)
- Company management (create, edit, activate/deactivate)
- Company assignments (assign users to companies)
- System settings

### OAuth Management Page (Platform Admin Only)

**Must Display:**
- Connection status (Active/Inactive/Expired)
- Agency ID
- Connected date
- Expiration date
- Last refreshed date
- Scope of access

**Actions:**
- Connect Agency (if not connected)
- Refresh Connection (manual)
- Revoke Connection
- View Connection Logs

### User Management Page (Platform Admin Only)

**Must Display:**
- List of all users
- Search users
- Add User button

**For Each User:**
- Name
- Email
- Role
- Assigned companies count
- Status (active/inactive)
- Edit button

**User Edit Modal:**
- Change role
- Assign/unassign companies (multi-select)
- Activate/deactivate user
- Reset password (send email)

---

## 15. Business Rules Summary

### Lead Counting Rules

**Rule 1: Total New Leads**
- Count all contacts created within selected date range
- Filter by company if user has limited access
- Filter by tag if tag filter applied

**Rule 2: Responded Leads**
- Must be created in selected timeframe
- First response can occur anytime (not restricted to timeframe)
- Of the leads that came in during the timeframe, how many responded?
- Only count first response (not subsequent responses)

**Rule 3: Won/Lost/Showed/No-Showed/Canceled**
- Must be a new lead created in selected timeframe
- Event can occur anytime (even after timeframe ends)
- Example: Lead created Jan 1, converted Feb 1, still counts in "January" report

### UTM Attribution Rules

**Rule 1: Initial UTM Never Changes**
- Captured only on first contact creation
- Stored with "initial_" prefix
- Never updated, even if contact data changes

**Rule 2: Event UTM Captured Per Event**
- Each event records current UTM values
- Enables multi-touch attribution
- Can differ from initial UTM

### Access Control Rules

**Rule 1: Platform Admin Access**
- Can access all companies/locations
- No filtering applied
- Can view aggregate "All Companies" data

**Rule 2: Regular User Access**
- Can ONLY access assigned companies
- All queries filtered by assigned companies
- Cannot see unassigned company data
- API returns 403 Forbidden if accessing unauthorized company

**Rule 3: User Assignment**
- Users can be assigned to multiple companies
- User must be assigned to at least one company to see data
- Platform admin never needs assignment (has all access)

### OAuth Security Rules

**Rule 1: Encryption Required**
- All OAuth credentials must be encrypted before storage
- Use industry-standard encryption (AES-256 or equivalent)
- Encryption key stored separately (environment variable)

**Rule 2: Platform Admin Only**
- Only platform_admin role can manage OAuth connections
- Regular users cannot view or access OAuth settings
- API endpoints enforce role check

**Rule 3: Auto-Refresh**
- System must attempt auto-refresh before expiration
- If refresh fails, alert platform admin
- Allow manual refresh as backup

### Data Validation Rules

**Rule 1: Required Fields**
- Contact must have: name, company, GHL contact ID
- Company must have: name, GHL location ID
- Event must have: contact ID, location ID, event type, timestamp

**Rule 2: Unique Constraints**
- GHL Contact ID must be unique across all contacts
- GHL Location ID must be unique across all companies
- User email must be unique

**Rule 3: Referential Integrity**
- Contact must belong to valid company (location_id must match)
- Event must reference valid contact
- Message must reference valid contact

**Rule 4: Location ID Validation**
- When contact/event comes from GHL, verify location_id exists in companies table
- If location_id not found, either:
  - Auto-create company from GHL (if agency access allows), OR
  - Ignore the contact/event, OR
  - Alert admin to create company first
- Keep it simple: location_id is the key to everything

---

## 16. Performance Requirements

### Dashboard Load Time
- Initial dashboard load: Under 2 seconds
- Filter application: Under 1 second
- Chart rendering: Under 1 second

### Mobile Performance
- Touch response: Immediate (under 100ms)
- Smooth scrolling: 60 FPS
- Chart interactions: No lag

### Data Sync
- Webhook processing: Real-time (under 5 seconds)
- Dashboard data refresh: Under 3 seconds
- Offline mode sync: When connection restored

### Scalability Targets
- Support 100,000+ contacts
- Support 1,000+ companies
- Support 1,000,000+ events
- Support 100+ concurrent users

---

## 17. Future Enhancements (Not v1.0)

### Phase 2 Features
- **Drag-and-Drop Dashboard Builder** (PRIORITY)
  - Create new dashboards from UI
  - Drag-and-drop widgets/metrics
  - Custom filters per dashboard
  - Save custom dashboard configurations
- Geographic Dashboard (map view, leads by location using stored location data)
- Campaign Dashboard (UTM-focused analytics)
- Push notifications for new leads
- Scheduled email reports
- PDF report generation
- Bulk company import

### Phase 3 Features
- Custom metric builder
- Advanced attribution modeling
- Geo-targeting features (using stored location data + IP address)
- A/B test tracking
- Campaign ROI calculator
- Integration with ad platforms (Facebook Ads, Google Ads)

### Phase 4 Features
- White-label customization
- Multi-language support
- Custom branding per company
- Client portal (read-only access for customers)

---

## 18. Success Criteria

### Must-Have for v1.0 Launch

**Core Analytics:**
- ✅ Dashboard displays 7 key metrics
- ✅ Dashboard shows 6 percentage calculations
- ✅ Dashboard displays 4 time-series charts
- ✅ Filters work correctly (date, tag, company)

**User Management:**
- ✅ Three role system works (platform_admin, admin, user)
- ✅ Users can only access assigned companies
- ✅ Platform admin can manage OAuth connection

**Company Management:**
- ✅ Can create companies via location URL
- ✅ Can create companies manually
- ✅ Companies sync from GoHighLevel webhooks

**Contact & Event Tracking:**
- ✅ Contacts created from GoHighLevel webhooks
- ✅ Events tracked (lead_created, responded, won, lost, etc.)
- ✅ UTM attribution captured correctly (initial + per-event)

**Mobile Experience:**
- ✅ Dashboard fully functional on mobile
- ✅ Touch interactions work smoothly
- ✅ Responsive layout on all screen sizes

**Security:**
- ✅ OAuth credentials encrypted
- ✅ Role-based access enforced
- ✅ Secure authentication

### Nice-to-Have for v1.0

- Message tracking display
- PWA installation support
- Offline mode
- Export to CSV
- Bulk operations

---

## 19. Decisions Made ✅

### Business Logic - RESOLVED

**✅ Q1: Lead Response Timeframe**
- DECISION: Count responded leads if created in timeframe, regardless of when they respond
- Example: 234 leads created in January → 156 responded (anytime) = 67% responded
- Same rule applies to Won, Lost, Showed, No-Showed, Canceled

**✅ Q2: Tag System**
- DECISION: Keep it simple
- new_tag = single field (current tag)
- tags = sent every time, no aggregation
- Use queries to dig deeper into tag data
- Statistics table keeps updating

### Integration - RESOLVED

**✅ Q3: Marketplace App**
- DECISION: We are building the marketplace app
- Full control over webhook format and authentication
- Will define webhook contract between apps

**❓ Q4: GoHighLevel Webhook Security**
- QUESTION CLARIFICATION NEEDED:
  - When GoHighLevel sends webhooks to our system, how do we verify they're legitimate?
  - Do they send a signature or secret token we can validate?
  - Or should we just validate the data structure?

### User Experience - RESOLVED

**✅ Q5: Default Dashboard View**
- DECISION: Default date range is configurable at the company level
- Each company can set their preferred default (Today, Last 7 days, Last 30 days, etc.)

**✅ Q6: Company Switching**
- DECISION: Remember user's last selected company
- ONLY if they have more than one company assigned
- If only one company, no need to remember (always the same)

### Still Need Answers

**✅ Q7: Location Access Control**
- DECISION: Agency OAuth = access to all locations
- As we add organizations, they get assigned a GHL location_id
- System validates: Does contact's location_id match an organization in our database?
- If yes, process. If no, ignore.
- Very simple validation

**✅ Q8: Mobile Navigation - RESOLVED**
- DECISION: **Dashboards | Settings** (that's it - keep it simple)
- Dashboards = Multiple dashboard views
  - Default: Overview dashboard (7 metrics, charts)
  - Future: Geographic dashboard, Campaign dashboard, etc.
- Settings = User preferences, company assignments, notifications
- NO contacts, NO reports (dashboards cover this), NO messages (maybe notifications later)

**✅ Q9: Event Multiplicity - RESOLVED**
- DECISION: Statistics table = running log (append-only)
- NEVER update previous records
- ALWAYS create new record for each event
- Example: Lead marked "won" on Jan 1, then "won" again Jan 5 = TWO "won" records
- Reason: They may have purchased a new product
- Keep it VERY simple: Just record every instance

---

## 20. Document Change Log

**2025-10-22 - Initial Creation**
- Extracted requirements from PROJECT_PLAN.md, REVIEW_DOCUMENT.md, ACCESS_CONTROL.md, METRICS_UPDATE.md
- Removed all technical implementation details
- Focused on features, functions, and business rules
- Organized by feature area
- Added business rule summaries
- Added success criteria

**2025-10-22 - Update 1: Key Decisions**
- ✅ Lead response counting: Count if created in timeframe, responded anytime
- ✅ Tag system: Keep simple, no aggregation, use queries
- ✅ Statistics table: Append-only running log, NEVER update
- ✅ Event multiplicity: Create new record every time (can have multiple "won" events)
- ✅ Agency OAuth: Access all locations, validate by location_id
- ✅ Default dashboard: Configurable per company
- ✅ Company selection: Remember last selected if user has 2+
- ✅ Marketplace app: Building it ourselves
- ✅ Mobile navigation: Dashboards | Settings (simple, focused on analytics)

**2025-10-22 - Update 2: Critical Clarifications**
- ✅ This is MARKETING ANALYTICS, not a CRM
- ✅ "contacts" table = DATA table for analytics (geographic, UTM data)
- ✅ NOT storing contact management info (names, emails, phones)
- ✅ Contact ID = reference back to GHL only
- ✅ Companies = CLIENTS using the analytics platform
- ✅ Users = People who access analytics for their assigned companies
- ✅ Navigation: Dashboards (multiple views) + Settings ONLY
- ✅ NO contacts page, NO messages page, NO reports page (dashboards cover it)

**2025-10-22 - Update 3: Final Details**
- ✅ v1.0 = Overview Dashboard ONLY (other dashboards in future)
- ✅ Data table includes: company_name (from GHL), location data, IP address
- ✅ Settings: Email/password update with SMS verification via GHL
- ✅ Phase 2 Priority: Drag-and-drop dashboard builder with custom filters
- ✅ Keep location data for future geo-targeting features

**2025-10-22 - Update 4: Exact Data Schema**
- ✅ Data table schema defined with exact field types
- ✅ Extended UTM tracking: 7 parameters (source, medium, campaign, audience, ad, leadform, leadid)
- ✅ Additional fields: assignee, state, new_tag, all_tags
- ✅ Simple event-based tracking (no initial_ prefix, use queries for first-touch)

**STATUS**: Requirements 100% FINAL - Schema defined - Ready for Attack Kit implementation

---

**Next Step**: Answer mobile nav question, then use Attack Kit framework to determine HOW to implement these requirements.
