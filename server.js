
const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL
    ? { rejectUnauthorized: false }
    : false
});

// Home
app.get("/", (req, res) => {
  res.json({
    message: "Smart Local Finder Backend is Running!",
    status: "ok"
  });
});

// Database Test
app.get("/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({
      message: "Database Connected Successfully!",
      time: result.rows[0].now
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Database Error" });
  }
});

// Create Shops Table
app.get("/setup", async (req, res) => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS shops (
        id SERIAL PRIMARY KEY,
        shop_name VARCHAR(150) NOT NULL,
        owner_name VARCHAR(150),
        phone VARCHAR(20),
        address TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    res.json({ message: "Shops Table Ready!" });
  } catch (error) {
    res.status(500).json({ message: "Setup Failed" });
  }
});

// Register Shop
app.post("/shops", async (req, res) => {
  try {
    const { shop_name, owner_name, phone, address } = req.body;

    if (!shop_name || !phone || !address) {
      return res.status(400).json({
        message: "Shop name, phone and address are required"
      });
    }

    const result = await pool.query(
      `INSERT INTO shops
       (shop_name, owner_name, phone, address)
       VALUES ($1, $2, $3, $4)
       RETURNING id, shop_name, owner_name, phone, address`,
      [shop_name, owner_name || null, phone, address]
    );

    res.status(201).json({
      message: "Shop Registered Successfully!",
      shop: result.rows[0]
    });

  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Registration Failed" });
  }
});

// Get All Shops
app.get("/shops", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM shops ORDER BY id DESC"
    );

    res.json({
      total: result.rows.length,
      shops: result.rows
    });

  } catch (error) {
    res.status(500).json({ message: "Unable to load shops" });
  }
});

const PORT = process.env.PORT || 10000;

app.listen(PORT, () => {
  console.log("Smart Local Finder running on port " + PORT);
});
