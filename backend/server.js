require("dotenv").config();
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const path = require("path");

const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const orderRoutes = require("./routes/orderRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const settingsRoutes = require("./routes/settingsRoutes");
const { supabaseAdmin } = require("./config/supabase");
const newsletterRoutes = require("./routes/newsletterRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();
// Trust the single proxy in front of this Vercel deployment for rate-limit IP detection.
app.set("trust proxy", 1);
const frontendDirectory = path.resolve(__dirname, "../frontend");
const adminDirectory = path.resolve(__dirname, "../admin");

// ---------- CORS ----------
const allowedOrigins = [
  process.env.FRONTEND_URL,
  process.env.ADMIN_URL,
  "http://localhost:5500",
  "http://localhost:5501",
  "http://127.0.0.1:5500",
  "http://127.0.0.1:5501",
].filter(Boolean);

app.use((req, res, next) => {
  const origin = req.get("origin");
  const forwardedProto = req.get("x-forwarded-proto");
  const requestProtocol = forwardedProto ? forwardedProto.split(",")[0].trim() : req.protocol;
  const sameOrigin = `${requestProtocol}://${req.get("host")}`;
  if (origin && origin === sameOrigin) return next();

  cors({
    origin: (requestOrigin, cb) => {
      if (!requestOrigin) return cb(null, true); // server-to-server / curl
      if (allowedOrigins.includes(requestOrigin)) return cb(null, true);
      cb(new Error(`CORS blocked: ${requestOrigin}`));
    },
    credentials: true,
  })(req, res, next);
});

// ---------- Body parsing ----------
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Dynamic XML sitemap: include published products, but exclude clearly labelled demo items.
app.get("/sitemap.xml", async (req, res, next) => {
  try {
    const { data: products, error } = await supabaseAdmin
      .from("products")
      .select("id, name, created_at")
      .eq("is_published", true)
      .not("name", "ilike", "DEMO%")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const siteUrl = "https://glow-bloom-store.vercel.app";
    const xmlEscape = (value) => String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
    })[char]);

    const staticUrls = [
      siteUrl + "/",
      siteUrl + "/products.html",
      siteUrl + "/about.html",
      siteUrl + "/contact.html",
      siteUrl + "/privacy-policy.html",
      siteUrl + "/terms.html"
    ];

    const urls = staticUrls.map((url) => `  <url><loc>${xmlEscape(url)}</loc></url>`);
    for (const product of products || []) {
      const url = siteUrl + "/product-details.html?id=" + encodeURIComponent(product.id);
      const lastmod = product.created_at
        ? new Date(product.created_at).toISOString().slice(0, 10)
        : "";
      urls.push(`  <url><loc>${xmlEscape(url)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`);
    }

    res.type("application/xml").send(
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls.join("\n") +
      "\n</urlset>"
    );
  } catch (error) {
    next(error);
  }
});

// Serve the storefront and admin from this app so their API calls are same-origin.
app.use(express.static(frontendDirectory));
app.use("/admin", express.static(adminDirectory));

// ---------- Rate limiting ----------
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
const strictLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
});

app.use("/api/", apiLimiter);
app.use("/api/auth/login", strictLimiter);
app.use("/api/orders", strictLimiter);
app.use("/api/payments", strictLimiter);
app.use("/api/newsletter", strictLimiter);

// ---------- Health check ----------
app.get("/", (req, res) => {
  res.sendFile(path.join(frontendDirectory, "index.html"));
});
app.get("/api/health", (req, res) => res.json({ ok: true }));

// ---------- Routes ----------
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/newsletter", newsletterRoutes);

// ---------- Errors ----------
app.use(notFound);
app.use(errorHandler);

// ---------- Start ----------
const PORT = process.env.PORT || 5000;

if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Glow & Bloom API listening on port ${PORT}`);
  });
}

module.exports = app;
