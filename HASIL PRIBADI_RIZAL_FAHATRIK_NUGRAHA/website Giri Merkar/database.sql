-- Database Sistem Informasi Petani Kopi Giri Mekar
CREATE DATABASE IF NOT EXISTS giri_mekar CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE giri_mekar;

DROP TABLE IF EXISTS panen;
DROP TABLE IF EXISTS petani;

CREATE TABLE petani (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  id_petani   VARCHAR(30)   NOT NULL UNIQUE,
  nama        VARCHAR(100)  NOT NULL,
  alamat      VARCHAR(255)  NOT NULL DEFAULT '',
  luas_lahan  DECIMAL(8,2)  NOT NULL DEFAULT 0,
  created_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE panen (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  id_petani   VARCHAR(30)   NOT NULL,
  tanggal     DATE          NOT NULL,
  jenis_kopi  VARCHAR(30)   NOT NULL,
  jumlah_kg   DECIMAL(10,2) NOT NULL,
  CONSTRAINT fk_panen_petani FOREIGN KEY (id_petani)
    REFERENCES petani (id_petani) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

INSERT INTO petani (id_petani, nama, alamat, luas_lahan) VALUES
('GM-001', 'Asep Sunandar', 'Kp. Giri Mekar RT 01/03', 1.50),
('GM-002', 'Dede Suryana',  'Kp. Cibeusi RT 02/05',     2.25),
('GM-003', 'Ujang Hidayat', 'Kp. Cipanjalu RT 04/02',   0.80);

INSERT INTO panen (id_petani, tanggal, jenis_kopi, jumlah_kg) VALUES
('GM-001', '2026-06-12', 'Arabika', 420),
('GM-002', '2026-06-15', 'Robusta', 610),
('GM-003', '2026-07-02', 'Arabika', 180);
