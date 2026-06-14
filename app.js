const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const bodyParser = require("body-parser");

const app = express();
app.use(cors());
app.use(bodyParser.json());

// --- KONEKSI & INISIALISASI DATABASE ---
let db;

function initializeDatabase(connection) {
  connection.query("CREATE DATABASE IF NOT EXISTS db_sekolah", (err) => {
    if (err) {
      console.error("Gagal membuat database db_sekolah:", err.message);
      return;
    }
    
    connection.query("USE db_sekolah", (err) => {
      if (err) {
        console.error("Gagal memilih database db_sekolah:", err.message);
        return;
      }
      console.log("Menggunakan database db_sekolah");

      // Buat tabel siswa
      const sqlSiswa = `
        CREATE TABLE IF NOT EXISTS siswa (
          id INT AUTO_INCREMENT PRIMARY KEY,
          nama VARCHAR(100) NOT NULL,
          kelas VARCHAR(50) NOT NULL,
          nis VARCHAR(20) NOT NULL UNIQUE,
          poin INT DEFAULT 0
        )
      `;
      connection.query(sqlSiswa, (err) => {
        if (err) {
          console.error("Gagal membuat tabel siswa:", err.message);
        } else {
          console.log("Tabel 'siswa' siap");
        }
      });

      // Buat tabel riwayat_pelanggaran
      const sqlPelanggaran = `
        CREATE TABLE IF NOT EXISTS riwayat_pelanggaran (
          id INT AUTO_INCREMENT PRIMARY KEY,
          siswa_id INT NOT NULL,
          jenis_pelanggaran VARCHAR(255) NOT NULL,
          poin INT NOT NULL,
          tanggal TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (siswa_id) REFERENCES siswa(id) ON DELETE CASCADE
        )
      `;
      connection.query(sqlPelanggaran, (err) => {
        if (err) {
          console.error("Gagal membuat tabel riwayat_pelanggaran:", err.message);
        } else {
          console.log("Tabel 'riwayat_pelanggaran' siap");
        }
      });
    });
  });
}

function connectDB() {
  const conn3307 = mysql.createConnection({
    host: "127.0.0.1",
    user: "root",
    password: "",
    port: 3307
  });

  conn3307.connect((err) => {
    if (err) {
      console.warn("Gagal terhubung di port 3307, mencoba port 3306...");
      
      const conn3306 = mysql.createConnection({
        host: "127.0.0.1",
        user: "root",
        password: "",
        port: 3306
      });

      conn3306.connect((err2) => {
        if (err2) {
          console.error("Database Tidak Terhubung di port 3307 maupun 3306!", err2.message);
          return;
        }
        console.log("Terhubung ke MySQL di port 3306!");
        db = conn3306;
        initializeDatabase(db);
      });
    } else {
      console.log("Terhubung ke MySQL di port 3307!");
      db = conn3307;
      initializeDatabase(db);
    }
  });
}

connectDB();

// --- ROUTES ---

// 1. Get All Siswa
app.get("/siswa", (req, res) => {
  db.query("SELECT * FROM siswa", (err, results) => {
    if (err) return res.status(500).send(err);
    res.json(results);
  });
});

// 2. Post Siswa (Tambah Data)
app.post("/siswa", (req, res) => {
  const { nama, kelas, nis } = req.body;
  const sql = "INSERT INTO siswa (nama, kelas, nis) VALUES (?, ?, ?)";
  db.query(sql, [nama, kelas, nis], (err, result) => {
    if (err) return res.status(500).send(err);
    res.json({ message: "Data masuk!", id: result.insertId });
  });
});

// 3. Update Siswa
app.put("/siswa/:id", (req, res) => {
  const { id } = req.params;
  const { nama, kelas, nis } = req.body;
  const sql = "UPDATE siswa SET nama = ?, kelas = ?, nis = ? WHERE id = ?";
  db.query(sql, [nama, kelas, nis, id], (err) => {
    if (err) return res.status(500).send(err);
    res.json({ message: "Data diperbarui!" });
  });
});

// 4. Delete Siswa
app.delete("/siswa/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM siswa WHERE id = ?", [id], (err) => {
    if (err) return res.status(500).send(err);
    res.json({ message: "Data dihapus!" });
  });
});

// 5. Get Riwayat Pelanggaran Siswa
app.get("/siswa/:id/pelanggaran", (req, res) => {
  const { id } = req.params;
  db.query(
    "SELECT * FROM riwayat_pelanggaran WHERE siswa_id = ? ORDER BY tanggal DESC",
    [id],
    (err, results) => {
      if (err) return res.status(500).send(err);
      res.json(results);
    }
  );
});

// 6. Post Tambah Pelanggaran (Mencatat Pelanggaran & Update Total Poin)
app.post("/siswa/:id/pelanggaran", (req, res) => {
  const { id } = req.params;
  const { jenis_pelanggaran, poin } = req.body;

  db.beginTransaction((err) => {
    if (err) return res.status(500).send(err);

    const sqlInsert = "INSERT INTO riwayat_pelanggaran (siswa_id, jenis_pelanggaran, poin) VALUES (?, ?, ?)";
    db.query(sqlInsert, [id, jenis_pelanggaran, poin], (err, result) => {
      if (err) {
        return db.rollback(() => res.status(500).send(err));
      }

      const sqlUpdate = "UPDATE siswa SET poin = poin + ? WHERE id = ?";
      db.query(sqlUpdate, [poin, id], (err) => {
        if (err) {
          return db.rollback(() => res.status(500).send(err));
        }

        db.commit((err) => {
          if (err) {
            return db.rollback(() => res.status(500).send(err));
          }
          res.json({ message: "Pelanggaran berhasil dicatat!", id: result.insertId });
        });
      });
    });
  });
});

// 7. Delete Riwayat Pelanggaran (Menghapus Pelanggaran & Mengurangi Poin)
app.delete("/pelanggaran/:id", (req, res) => {
  const { id } = req.params;

  // Dapatkan detail pelanggaran untuk mengetahui siswa_id dan poin yang akan dikurangi
  db.query("SELECT siswa_id, poin FROM riwayat_pelanggaran WHERE id = ?", [id], (err, results) => {
    if (err) return res.status(500).send(err);
    if (results.length === 0) return res.status(404).json({ message: "Pelanggaran tidak ditemukan" });

    const { siswa_id, poin } = results[0];

    db.beginTransaction((err) => {
      if (err) return res.status(500).send(err);

      db.query("DELETE FROM riwayat_pelanggaran WHERE id = ?", [id], (err) => {
        if (err) {
          return db.rollback(() => res.status(500).send(err));
        }

        const sqlUpdate = "UPDATE siswa SET poin = GREATEST(0, poin - ?) WHERE id = ?";
        db.query(sqlUpdate, [poin, siswa_id], (err) => {
          if (err) {
            return db.rollback(() => res.status(500).send(err));
          }

          db.commit((err) => {
            if (err) {
              return db.rollback(() => res.status(500).send(err));
            }
            res.json({ message: "Pelanggaran berhasil dihapus!" });
          });
        });
      });
    });
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server jalan di port ${PORT}`);
});