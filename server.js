require("dotenv").config();

const crypto = require("node:crypto");
const express = require("express");
const mysql = require("mysql2/promise");
const path = require("node:path");

const app = express();
const port = Number(process.env.PORT || 3000);
const cookieName = "swellr_profile";
const defaultSettings = {
  displayName: "Maïa",
  surfingLevel: "intermediate",
  locationEnabled: false,
  reportsEnabled: true
};
const levels = new Set(["beginner", "intermediate", "advanced"]);

const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "swellr",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "swellr",
  waitForConnections: true,
  connectionLimit: 10,
  charset: "utf8mb4"
});

app.disable("x-powered-by");
app.use(express.json({ limit: "10kb" }));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

function getProfileId(req, res) {
  const cookies = req.headers.cookie || "";
  const match = cookies.match(/(?:^|;\s*)swellr_profile=([a-f0-9]{64})(?:;|$)/);
  const profileId = match ? match[1] : crypto.randomBytes(32).toString("hex");

  if (!match) {
    res.cookie(cookieName, profileId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 365 * 24 * 60 * 60 * 1000
    });
  }

  return profileId;
}

function validateSettings(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  if (typeof body.displayName !== "string") return null;
  const displayName = body.displayName.trim();
  if (displayName.length < 1 || displayName.length > 60) return null;
  if (!levels.has(body.surfingLevel)) return null;
  if (typeof body.locationEnabled !== "boolean" || typeof body.reportsEnabled !== "boolean") return null;

  return {
    displayName,
    surfingLevel: body.surfingLevel,
    locationEnabled: body.locationEnabled,
    reportsEnabled: body.reportsEnabled
  };
}

function sendError(res, error) {
  console.error(error);
  res.status(500).json({ error: "Impossible de traiter la demande. Réessaie dans un instant." });
}

app.get("/", (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get("/Parametre.html", (req, res) => res.sendFile(path.join(__dirname, "Parametre.html")));

app.get("/api/settings", async (req, res) => {
  const profileId = getProfileId(req, res);
  try {
    const [rows] = await pool.execute(
      "SELECT display_name, surfing_level, location_enabled, reports_enabled FROM settings WHERE profile_id = ?",
      [profileId]
    );
    if (rows.length === 0) return res.json(defaultSettings);

    const row = rows[0];
    return res.json({
      displayName: row.display_name,
      surfingLevel: row.surfing_level,
      locationEnabled: Boolean(row.location_enabled),
      reportsEnabled: Boolean(row.reports_enabled)
    });
  } catch (error) {
    return sendError(res, error);
  }
});

app.put("/api/settings", async (req, res) => {
  const settings = validateSettings(req.body);
  if (!settings) return res.status(400).json({ error: "Vérifie les champs et réessaie." });

  const profileId = getProfileId(req, res);
  try {
    await pool.execute(
      `INSERT INTO settings (profile_id, display_name, surfing_level, location_enabled, reports_enabled)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         display_name = VALUES(display_name),
         surfing_level = VALUES(surfing_level),
         location_enabled = VALUES(location_enabled),
         reports_enabled = VALUES(reports_enabled)`,
      [profileId, settings.displayName, settings.surfingLevel, settings.locationEnabled, settings.reportsEnabled]
    );
    return res.json(settings);
  } catch (error) {
    return sendError(res, error);
  }
});

app.delete("/api/settings", async (req, res) => {
  const profileId = getProfileId(req, res);
  try {
    await pool.execute("DELETE FROM settings WHERE profile_id = ?", [profileId]);
    res.clearCookie(cookieName, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/"
    });
    return res.json({ deleted: true });
  } catch (error) {
    return sendError(res, error);
  }
});

app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Le format des données envoyées est invalide." });
  }
  return sendError(res, error);
});

async function start() {
  await pool.query("SELECT 1");
  app.listen(port, () => console.log(`Swellr is available at http://localhost:${port}`));
}

start().catch(async (error) => {
  console.error("Could not start Swellr. Check the MySQL service and database configuration.", error);
  await pool.end();
  process.exitCode = 1;
});
