
const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 10000;

// Middleware
app.use(cors());
app.use(express.json());

// PostgreSQL connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL
    ? { rejectUnauthorized: false }
    : false
});

// Home API
app.get("/", (req, res) => {
  res.json({
    message: "Smart Local Finder Backend is Running!",
    status: "ok",
    version: "2.0"
  });
});

// Database test
app.get("/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({
      status: "success",
      database: "Connected",
      time: result.rows[0].now
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message
    });
  }
});

// Create database table
app.get("/setup", async (req, res) => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS shops (
        id SERIAL PRIMARY KEY,
        shop_name VARCHAR(150) NOT NULL,
        owner_name VARCHAR(150),
        phone VARCHAR(20) NOT NULL,
        address TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    res.json({
      status: "success",
      message: "Shops table created successfully"
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message
    });
  }
});

// Register new shop
app.post("/shops", async (req, res) => {
  try {
    const {
      shop_name,
      owner_name,
      phone,
      address
    } = req.body;

    if (!shop_name || !phone || !address) {
      return res.status(400).json({
        status: "error",
        message: "Shop name, phone and address are required"
      });
    }

    const result = await pool.query(
      `INSERT INTO shops
       (shop_name, owner_name, phone, address)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        shop_name.trim(),
        owner_name || null,
        phone.trim(),
        address.trim()
      ]
    );

    res.status(201).json({
      status: "success",
      message: "Shop registered successfully",
      shop: result.rows[0]
    });

  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message
    });
  }
});

// Get all registered shops
app.get("/shops", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM shops ORDER BY created_at DESC"
    );

    res.json({
      status: "success",
      total: result.rowCount,
      shops: result.rows
    });

  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message
    });
  }
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `Smart Local Finder running on port ${PORT}`
  );
});
