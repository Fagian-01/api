-- Script Inisialisasi Database db_sekolah
-- Silakan jalankan script ini di phpMyAdmin atau MySQL Client Anda.

CREATE DATABASE IF NOT EXISTS db_sekolah;
USE db_sekolah;

-- 1. Tabel Siswa
CREATE TABLE IF NOT EXISTS siswa (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    kelas VARCHAR(50) NOT NULL,
    nis VARCHAR(20) NOT NULL UNIQUE,
    poin INT DEFAULT 0
);

-- 2. Tabel Riwayat Pelanggaran
CREATE TABLE IF NOT EXISTS riwayat_pelanggaran (
    id INT AUTO_INCREMENT PRIMARY KEY,
    siswa_id INT NOT NULL,
    jenis_pelanggaran VARCHAR(255) NOT NULL,
    poin INT NOT NULL,
    tanggal TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (siswa_id) REFERENCES siswa(id) ON DELETE CASCADE
);
