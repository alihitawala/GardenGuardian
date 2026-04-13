import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import multer from "multer";
import cors from "cors";

const app = express();
const PORT = 3000;

app.use(cors());
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Setup storage for uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

const DATA_FILE = path.join(process.cwd(), "garden-data.json");

function readData() {
  try {
    const data = fs.readFileSync(DATA_FILE, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading data file:", error);
    return { plants: [], supplies: [], careLogs: [], carePlans: [], zones: [], settings: {} };
  }
}

function writeData(data: any) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("Error writing data file:", error);
  }
}

// API Routes
app.get("/api/debug-env", (req, res) => {
  const env: any = {};
  Object.keys(process.env).forEach(k => {
    env[k] = {
      length: process.env[k]?.length,
      start: process.env[k]?.substring(0, 4)
    };
  });
  res.json(env);
});

app.get("/api/debug-code", (req, res) => {
  const code = fs.readFileSync(path.join(process.cwd(), "server.ts"), "utf-8");
  res.send(code);
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/data", (req, res) => {
  res.json(readData());
});

app.post("/api/plants", (req, res) => {
  const data = readData();
  const newPlant = { ...req.body, id: "p" + Date.now() };
  data.plants.push(newPlant);
  writeData(data);
  res.json(newPlant);
});

app.put("/api/plants/:id", (req, res) => {
  const data = readData();
  const index = data.plants.findIndex((p: any) => p.id === req.params.id);
  if (index !== -1) {
    data.plants[index] = { ...data.plants[index], ...req.body };
    writeData(data);
    res.json(data.plants[index]);
  } else {
    res.status(404).json({ error: "Plant not found" });
  }
});

app.post("/api/supplies", (req, res) => {
  const data = readData();
  const newSupply = { ...req.body, id: "s" + Date.now() };
  data.supplies.push(newSupply);
  writeData(data);
  res.json(newSupply);
});

app.post("/api/care-logs", (req, res) => {
  const data = readData();
  const newLog = { ...req.body, id: "l" + Date.now() };
  data.careLogs.push(newLog);
  writeData(data);
  res.json(newLog);
});

app.post("/api/upload", upload.single("image"), (req: any, res) => {
  if (req.file) {
    res.json({ url: `/uploads/${req.file.filename}` });
  } else {
    res.status(400).json({ error: "No file uploaded" });
  }
});

// Serve uploads
const uploadPath = path.join(process.cwd(), "public", "uploads");
if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}
app.use("/uploads", express.static(uploadPath));

// API 404 handler - ensure missing API routes return JSON, not HTML
app.use("/api/*", (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
});

// Global error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error("Global Error Handler:", err);
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Image is too large. Please try a smaller photo." });
  }
  res.status(err.status || 500).json({ error: err.message || "Internal Server Error" });
});

// Vite middleware for development
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
