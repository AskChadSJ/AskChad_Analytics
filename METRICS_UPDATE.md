# Dashboard Top-Line Metrics Update

## Updated: 7 Top-Line Metrics (instead of 4)

### Current Display (Updated)

**Top-Line Metrics - 7 Key Numbers**

Each metric card shows the actual count for the selected timeframe:

1. **Total New Leads** = 234
   - All new leads created in timeframe

2. **Responded** = 156
   - Number of leads that received first response
   - Calculates: % Responded = (156 / 234) × 100 = 67%

3. **Won** = 89
   - Number of leads converted/won
   - Calculates: % Won = (89 / 234) × 100 = 38%

4. **Lost** = 12
   - Number of leads marked as lost
   - Calculates: % Lost = (12 / 234) × 100 = 5%

5. **Showed** = 145
   - Number of leads that showed up for appointments
   - Calculates: % Showed = (145 / 234) × 100 = 62%

6. **No-Showed** = 18
   - Number of leads that didn't show for appointments
   - Calculates: % No-Showed = (18 / 234) × 100 = 8%

7. **Canceled** = 23
   - Number of leads that canceled
   - Calculates: % Canceled = (23 / 234) × 100 = 10%

---

## Mobile Layout (Updated)

```
┌─────────────────────────────────┐
│  📊 Dashboard              ☰    │
├─────────────────────────────────┤
│ [Filter] 📅 Last 7 days         │
├─────────────────────────────────┤
│ ┌──────────┬──────────┬────────┐│
│ │   234    │   156    │   89   ││ ← 3 across
│ │New Leads │Responded │  Won   ││
│ └──────────┴──────────┴────────┘│
│ ┌──────────┬──────────┬────────┐│
│ │    12    │   145    │   18   ││ ← 3 across
│ │  Lost    │ Showed   │No-Show ││
│ └──────────┴──────────┴────────┘│
│ ┌──────────┐                    │
│ │    23    │                    │ ← 1 final
│ │ Canceled │                    │
│ └──────────┘                    │
├─────────────────────────────────┤
│ ━━ Percentages ━━━━━━━━━━━━━▶ │ ← Horizontal scroll
│ 67% 38% 5% 62% 8% 10%          │
├─────────────────────────────────┤
│ [Charts below...]                │
└─────────────────────────────────┘
```

---

## SQL Queries for Each Metric

```javascript
// 1. Total New Leads
SELECT COUNT(*) as total_new_leads
FROM contacts
WHERE created_at >= start_date
  AND created_at <= end_date

// 2. Responded
SELECT COUNT(DISTINCT s.ghl_contact_id) as responded
FROM statistics s
JOIN contacts c ON c.ghl_contact_id = s.ghl_contact_id
WHERE c.created_at >= start_date
  AND c.created_at <= end_date
  AND s.event_type = 'responded'

// 3. Won  
SELECT COUNT(DISTINCT s.ghl_contact_id) as won
FROM statistics s
JOIN contacts c ON c.ghl_contact_id = s.ghl_contact_id
WHERE c.created_at >= start_date
  AND c.created_at <= end_date
  AND s.event_type = 'won'

// 4. Lost
SELECT COUNT(DISTINCT s.ghl_contact_id) as lost
FROM statistics s
JOIN contacts c ON c.ghl_contact_id = s.ghl_contact_id
WHERE c.created_at >= start_date
  AND c.created_at <= end_date
  AND s.event_type = 'lost'

// 5. Showed
SELECT COUNT(DISTINCT s.ghl_contact_id) as showed
FROM statistics s
JOIN contacts c ON c.ghl_contact_id = s.ghl_contact_id
WHERE c.created_at >= start_date
  AND c.created_at <= end_date
  AND s.event_type = 'showed'

// 6. No-Showed
SELECT COUNT(DISTINCT s.ghl_contact_id) as no_showed
FROM statistics s
JOIN contacts c ON c.ghl_contact_id = s.ghl_contact_id
WHERE c.created_at >= start_date
  AND c.created_at <= end_date
  AND s.event_type = 'no_show'

// 7. Canceled
SELECT COUNT(DISTINCT s.ghl_contact_id) as canceled
FROM statistics s
JOIN contacts c ON c.ghl_contact_id = s.ghl_contact_id
WHERE c.created_at >= start_date
  AND c.created_at <= end_date
  AND s.event_type = 'canceled'
```

---

## Implementation Notes

- All 7 metrics are displayed as card/tile components
- Mobile: 3-3-1 grid (3 across, 3 across, 1 remaining)
- Tablet/Desktop: 4-3 or 7 across depending on screen size
- Each card is tappable/clickable for drill-down details
- Percentages row displays beneath metric cards
- All percentages calculated from Total New Leads denominator

