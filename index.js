const express = require('express');
const cors = require('cors');
const { Pool } = require('pg'); // Gagamit na tayo ng pg library imbes na sqlite3
const app = express();

app.use(cors());
app.use(express.json());

// I-paste dito ang mahabang link mula sa Neon
const connectionString = 'postgresql://neondb_owner:npg_gcb9oVeLOX5p@ep-divine-queen-aifuoki6-pooler.c-4.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

const pool = new Pool({
    connectionString: connectionString,
    ssl: { rejectUnauthorized: false } // Importante para sa cloud connection
});

// INITIALIZE TABLES SA CLOUD (PostgreSQL Syntax)
const initDb = async () => {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS customers (
                id SERIAL PRIMARY KEY,
                name TEXT NOT NULL,
                acc_num TEXT NOT NULL,
                category TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS load_entries (
                id SERIAL PRIMARY KEY,
                date TEXT NOT NULL,
                category TEXT NOT NULL,
                name TEXT NOT NULL,
                acc_num TEXT NOT NULL,
                price REAL NOT NULL,
                status TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_cust_name ON customers (name);
        `);
        console.log("Cloud Database Tables Initialized.");
    } catch (err) {
        console.error("Database Init Error:", err);
    }
};
initDb();

// --- CUSTOMER API WITH SEARCH & PAGINATION ---
app.get('/api/customers', async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const search = req.query.search || '';
    const limit = 20;
    const offset = (page - 1) * limit;

    try {
        const searchParam = `%${search}%`;
        const result = await pool.query(
            `SELECT * FROM customers WHERE name ILIKE $1 OR acc_num ILIKE $1 ORDER BY name ASC LIMIT $2 OFFSET $3`,
            [searchParam, limit, offset]
        );
        const countResult = await pool.query(
            `SELECT COUNT(*) FROM customers WHERE name ILIKE $1 OR acc_num ILIKE $1`,
            [searchParam]
        );
        
        res.json({ 
            customers: result.rows, 
            totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit) 
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/customers', async (req, res) => {
    const { name, acc_num, category } = req.body;
    try {
        const result = await pool.query(
            "INSERT INTO customers (name, acc_num, category) VALUES ($1, $2, $3) RETURNING id",
            [name, acc_num, category]
        );
        res.json({ id: result.rows[0].id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/customers/:id', async (req, res) => {
    const { name, acc_num, category } = req.body;
    try {
        await pool.query(
            "UPDATE customers SET name = $1, acc_num = $2, category = $3 WHERE id = $4",
            [name, acc_num, category, req.params.id]
        );
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/customers/:id', async (req, res) => {
    try {
        await pool.query("DELETE FROM customers WHERE id = $1", [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- TRANSACTION API ---
app.get('/api/loads', async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM load_entries ORDER BY date DESC");
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/loads', async (req, res) => {
    const { date, category, name, acc_num, price, status } = req.body;
    try {
        await pool.query(
            "INSERT INTO load_entries (date, category, name, acc_num, price, status) VALUES ($1, $2, $3, $4, $5, $6)",
            [date, category, name, acc_num, price, status]
        );
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/loads/:id', async (req, res) => {
    try {
        await pool.query("DELETE FROM load_entries WHERE id = $1", [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));