# linksetu_backend

## PostgreSQL setup

Set `DATABASE_URL` in your `.env` or Vercel environment:

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DB_NAME
```

The app now creates the `links` table automatically on startup.

## Routes

- `POST /linksetu` creates and stores a link in PostgreSQL
- `GET /api/singlelink/:linksetu` fetches one stored link
- `GET /:linksetu` resolves the slug and redirects by device type
