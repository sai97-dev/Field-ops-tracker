# Field Ops Tracker — API Reference

Base URL: `http://localhost:5000/api`

All protected routes require: `Authorization: Bearer <accessToken>`

---

## Auth

### POST /auth/login
```json
{ "email": "agent@company.com", "password": "••••••••" }
```
Returns `accessToken`, `refreshToken`, `user`.

### POST /auth/refresh
```json
{ "refreshToken": "..." }
```
Returns new `accessToken` and `refreshToken`.

### POST /auth/logout
Invalidates the refresh token.

### GET /auth/me
Returns the authenticated user's profile.

---

## Visits

### POST /visits/check-in
**Roles:** agent, manager
```json
{
  "storeId": "uuid",
  "latitude": 33.0198,
  "longitude": -96.6989,
  "notes": "Display looks good"
}
```
Returns `visit` object. Fails with `400` if GPS is outside store radius.

### PUT /visits/:visitId/check-out
**Roles:** agent, manager
```json
{ "latitude": 33.0201, "longitude": -96.6991, "notes": "Completed all tasks" }
```

### GET /visits
**Query params:** `status`, `storeId`, `agentId`, `startDate`, `endDate`, `page`, `limit`

### GET /visits/:id
Returns visit with photos and tasks.

---

## Tasks

### GET /tasks
**Query params:** `visitId`, `status`, `page`, `limit`

### POST /tasks
```json
{ "visitId": "uuid", "title": "Check end cap display", "description": "...", "priority": "high" }
```

### PATCH /tasks/:taskId/status
```json
{ "status": "completed", "completionNotes": "Display restocked" }
```
Valid statuses: `pending`, `in_progress`, `completed`, `skipped`

---

## Stores

### GET /stores
**Query params:** `search`, `page`, `limit`

### GET /stores/:id

### POST /stores
**Roles:** admin, manager
```json
{
  "name": "Walmart Plano #1234",
  "address": "3100 Independence Pkwy",
  "city": "Plano",
  "state": "TX",
  "latitude": 33.0198,
  "longitude": -96.6989,
  "allowedRadiusMeters": 150,
  "region": "Southwest"
}
```

---

## Uploads

### POST /uploads/visits/:visitId/photos
**Content-Type:** `multipart/form-data`  
**Fields:** `photo` (file), `caption`, `shelfSection`

---

## Dashboard

**Roles:** admin, manager only

### GET /dashboard/overview
Returns active visits, today's count, task stats, top stores, agent activity.

### GET /dashboard/trend
**Query params:** `days` (default 30)

### GET /dashboard/compliance
**Query params:** `startDate`, `endDate`
Returns per-agent completion rates and average visit durations.
