# AskChad Analytics - Multi-Company Access Control

**Document Created**: 2025-10-22
**Purpose**: Define company-level access control and user assignments

---

## Overview

AskChad Analytics implements granular access control that restricts data visibility based on user roles and company assignments. Users can be assigned to multiple companies and switch between them when viewing analytics.

---

## Database Schema

### user_companies Table (Many-to-Many Junction)

```sql
CREATE TABLE user_companies (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, company_id)
);

CREATE INDEX idx_user_companies_user ON user_companies(user_id);
CREATE INDEX idx_user_companies_company ON user_companies(company_id);
```

**Purpose**: Links users to one or more companies/locations they have access to.

---

## Access Control Matrix

| User Role | Company Access | Company Filter Visible? | Can See All Companies? |
|-----------|----------------|------------------------|------------------------|
| **Platform Admin** | All companies (unrestricted) | Yes - shows all companies + "All" option | Yes |
| **Admin (2+ companies)** | Only assigned companies | Yes - shows assigned companies only | No |
| **Admin (1 company)** | Single assigned company | No - company name displayed | No |
| **User (2+ companies)** | Only assigned companies | Yes - shows assigned companies only | No |
| **User (1 company)** | Single assigned company | No - company name displayed | No |

---

## User Scenarios

### Scenario 1: Platform Admin
**Role**: platform_admin
**Companies Assigned**: N/A (access to all)

**Dashboard Behavior**:
- Sees data from ALL companies by default
- Company filter dropdown shows: "All Companies", "Company A", "Company B", "Company C", etc.
- Can select "All Companies" to see aggregate data across all locations
- Can select individual company to drill down

**Use Case**: Agency owner wants to see overall performance across all locations, then drill into specific locations.

---

### Scenario 2: User with Multiple Companies
**Role**: admin or user
**Companies Assigned**: Company A, Company B

**Dashboard Behavior**:
- Default view shows data from Company A (first assigned company)
- Company filter dropdown shows: "Company A", "Company B"
- Can switch between companies to view their respective data
- Cannot see data from Company C (not assigned)
- No "All Companies" option

**Use Case**: Sales manager oversees two locations and needs to switch between them to monitor performance.

---

### Scenario 3: User with Single Company
**Role**: admin or user
**Companies Assigned**: Company A

**Dashboard Behavior**:
- Always shows data from Company A only
- Company filter dropdown is HIDDEN
- Company name displayed as label (e.g., "Viewing: Company A")
- Cannot access any other company data

**Use Case**: Location-specific staff member only needs to see their own location's data.

---

### Scenario 4: User with No Companies Assigned
**Role**: admin or user
**Companies Assigned**: None

**Dashboard Behavior**:
- Shows "No companies assigned" message
- No data visible
- Contact administrator to assign companies

**Use Case**: New user account created but not yet configured.

---

## API Implementation

### Middleware: Company Access Control

```javascript
// middleware/companyAccess.middleware.js

async function filterByCompanyAccess(req, res, next) {
  const userId = req.user.id;
  const userRole = req.user.role;

  // Platform admins see everything
  if (userRole === 'platform_admin') {
    req.accessibleCompanyIds = 'ALL';
    return next();
  }

  // Get user's assigned companies
  const userCompanies = await db.user_companies.findAll({
    where: { user_id: userId },
    attributes: ['company_id']
  });

  req.accessibleCompanyIds = userCompanies.map(uc => uc.company_id);

  // If no companies assigned, return empty array
  if (req.accessibleCompanyIds.length === 0) {
    return res.status(403).json({
      error: 'No companies assigned to this user'
    });
  }

  next();
}
```

### Analytics Query Example

```javascript
// Get dashboard metrics with company filtering
async function getDashboardMetrics(req, res) {
  const { start_date, end_date, company_id } = req.query;
  const accessibleCompanyIds = req.accessibleCompanyIds;

  let companyFilter = {};

  if (accessibleCompanyIds === 'ALL') {
    // Platform admin - can filter by specific company or see all
    if (company_id && company_id !== 'all') {
      companyFilter = { company_id: company_id };
    }
    // else: no filter, show all companies
  } else {
    // Regular user - must filter by accessible companies
    if (company_id) {
      // Verify user has access to requested company
      if (!accessibleCompanyIds.includes(company_id)) {
        return res.status(403).json({ error: 'Access denied to this company' });
      }
      companyFilter = { company_id: company_id };
    } else {
      // No specific company requested, filter by all accessible
      companyFilter = { company_id: { $in: accessibleCompanyIds } };
    }
  }

  // Apply company filter to queries
  const metrics = await calculateMetrics({
    ...companyFilter,
    start_date,
    end_date
  });

  res.json(metrics);
}
```

---

## Frontend Implementation

### Company Selector Component

```typescript
// components/CompanySelector.tsx

interface CompanySelectorProps {
  userRole: 'platform_admin' | 'admin' | 'user';
  assignedCompanies: Company[];
  selectedCompanyId: string | null;
  onCompanyChange: (companyId: string) => void;
}

export function CompanySelector({
  userRole,
  assignedCompanies,
  selectedCompanyId,
  onCompanyChange
}: CompanySelectorProps) {

  // Don't show selector if user has only one company
  if (userRole !== 'platform_admin' && assignedCompanies.length === 1) {
    return (
      <div className="company-label">
        Viewing: {assignedCompanies[0].name}
      </div>
    );
  }

  return (
    <select
      value={selectedCompanyId || ''}
      onChange={(e) => onCompanyChange(e.target.value)}
      className="company-dropdown"
    >
      {userRole === 'platform_admin' && (
        <option value="all">All Companies</option>
      )}

      {assignedCompanies.map(company => (
        <option key={company.id} value={company.id}>
          {company.name}
        </option>
      ))}
    </select>
  );
}
```

---

## User Management (Platform Admin Only)

### Assign User to Companies

**Endpoint**: `POST /api/users/{userId}/companies`

**Request Body**:
```json
{
  "company_ids": ["company-uuid-1", "company-uuid-2"]
}
```

**Response**:
```json
{
  "success": true,
  "user_id": "user-uuid",
  "assigned_companies": [
    { "id": "company-uuid-1", "name": "Company A" },
    { "id": "company-uuid-2", "name": "Company B" }
  ]
}
```

### Remove User from Company

**Endpoint**: `DELETE /api/users/{userId}/companies/{companyId}`

**Response**:
```json
{
  "success": true,
  "message": "User removed from company"
}
```

### Get User's Assigned Companies

**Endpoint**: `GET /api/users/{userId}/companies`

**Response**:
```json
{
  "companies": [
    {
      "id": "company-uuid-1",
      "name": "Company A",
      "ghl_location_id": "loc_123",
      "assigned_at": "2025-10-20T10:30:00Z"
    }
  ]
}
```

---

## UI/UX Flow

### Login Flow

1. User logs in
2. System checks user role and assigned companies
3. **If platform_admin**: Load dashboard with all companies
4. **If regular user with 1 company**: Load dashboard filtered to that company
5. **If regular user with 2+ companies**: Load dashboard filtered to first assigned company, show company selector

### Company Switching

1. User selects different company from dropdown
2. Frontend stores selection in local state (and optionally localStorage)
3. All dashboard API calls include `company_id` query parameter
4. Charts and metrics refresh with new company's data
5. URL updates: `/dashboard?company=company-uuid-2`

### Company Indicator

Always show current context:
- Mobile: Company name in sticky header or below filter button
- Desktop: Company name in top navigation bar

---

## Security Considerations

### Prevent Unauthorized Access

1. **API Level**: All endpoints check `req.accessibleCompanyIds`
2. **Query Level**: SQL queries automatically filtered by company_id
3. **Row Level Security** (optional): PostgreSQL RLS policies for defense-in-depth
4. **Audit Logging**: Log all cross-company access attempts

### Example Security Check

```javascript
// Before returning any data
function validateCompanyAccess(userId, companyId) {
  if (user.role === 'platform_admin') return true;

  const hasAccess = await db.user_companies.exists({
    where: {
      user_id: userId,
      company_id: companyId
    }
  });

  if (!hasAccess) {
    logger.warn('Unauthorized company access attempt', {
      user_id: userId,
      company_id: companyId,
      timestamp: new Date()
    });
    throw new ForbiddenError('Access denied');
  }

  return true;
}
```

---

## Implementation Checklist

- [ ] Create `user_companies` table with proper indexes
- [ ] Add company access middleware to all protected routes
- [ ] Update all analytics queries to respect company filtering
- [ ] Build CompanySelector component with conditional rendering
- [ ] Create user-company assignment API endpoints (platform_admin only)
- [ ] Add company context to JWT token or session
- [ ] Update frontend to store selected company in state
- [ ] Add company indicator to dashboard header
- [ ] Implement security validation on all endpoints
- [ ] Add audit logging for cross-company access attempts
- [ ] Test with multiple user scenarios
- [ ] Document company assignment process for admins

---

## Testing Scenarios

### Test 1: Platform Admin Access
- Login as platform_admin
- Verify "All Companies" option visible
- Select "All Companies" → should see aggregate data
- Select specific company → should see that company's data only
- Verify can access any company

### Test 2: Multi-Company User
- Login as user assigned to Company A and Company B
- Verify company dropdown shows only A and B
- Switch to Company A → verify only Company A data visible
- Switch to Company B → verify only Company B data visible
- Try to access Company C via API → should return 403 Forbidden

### Test 3: Single-Company User
- Login as user assigned to only Company A
- Verify no company dropdown (just company name label)
- Verify all data is from Company A only
- Try to access Company B via API → should return 403 Forbidden

### Test 4: Unassigned User
- Login as user with no company assignments
- Should see "No companies assigned" message
- Should not see any data
- Platform admin assigns company → user refreshes → sees data

---

## Summary

This multi-company access control system provides:

✅ **Security**: Users can only access data from assigned companies
✅ **Flexibility**: Users can be assigned to multiple companies
✅ **Usability**: Easy switching between companies for multi-location users
✅ **Clarity**: Single-company users see focused data without clutter
✅ **Admin Control**: Platform admins maintain full visibility and control

The system balances security, usability, and flexibility to meet the needs of agency-level management and location-specific staff.
