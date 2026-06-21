import dotenv from "dotenv";
dotenv.config({ quiet: true });
import express from "express";
import cors from "cors";
import { createLink, getLinkBySlug, initDb } from "./db.js";

const app = express();
const PORT = Number(process.env.PORT || 5000);
const isServerless = Boolean(process.env.VERCEL);

/**
 * Middleware
 */
app.use(cors({ origin: "*" }));
app.use(express.json());

/**
 * Generate readable unique slug
 */
function generateSlug(android, ios) {
  let base = "app";

  if (android) {
    const match = android.match(/id=([a-zA-Z0-9._]+)/);
    if (match) base = match[1].split(".").pop();
  }

  if (ios && base === "app") {
    const match = ios.match(/\/app\/([^/]+)/);
    if (match) base = match[1];
  }

  const random = Math.random().toString(36).substring(2, 6);
  return `${base.toLowerCase().replace(/[^a-z0-9]/g, "")}-${random}`;
}

async function createUniqueLink({ android, ios, linksetuname }) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const linksetu = generateSlug(android, ios);

    try {
      return await createLink({
        linksetu,
        android,
        ios,
        linksetuname: linksetuname ?? linksetu,
      });
    } catch (error) {
      if (error.code !== "23505") {
        throw error;
      }
    }
  }

  throw new Error("Unable to generate a unique linksetu slug");
}

/**
 * Health check
 */
app.get("/", (req, res) => {
  res.send("✅ Linksetu API running");
});

/**
 * Redirect route
 */
app.get("/:linksetu", async (req, res) => {
  try {
    const { linksetu } = req.params;
    const ua = req.headers["user-agent"] || "";
    const link = await getLinkBySlug(linksetu);

    if (!link) {
      return res.status(404).send("Link not found");
    }

    if (/iphone|ipad|ipod/i.test(ua)) {
      return res.redirect(302, link.ios);
    }

    if (/android/i.test(ua)) {
      return res.redirect(302, link.android);
    }
    // redirect to webpage
    return res.redirect(302, link.android);
  } catch (err) {
    console.error("Redirect error:", err);
    res.status(500).send("Server error");
  }
});

app.get("/api/singlelink/:linksetu", async (req, res) => {
  try {
    const { linksetu } = req.params;
    const link = await getLinkBySlug(linksetu);

    if (!link) {
      return res.status(404).json({
        success: false,
        message: "Link not found",
      });
    }

    res.json({
      success: true,
      data: link,
    });
  } catch (err) {
    console.error("Single link API error:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

/**
 * Create new link
 */
app.post("/linksetu", async (req, res) => {
  try {
    const { android, ios, linksetuname } = req.body;

    if (!android || !ios) {
      return res.status(400).json({ message: "Missing URLs" });
    }
    const savedLink = await createUniqueLink({ android, ios, linksetuname });

    res.status(201).json({
      message: "Link created successfully",
      data: savedLink,
    });
  } catch (err) {
    console.error("Create error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

/**
 * IMPORTANT: Export app (NO app.listen)
 */

async function boot() {
  try {
    await initDb();
    console.log("PostgreSQL ready");
  } catch (error) {
    console.error("PostgreSQL init error:", error.message);
    console.error(
      "Server will keep running, but database-backed routes will fail until DATABASE_URL is reachable.",
    );
  }

  if (!isServerless) {
    app.listen(PORT, () => {
      console.log(`🚀 Local server running at http://localhost:${PORT}`);
    });
  }
}

boot();

export default app;
