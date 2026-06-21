import pg from "pg";
import dotenv from "dotenv";
dotenv.config({ quiet: true });
const { Pool } = pg;
let pool;
const connectionString = process.env.DATABASE_URL;
function getPool() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured");
  }

  if (!pool) {
    pool = new Pool({
      connectionString,
      // ssl:
      //   process.env.NODE_ENV === "production"
      //     ? { rejectUnauthorized: false }
      //     : false,
      ssl: {
        rejectUnauthorized: false,
      },
    });
  }

  return pool;
}

export async function initDb() {
  await getPool().query(`
    CREATE TABLE IF NOT EXISTS links (
      id BIGSERIAL PRIMARY KEY,
      linksetu VARCHAR(255) NOT NULL UNIQUE,
      android TEXT NOT NULL,
      ios TEXT NOT NULL,
      linksetuname TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

function decorateDbError(error) {
  if (error?.code === "ENOTFOUND") {
    error.message = `Unable to resolve database host. Check that the PostgreSQL service is running and that DATABASE_URL uses the correct hostname. Original error: ${error.message}`;
  }

  return error;
}

export async function getLinkBySlug(linksetu) {
  try {
    const result = await getPool().query(
      `
        SELECT id, linksetu, android, ios, linksetuname, created_at
        FROM links
        WHERE linksetu = $1
        LIMIT 1
      `,
      [linksetu],
    );

    return result.rows[0] ?? null;
  } catch (error) {
    throw decorateDbError(error);
  }
}

export async function createLink({ linksetu, android, ios, linksetuname }) {
  try {
    const result = await getPool().query(
      `
        INSERT INTO links (linksetu, android, ios, linksetuname)
        VALUES ($1, $2, $3, $4)
        RETURNING id, linksetu, android, ios, linksetuname, created_at
      `,
      [linksetu, android, ios, linksetuname],
    );

    return result.rows[0];
  } catch (error) {
    throw decorateDbError(error);
  }
}
