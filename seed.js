const db = require('./db');

db.serialize(() => {
    db.run("INSERT INTO subscribers (name, phone) VALUES (?, ?)", 
    ["Ryan Test", "09123456789"], (err) => {
        if (err) return console.error(err.message);
        console.log("Success! Nakapag-add na tayo ng test data.");
    });
});