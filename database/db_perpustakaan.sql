-- ============================================================
-- Sistem Informasi Perpustakaan - Skema + Data Awal
-- Mata Kuliah Basis Data - Praktikum CRUD Studi Kasus 1
-- MySQL / MariaDB (InnoDB, utf8mb4)
-- ============================================================

CREATE DATABASE IF NOT EXISTS db_perpustakaan
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE db_perpustakaan;

SET NAMES utf8mb4;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS peminjaman;
DROP TABLE IF EXISTS buku;
DROP TABLE IF EXISTS anggota;
SET FOREIGN_KEY_CHECKS = 1;

-- ------------------------------------------------------------
-- Tabel anggota
-- ------------------------------------------------------------
CREATE TABLE anggota (
    id_anggota CHAR(4) NOT NULL,
    nama       VARCHAR(100) NOT NULL,
    alamat     VARCHAR(150) DEFAULT NULL,
    tgl_daftar DATE NOT NULL,
    PRIMARY KEY (id_anggota)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Tabel buku
-- ------------------------------------------------------------
CREATE TABLE buku (
    id_buku      CHAR(4) NOT NULL,
    judul        VARCHAR(150) NOT NULL,
    pengarang    VARCHAR(100) NOT NULL,
    penerbit     VARCHAR(100) DEFAULT NULL,
    tahun_terbit INT DEFAULT NULL,
    stok         INT NOT NULL DEFAULT 0,
    PRIMARY KEY (id_buku)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Tabel peminjaman
-- ------------------------------------------------------------
CREATE TABLE peminjaman (
    id_pinjam   INT NOT NULL AUTO_INCREMENT,
    id_anggota  CHAR(4) NOT NULL,
    id_buku     CHAR(4) NOT NULL,
    tgl_pinjam  DATE NOT NULL,
    tgl_kembali DATE DEFAULT NULL,
    status      ENUM('dipinjam', 'kembali') NOT NULL DEFAULT 'dipinjam',
    PRIMARY KEY (id_pinjam),
    KEY idx_peminjaman_anggota (id_anggota),
    KEY idx_peminjaman_buku (id_buku),
    CONSTRAINT fk_peminjaman_anggota
        FOREIGN KEY (id_anggota) REFERENCES anggota (id_anggota)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_peminjaman_buku
        FOREIGN KEY (id_buku) REFERENCES buku (id_buku)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Data awal: 6 anggota
-- ------------------------------------------------------------
INSERT INTO anggota (id_anggota, nama, alamat, tgl_daftar) VALUES
('A001', 'Budi Santoso',   'Jakarta',    '2025-07-01'),
('A002', 'Siti Aminah',    'Bandung',    '2025-07-05'),
('A003', 'Ahmad Fauzi',    'Surabaya',   '2025-07-10'),
('A004', 'Dewi Lestari',   'Yogyakarta', '2025-08-01'),
('A005', 'Rudi Hartono',   'Semarang',   '2025-08-12'),
('A006', 'Nadia Putri',    'Medan',      '2025-09-02');

-- ------------------------------------------------------------
-- Data awal: 7 buku
-- B004 sengaja memiliki tahun_terbit NULL untuk menguji tampilan "-"
-- ------------------------------------------------------------
INSERT INTO buku (id_buku, judul, pengarang, penerbit, tahun_terbit, stok) VALUES
('B001', 'Basis Data',              'Abraham Silberschatz', 'Erlangga',    2019, 3),
('B002', 'Sistem Operasi',          'Andrew S. Tanenbaum',  'Andi',        2018, 4),
('B003', 'Pemrograman Web',         'Munir',                'Informatika', 2020, 5),
('B004', 'Jaringan Komputer',       'James F. Kurose',      'Erlangga',    NULL, 3),
('B005', 'Rekayasa Perangkat Lunak','Roger S. Pressman',    'Andi',        2017, 2),
('B006', 'Struktur Data',           'Ellis Horowitz',       'Informatika', 2016, 2),
('B007', 'Pengantar Sistem Informasi', 'Munir',             'Informatika', 2022, 7);

-- ------------------------------------------------------------
-- Data awal: 12 peminjaman
-- 8 transaksi selesai (kembali) + 4 transaksi aktif (dipinjam)
-- ------------------------------------------------------------
INSERT INTO peminjaman (id_anggota, id_buku, tgl_pinjam, tgl_kembali, status) VALUES
('A001', 'B001', '2026-10-01', '2026-10-05', 'kembali'),
('A002', 'B002', '2026-10-03', '2026-10-08', 'kembali'),
('A003', 'B001', '2026-10-06', '2026-10-10', 'kembali'),
('A001', 'B003', '2026-10-08', '2026-10-12', 'kembali'),
('A004', 'B004', '2026-10-10', '2026-10-15', 'kembali'),
('A005', 'B005', '2026-10-12', '2026-10-16', 'kembali'),
('A002', 'B007', '2026-10-15', '2026-10-20', 'kembali'),
('A006', 'B002', '2026-10-18', '2026-10-22', 'kembali'),
('A003', 'B001', '2026-10-20', NULL,         'dipinjam'),
('A004', 'B003', '2026-10-25', NULL,         'dipinjam'),
('A005', 'B006', '2026-11-01', NULL,         'dipinjam'),
('A006', 'B007', '2026-11-05', NULL,         'dipinjam');
