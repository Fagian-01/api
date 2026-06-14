const mysql = require("mysql2");

const db = mysql.createConnection({
    host: "127.0.0.1",
    user: "root",
    password: "",
    database: "db_sekolah",
    port: 3306
});

db.connect((err) => {
  if (err) {
    console.error("Database connection error:", err.message);
    process.exit(1);
  }
  console.log("Connected to MySQL successfully!");
  
  db.query("SHOW TABLES", (err, tables) => {
    if (err) {
      console.error("Error showing tables:", err.message);
      db.end();
      return;
    }
    console.log("Tables in database:", tables);
    
    db.query("DESCRIBE siswa", (err, fields) => {
      if (err) {
        console.error("Error describing siswa table:", err.message);
      } else {
        console.log("Siswa table structure:");
        console.table(fields);
      }
      db.end();
    });
  });
});
