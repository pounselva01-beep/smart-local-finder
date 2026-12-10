
const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 10000;

// Middleware
app.use(cors());
app.use(express.json());

// Database connection
const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    })
  : null;

// Database setup
async function setupDatabase() {
  if (!pool) {
    console.log("DATABASE_URL is not configured");
    return;
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS shops (
      id SERIAL PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      category VARCHAR(100),
      address TEXT,
      city VARCHAR(100),
      phone VARCHAR(30),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  console.log("Database connected and ready");
}

// Home route
app.get("/", (req, res) => {
  res.json({
    message: "Smart Local Finder Backend Running!",
    status: "ok",
    version: "2.0"
  });
});

// Health check
app.get("/api/health", async (req, res) => {
  try {
    if (!pool) {
      return res.status(503).json({
        status: "error",
        message: "Database URL missing"
      });
    }

    await pool.query("SELECT 1");

    res.json({
      status: "ok",
      database: "connected"
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Database connection failed"
    });
  }
});

// Product search
app.get("/api/search", async (req, res) => {
  try {
    const query = String(req.query.q || "").trim();

    if (!query) {
      return res.status(400).json({
        error: "Product name is required"
      });
    }

    const response = await fetch(
      "https://dummyjson.com/products/search?q=" +
      encodeURIComponent(query)
    );

    if (!response.ok) {
      throw new Error("Product API failed");
    }

    const data = await response.json();

    const products = (data.products || []).map(product => ({
      id: product.id,
      name: product.title,
      price: Math.round(product.price * 85),
      originalPrice: product.price,
      currency: "INR",
      image: product.thumbnail,
      category: product.category,
      rating: product.rating,
      source: "DummyJSON"
    }));

    res.json({
      message: "Product search successful",
      query,
      count: products.length,
      products
    });

  } catch (error) {
    console.error("Product Search Error:", error.message);

    res.status(500).json({
      message: "Unable to search products"
    });
  }
});

// Local shop search
app.get("/api/shops", async (req, res) => {
  try {
    if (!pool) {
      return res.status(503).json({
        message: "Database is not configured"
      });
    }

    const query = String(req.query.q || "").trim();

    if (!query) {
      return res.status(400).json({
        message: "Shop name or category is required"
      });
    }

    const result = await pool.query(
      `SELECT * FROM shops
       WHERE name ILIKE $1
       OR category ILIKE $1
       OR city ILIKE $1
       OR address ILIKE $1
       ORDER BY name ASC
       LIMIT 50`,
      [`%${query}%`]
    );

    res.json({
      message: "Shop search successful",
      count: result.rows.length,
      shops: result.rows
    });

  } catch (error) {
    console.error("Shop Error:", error.message);

    res.status(500).json({
      message: "Unable to load shops"
    });
  }
});

// Server start
async function startServer() {
  try {
    await setupDatabase();
  } catch (error) {
    console.error("Database Setup Error:", error.message);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(
      `Smart Local Finder running on port ${PORT}`
    );
  });
}

startServer();
