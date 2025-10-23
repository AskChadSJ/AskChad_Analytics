# AskChad Analytics - Project Constitution

**Created**: 2025-10-22
**Purpose**: Define core principles, standards, and rules for AskChad Analytics

---

## 1. Core Principles

### Start Simple, Scale Smart
- Build for current needs, not hypothetical future
- MVP first, enhancements in phases
- Mobile-first: if it works on mobile, it works everywhere

### Data Integrity Above All
- **NEVER** update data_analytics records (append-only)
- **NEVER** store unencrypted OAuth tokens
- **ALWAYS** validate location_id exists before inserting data

### Marketing Analytics, NOT CRM
- We track and analyze, not manage contacts
- Contact data lives in GHL, we reference it
- Focus on metrics, attribution, and insights

---

## 2. Technical Standards

### Database Rules
1. **Append-Only Analytics**
   - data_analytics table = immutable event log
   - NO UPDATE statements allowed
   - Create new record for each event

2. **Access Control**
   - platform_admin: No filtering (see all)
   - company_admin/user: Filter by users_companies assignments
   - Validate access BEFORE every query

3. **Data Validation**
   - Verify location_id exists in companies table
   - Validate user has company access before insert/query
   - Use transactions for multi-table operations

### Security Minimums
1. **Authentication**
   - JWT tokens with bcrypt password hashing (cost factor 12)
   - Session expiration after inactivity
   - SMS verification for password changes (via GHL)

2. **OAuth Security**
   - AES-256-GCM encryption for all OAuth tokens
   - Encryption keys in environment variables (NEVER in database)
   - Auto-refresh tokens before expiration
   - Platform admin only can manage OAuth

3. **Data Protection**
   - HTTPS only in production
   - Input validation and sanitization on all endpoints
   - SQL injection protection via ORM
   - Environment variables for all sensitive config

### API Design
1. **Mobile-Optimized Responses**
   - Minimal payload sizes
   - Paginate list endpoints
   - Include only necessary fields

2. **RESTful Conventions**
   - GET for reads
   - POST for creates
   - PUT for updates (where allowed)
   - DELETE for soft deletes only

3. **Error Handling**
   - Consistent error response format
   - HTTP status codes used correctly
   - User-friendly error messages
   - Detailed logs for debugging

---

## 3. Performance Baselines

### Dashboard Metrics
- Initial load: < 2 seconds
- Filter application: < 1 second
- Chart rendering: < 1 second
- Mobile touch response: < 100ms

### API Response Times
- Read operations: < 200ms (p95)
- Write operations: < 500ms (p95)
- Complex aggregations: < 1 second

### Database Performance
- Query execution: < 100ms (p95)
- Index all foreign keys
- Index all date/timestamp fields used in WHERE clauses
- Index event_type for filtering

### Scalability Targets
- Support 100,000+ unique contacts
- Support 1,000+ companies
- Support 1,000,000+ analytics events
- Support 100+ concurrent users

---

## 4. Mobile-First Requirements

### Design Priorities
1. **Touch-First Interactions**
   - Minimum touch target: 44x44 pixels
   - Adequate spacing between interactive elements
   - Swipe gestures for navigation

2. **Responsive Layouts**
   - Mobile portrait (default)
   - Mobile landscape
   - Tablet
   - Desktop

3. **Performance on Mobile**
   - Works on 3G networks
   - Minimal JavaScript bundle
   - Lazy load images and charts
   - Service worker for offline support

---

## 5. Testing Standards

### What to Test
1. **Critical Paths** (Must Test)
   - User authentication and authorization
   - Dashboard metric calculations
   - Data insert from GHL webhooks
   - Access control (company filtering)

2. **Important Paths** (Should Test)
   - OAuth token refresh
   - Company creation
   - User-company assignment
   - Dashboard filters

3. **Nice to Have** (Can Test Later)
   - Edge cases
   - Error recovery
   - Performance under load

### Test Types
- **E2E Tests**: Critical user workflows (Playwright)
- **API Tests**: Endpoint functionality (Jest + Supertest)
- **Unit Tests**: Complex business logic only

---

## 6. Development Workflow

### Git Commit Standards
- `feat:` New feature
- `fix:` Bug fix
- `refactor:` Code refactoring
- `test:` Adding tests
- `docs:` Documentation only
- `chore:` Maintenance tasks

### Branch Strategy
- `main` - Production-ready code
- `develop` - Integration branch
- `feature/*` - New features
- `fix/*` - Bug fixes

### Code Review
- All code reviewed before merge
- Focus on logic, security, and performance
- Style consistency (linter handles formatting)

---

## 7. Deployment Standards

### Environments
1. **Development** - Local machine
2. **Staging** - Pre-production testing
3. **Production** - Live system

### Pre-Deployment Checklist
- [ ] All tests passing
- [ ] Database migrations tested
- [ ] Environment variables configured
- [ ] OAuth credentials valid
- [ ] Webhook URLs updated

### Rollback Plan
- Database migrations reversible
- Previous version tagged in git
- Quick rollback procedure documented

---

## 8. Data Rules

### UTM Attribution
- Track 6 UTM parameters:
  - utm_source, utm_medium, utm_campaign
  - utm_audience, utm_ad, utm_leadform
- Capture with each event
- First record = first-touch attribution
- All records = multi-touch attribution

### Event Types (7 Total)
1. `lead_created` - New lead
2. `responded` - First response
3. `won` - Converted (can have multiple)
4. `lost` - Marked as lost
5. `showed` - Showed for appointment
6. `no_show` - Didn't show
7. `canceled` - Canceled appointment

### Company Status (4 States)
1. `active` - Actively tracking
2. `suspended` - Temporarily suspended
3. `inactive` - Not tracking
4. `cancelled` - Account cancelled

---

## 9. User Roles & Permissions

### platform_admin
- **Can**: Everything
- **Access**: All companies
- **Special**: Manage OAuth connections

### company_admin
- **Can**: Create/edit data for assigned companies
- **Access**: Only assigned companies
- **Cannot**: Manage OAuth, access unassigned companies

### user
- **Can**: View analytics for assigned companies
- **Access**: Only assigned companies (read-only)
- **Cannot**: Create/edit data, manage OAuth

---

## 10. Code Quality Standards

### Naming Conventions
- **Tables**: Lowercase with underscores (users_companies)
- **Fields**: Lowercase with underscores (ghl_contact_id)
- **Variables**: camelCase (contactId)
- **Constants**: UPPER_CASE (MAX_RETRIES)
- **Components**: PascalCase (DashboardMetrics)

### Comment When
- Complex business logic
- Non-obvious workarounds
- Security-critical code
- Performance optimizations

### Don't Comment When
- Code is self-explanatory
- Duplicating what code says
- Outdated comments (remove instead)

---

## 11. Dependencies Philosophy

### Core Dependencies Only
- Start with minimal dependencies
- Prefer standard library when possible
- Audit dependencies before adding
- Update dependencies regularly

### Backend Stack
- Node.js + TypeScript
- PostgreSQL database
- Prisma ORM
- Express framework
- JWT for auth

### Frontend Stack
- React + TypeScript
- Tailwind CSS
- shadcn/ui components
- React Query for data fetching
- Recharts for visualization

### Testing Stack
- Playwright (E2E)
- Jest (API/Unit)
- Supertest (API testing)

---

## 12. Documentation Requirements

### Must Document
- API endpoints (request/response format)
- Database schema changes
- Environment variable changes
- Deployment procedures
- Breaking changes

### Should Document
- Complex business logic
- Security decisions
- Performance optimizations
- Architecture decisions

### Don't Document
- Obvious code functionality
- Temporary code
- Work-in-progress features

---

## 13. Error Handling Philosophy

### User-Facing Errors
- Clear, actionable messages
- Avoid technical jargon
- Suggest next steps
- Log detailed error for debugging

### System Errors
- Detailed logs
- Include context (user, action, data)
- Alert on critical errors
- Retry transient failures

### Data Errors
- Validate before insert
- Graceful degradation
- Never lose incoming data
- Queue for manual review if invalid

---

## 14. Monitoring & Observability

### Metrics to Track
- Dashboard load times
- API response times
- Database query performance
- Error rates
- Active users
- Data ingestion rate (events/hour)

### Alerts
- OAuth token refresh failures
- Database connection failures
- High error rates (> 5%)
- Slow queries (> 1 second)

---

## 15. Future-Proofing

### Phase 2 Priority
- Drag-and-drop dashboard builder
- Custom filters per dashboard
- Additional dashboard views

### Phase 3 Features
- Geographic dashboard
- Advanced attribution modeling
- Geo-targeting features

### Never Compromise On
- Data integrity (append-only)
- Security (encryption, auth)
- Mobile-first approach
- Access control

---

**This constitution guides all technical decisions. When in doubt, refer back to these principles.**

**Last Updated**: 2025-10-22
**Status**: Living document (update as project evolves)
