# Shrimp Farm

Pond operations, finance, and investor tracking. React frontend with a Node.js/MySQL API.

## Requirements

- Node.js 18+
- MySQL 8+

## Backend

```bash
cd backend
cp .env.example .env
npm install
mysql -u root -p < database/schema.sql
mysql -u root -p shrimp_farming < database/triggers.sql
npm run dev
```

API default: `http://localhost:3000`

## Frontend

```bash
npm install
npm run dev
```

Set `VITE_API_URL` if the API is not at `http://localhost:3000/api`.
