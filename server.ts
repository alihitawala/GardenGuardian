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
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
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

app.post("/api/upload-base64", (req, res) => {
  console.log(`[${new Date().toISOString()}] Handling /api/upload-base64`);
  try {
    const { image, name } = req.body;
    if (!image) {
      console.warn("No image data in request body");
      return res.status(400).json({ error: "No image data provided" });
    }

    const buffer = Buffer.from(image, 'base64');
    const safeName = (name || 'photo.jpg').replace(/[^a-z0-9.]/gi, '_').toLowerCase();
    const filename = `img-${Date.now()}-${safeName}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const filePath = path.join(uploadDir, filename);
    console.log(`Writing file to: ${filePath}`);
    fs.writeFileSync(filePath, buffer);
    
    if (fs.existsSync(filePath)) {
      console.log(`File verified on disk: ${filename} (${buffer.length} bytes)`);
    } else {
      console.error(`File write failed: ${filename}`);
      throw new Error("File was not saved to disk");
    }
    
    res.json({ url: `/uploads/${filename}` });
  } catch (error: any) {
    console.error("Base64 upload error:", error);
    res.status(500).json({ error: error.message || "Failed to save image" });
  }
});

app.post("/api/upload", (req, res, next) => {
  console.log("Handling /api/upload request");
  upload.single("image")(req, res, (err) => {
    if (err) {
      console.error("Multer error:", err);
      return res.status(400).json({ error: err.message || "Upload failed" });
    }
    const multerReq = req as any;
    if (multerReq.file) {
      console.log("File uploaded successfully:", multerReq.file.filename);
      res.json({ url: `/uploads/${multerReq.file.filename}` });
    } else {
      console.warn("No file in request");
      res.status(400).json({ error: "No file uploaded" });
    }
  });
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
  console.error("Global Error Handler caught error:", err);
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Image is too large. Please try a smaller photo." });
  }
  res.status(err.status || 500).json({ 
    error: err.message || "Internal Server Error",
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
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

  console.log(`Attempting to start server on port ${PORT}...`);
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
