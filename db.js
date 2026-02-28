const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./load_list.db');

db.serialize(() => {
    // Gagawa tayo ng bagong table para sa load tracking
    db.run(`CREATE TABLE IF NOT EXISTS load_entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT,
        category TEXT, -- Cignal or GSAT
        name TEXT,
        acc_num TEXT,
        price REAL,
        status TEXT -- Paid or Not Paid
    )`);
});

module.exports = db;