# Field Ops Tracker

A full-stack field operations management platform for enterprise merchandising teams. Enables store visit tracking, task management, GPS check-in validation, and shelf photo uploads — with a React dashboard for operational monitoring.

## Tech Stack

**Backend:** Node.js, Express.js, PostgreSQL, Redis, JWT, Azure Blob Storage  
**Frontend:** React.js, React Hooks, Redux Toolkit, Axios, CSS Modules  
**DevOps:** Docker, Docker Compose, GitHub Actions CI/CD  
**Auth:** OAuth 2.0 / OpenID Connect, Role-Based Access Control  

## Features

- 📍 GPS-validated store check-in / check-out
- 📋 Task assignment and completion tracking
- 🖼️ Shelf photo upload with Azure Blob Storage
- 📊 Real-time operational dashboard
- 🔐 Secure auth with RBAC (admin, manager, field agent)
- 🔄 Offline data sync with retry queue
- 📈 Pagination, filtering, and audit logging

## Project Structure

```
field-ops-tracker/
├── backend/
│   ├── src/
│   │   ├── controllers/     # Route handler logic
│   │   ├── routes/          # Express route definitions
│   │   ├── middleware/       # Auth, error handling, validation
│   │   ├── models/          # DB schema definitions
│   │   ├── services/        # Business logic layer
│   │   └── utils/           # Helpers (logger, pagination, etc.)
│   ├── config/              # DB, Redis, Azure config
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # Page-level components
│   │   ├── hooks/           # Custom React hooks
│   │   ├── services/        # API client layer
│   │   └── utils/           # Frontend helpers
│   └── public/
├── docs/
│   └── api.md               # API reference
├── docker-compose.yml
└── .github/workflows/       # CI/CD pipelines
```

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Redis 7+
- Docker & Docker Compose (optional)

### Local Setup

```bash
# Clone the repo
git clone https://github.com/yourusername/field-ops-tracker.git
cd field-ops-tracker

# Backend setup
cd backend
npm install
cp .env.example .env   # fill in your values
npm run migrate
npm run dev

# Frontend setup (new terminal)
cd ../frontend
npm install
npm start
```

### Docker Setup

```bash
docker-compose up --build
```

App runs at `http://localhost:3000`, API at `http://localhost:5000`.

## Environment Variables

See `backend/.env.example` for required variables including:
- `DATABASE_URL` — PostgreSQL connection string
- `REDIS_URL` — Redis connection string
- `JWT_SECRET` — JWT signing secret
- `AZURE_STORAGE_CONNECTION_STRING` — Azure Blob Storage
- `OAUTH_CLIENT_ID` / `OAUTH_CLIENT_SECRET` — OAuth provider credentials

## API Reference

See [docs/api.md](docs/api.md) for full endpoint documentation.

## License

MIT
