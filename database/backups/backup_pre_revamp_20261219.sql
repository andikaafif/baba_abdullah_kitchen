-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: 127.0.0.1    Database: baba_abdullah_kitchen
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `admin_users`
--

DROP TABLE IF EXISTS `admin_users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `admin_users` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `username` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL COMMENT 'bcrypt hash',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_users`
--

LOCK TABLES `admin_users` WRITE;
/*!40000 ALTER TABLE `admin_users` DISABLE KEYS */;
INSERT INTO `admin_users` VALUES (1,'admin','$2b$10$MpU.ANOYrpZfeyHeVK3JZ.yWYfnbSJ3wQyx8uMj5zFgFHXxVndrsK','2026-08-16 01:45:19');
/*!40000 ALTER TABLE `admin_users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `categories`
--

DROP TABLE IF EXISTS `categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `categories` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `slug` varchar(100) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_slug` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `categories`
--

LOCK TABLES `categories` WRITE;
/*!40000 ALTER TABLE `categories` DISABLE KEYS */;
INSERT INTO `categories` VALUES (1,'Kukus','kukus','2026-08-16 01:45:19'),(2,'Mentai','mentai','2026-08-16 01:45:19'),(3,'Cheese','cheese','2026-08-16 01:45:19'),(4,'Frozen','frozen','2026-08-16 01:45:19'),(5,'Lain Lain','lain-lain','2026-08-16 12:00:18');
/*!40000 ALTER TABLE `categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `expenses`
--

DROP TABLE IF EXISTS `expenses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `expenses` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `purpose` varchar(255) NOT NULL COMMENT 'Purpose/description of the expense',
  `quantity` int(10) unsigned NOT NULL DEFAULT 1,
  `original_price` decimal(12,2) NOT NULL DEFAULT 0.00,
  `expense_cost` decimal(14,2) GENERATED ALWAYS AS (`original_price` * `quantity`) STORED,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_expenses_created_at` (`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `expenses`
--

LOCK TABLES `expenses` WRITE;
/*!40000 ALTER TABLE `expenses` DISABLE KEYS */;
INSERT INTO `expenses` VALUES (1,'Bahan baku kulit dimsum',5,35000.00,175000.00,'2026-07-10 01:00:00'),(2,'Daging ayam fillet',3,45000.00,135000.00,'2026-07-10 01:00:00'),(3,'Saus mentai',4,28000.00,112000.00,'2026-07-12 02:00:00'),(4,'Keju cheddar slice',6,22000.00,132000.00,'2026-07-12 02:00:00'),(5,'Gas LPG 3kg',2,22000.00,44000.00,'2026-07-14 00:30:00'),(6,'Plastik kemasan',10,5000.00,50000.00,'2026-07-15 01:00:00'),(7,'Box packaging premium',50,3500.00,175000.00,'2026-07-16 03:00:00'),(8,'Stiker label produk',100,500.00,50000.00,'2026-07-16 03:00:00'),(9,'Minyak goreng 2L',2,38000.00,76000.00,'2026-07-18 01:30:00'),(10,'Bahan baku kulit dimsum',5,35000.00,175000.00,'2026-07-22 01:00:00'),(11,'Daging ayam fillet',4,45000.00,180000.00,'2026-07-22 01:00:00'),(12,'Saus mentai',3,28000.00,84000.00,'2026-07-25 02:00:00'),(13,'Keju cheddar slice',5,22000.00,110000.00,'2026-07-25 02:00:00'),(14,'Gas LPG 3kg',2,22000.00,44000.00,'2026-07-28 00:30:00'),(15,'Biaya kurir GoSend',8,15000.00,120000.00,'2026-07-30 05:00:00'),(16,'Bahan baku kulit dimsum',6,35000.00,210000.00,'2026-08-01 01:00:00'),(17,'Daging ayam fillet',4,45000.00,180000.00,'2026-08-01 01:00:00'),(18,'Tepung tapioka 1kg',3,15000.00,45000.00,'2026-08-02 01:00:00'),(19,'Saus mentai',5,28000.00,140000.00,'2026-08-03 02:00:00'),(20,'Keju cheddar slice',8,22000.00,176000.00,'2026-08-03 02:00:00'),(21,'Box packaging premium',80,3500.00,280000.00,'2026-08-05 03:00:00'),(22,'Gas LPG 3kg',3,22000.00,66000.00,'2026-08-06 00:30:00'),(23,'Serbet & tisu makan',10,8000.00,80000.00,'2026-08-07 01:00:00'),(24,'Plastik vacuum frozen',50,2000.00,100000.00,'2026-08-08 02:00:00'),(25,'Biaya kurir GoSend',12,15000.00,180000.00,'2026-08-10 05:00:00');
/*!40000 ALTER TABLE `expenses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_logs`
--

DROP TABLE IF EXISTS `inventory_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `inventory_logs` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `product_variant_id` int(10) unsigned NOT NULL,
  `change_qty` int(11) NOT NULL COMMENT 'positive=restock, negative=sale/adjustment',
  `reason` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_invlog_variant` (`product_variant_id`),
  CONSTRAINT `fk_invlog_variant` FOREIGN KEY (`product_variant_id`) REFERENCES `product_variants` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=55 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_logs`
--

LOCK TABLES `inventory_logs` WRITE;
/*!40000 ALTER TABLE `inventory_logs` DISABLE KEYS */;
INSERT INTO `inventory_logs` VALUES (1,1,0,'Restock awal','2026-07-10 00:00:00'),(2,2,0,'Restock awal','2026-07-10 00:00:00'),(3,3,0,'Restock awal','2026-07-10 00:00:00'),(4,4,0,'Restock awal','2026-07-10 00:00:00'),(5,5,0,'Restock awal','2026-07-10 00:00:00'),(6,6,0,'Restock awal','2026-07-10 00:00:00'),(7,7,30,'Restock awal','2026-07-10 00:00:00'),(8,8,20,'Restock awal','2026-07-10 00:00:00'),(9,9,40,'Restock awal','2026-07-10 00:00:00'),(10,10,30,'Restock awal','2026-07-10 00:00:00'),(11,11,20,'Restock awal','2026-07-10 00:00:00'),(12,12,30,'Restock awal','2026-07-10 00:00:00'),(13,13,20,'Restock awal','2026-07-10 00:00:00'),(14,14,60,'Restock awal','2026-07-10 00:00:00'),(15,15,30,'Restock awal','2026-07-10 00:00:00'),(16,1,-5,'Penjualan harian','2026-07-15 10:00:00'),(17,5,-3,'Penjualan harian','2026-07-15 10:00:00'),(18,6,-4,'Penjualan harian','2026-07-18 10:00:00'),(19,9,-2,'Penjualan harian','2026-07-20 10:00:00'),(20,14,-3,'Penjualan harian','2026-07-22 10:00:00'),(21,1,30,'Restock mingguan','2026-07-25 00:00:00'),(22,2,30,'Restock mingguan','2026-07-25 00:00:00'),(23,5,20,'Restock mingguan','2026-07-25 00:00:00'),(24,6,15,'Restock mingguan','2026-07-25 00:00:00'),(25,9,20,'Restock mingguan','2026-07-25 00:00:00'),(26,13,-1,'Rusak/expired','2026-07-28 01:00:00'),(27,15,-2,'Penjualan harian','2026-07-30 10:00:00'),(28,1,40,'Restock Agustus','2026-08-01 00:00:00'),(29,2,40,'Restock Agustus','2026-08-01 00:00:00'),(30,5,30,'Restock Agustus','2026-08-01 00:00:00'),(31,6,20,'Restock Agustus','2026-08-01 00:00:00'),(32,7,20,'Restock Agustus','2026-08-01 00:00:00'),(33,9,25,'Restock Agustus','2026-08-01 00:00:00'),(34,10,20,'Restock Agustus','2026-08-01 00:00:00'),(35,13,15,'Restock Agustus','2026-08-01 00:00:00'),(36,14,40,'Restock Agustus','2026-08-01 00:00:00'),(37,15,20,'Restock Agustus','2026-08-01 00:00:00'),(38,1,-8,'Penjualan harian','2026-08-10 10:00:00'),(39,6,-6,'Penjualan harian','2026-08-10 10:00:00'),(40,13,-4,'Penjualan harian','2026-08-12 10:00:00'),(41,15,-6,'Penjualan harian','2026-08-13 10:00:00'),(42,1,-50,'manual adjustment','2026-08-16 13:52:35'),(43,2,-50,'Set habis (bulk)','2026-08-16 14:06:14'),(44,3,-30,'Set habis (bulk)','2026-08-16 14:06:14'),(45,4,-20,'Set habis (bulk)','2026-08-16 14:06:14'),(46,5,-40,'Set habis (bulk)','2026-08-16 14:06:14'),(47,6,-20,'Set habis (bulk)','2026-08-16 14:06:14'),(48,7,-30,'Set habis (bulk)','2026-08-16 14:06:14'),(49,8,-20,'Set habis (bulk)','2026-08-16 14:06:14'),(50,9,-40,'Set habis (bulk)','2026-08-16 14:06:14'),(51,10,-30,'Set habis (bulk)','2026-08-16 14:06:14'),(52,11,-20,'Set habis (bulk)','2026-08-16 14:06:14'),(53,12,-30,'Set habis (bulk)','2026-08-16 14:06:14'),(54,13,-20,'Set habis (bulk)','2026-08-16 14:06:14');
/*!40000 ALTER TABLE `inventory_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_items`
--

DROP TABLE IF EXISTS `order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `order_items` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` int(10) unsigned NOT NULL,
  `product_variant_id` int(10) unsigned DEFAULT NULL,
  `product_name` varchar(200) NOT NULL,
  `variant_label` varchar(100) NOT NULL,
  `quantity` int(10) unsigned NOT NULL DEFAULT 1,
  `unit_price` decimal(12,2) NOT NULL DEFAULT 0.00,
  `unit_cost` decimal(12,2) NOT NULL DEFAULT 0.00,
  `subtotal` decimal(14,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  KEY `fk_items_order` (`order_id`),
  KEY `fk_items_variant` (`product_variant_id`),
  CONSTRAINT `fk_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_items_variant` FOREIGN KEY (`product_variant_id`) REFERENCES `product_variants` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=80 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_items`
--

LOCK TABLES `order_items` WRITE;
/*!40000 ALTER TABLE `order_items` DISABLE KEYS */;
INSERT INTO `order_items` VALUES (1,1,1,'Kukus Original','Small',2,25000.00,12000.00,50000.00),(2,1,5,'Mentai Regular','Medium',1,34000.00,17000.00,34000.00),(3,2,4,'Kukus Original','Family Pack',1,58000.00,28000.00,58000.00),(4,2,9,'Cheese Cheddar','Small',1,31000.00,15000.00,31000.00),(5,3,4,'Kukus Original','Family Pack',1,58000.00,28000.00,58000.00),(6,4,11,'Cheese Cheddar','Family Pack',1,63000.00,31000.00,63000.00),(7,4,6,'Mentai Regular','Family Pack',1,60000.00,30000.00,60000.00),(8,5,6,'Mentai Regular','Family Pack',1,60000.00,30000.00,60000.00),(9,5,1,'Kukus Original','Small',1,25000.00,12000.00,25000.00),(10,5,2,'Kukus Original','Regular',1,28000.00,14000.00,28000.00),(11,6,10,'Cheese Cheddar','Medium',1,40000.00,20000.00,40000.00),(12,6,2,'Kukus Original','Regular',1,28000.00,14000.00,28000.00),(13,7,12,'Cheese Cheddar Mix Mentai','Medium',1,45000.00,22000.00,45000.00),(14,7,13,'Cheese Cheddar Mix Mentai','Family Pack',1,65000.00,32000.00,65000.00),(15,8,6,'Mentai Regular','Family Pack',1,60000.00,30000.00,60000.00),(16,8,2,'Kukus Original','Regular',1,28000.00,14000.00,28000.00),(17,9,3,'Kukus Original','Medium',1,43000.00,22000.00,43000.00),(18,10,14,'Frozen','10 pcs',2,44000.00,22000.00,88000.00),(19,10,15,'Frozen','20 pcs',1,80000.00,40000.00,80000.00),(20,11,7,'Mentai Mix Original','Medium',2,45000.00,22000.00,90000.00),(21,12,10,'Cheese Cheddar','Medium',2,40000.00,20000.00,80000.00),(22,13,4,'Kukus Original','Family Pack',1,58000.00,28000.00,58000.00),(23,14,11,'Cheese Cheddar','Family Pack',1,63000.00,31000.00,63000.00),(24,14,8,'Mentai Mix Original','Family Pack',1,58000.00,28000.00,58000.00),(25,15,14,'Frozen','10 pcs',1,44000.00,22000.00,44000.00),(26,16,15,'Frozen','20 pcs',2,80000.00,40000.00,160000.00),(27,16,1,'Kukus Original','Small',1,25000.00,12000.00,25000.00),(28,17,5,'Mentai Regular','Medium',2,34000.00,17000.00,68000.00),(29,18,12,'Cheese Cheddar Mix Mentai','Medium',2,45000.00,22000.00,90000.00),(30,19,6,'Mentai Regular','Family Pack',1,60000.00,30000.00,60000.00),(31,20,4,'Kukus Original','Family Pack',1,58000.00,28000.00,58000.00),(32,21,8,'Mentai Mix Original','Family Pack',2,58000.00,28000.00,116000.00),(33,22,6,'Mentai Regular','Family Pack',1,60000.00,30000.00,60000.00),(34,22,9,'Cheese Cheddar','Small',1,31000.00,15000.00,31000.00),(35,23,3,'Kukus Original','Medium',1,43000.00,22000.00,43000.00),(36,24,13,'Cheese Cheddar Mix Mentai','Family Pack',2,65000.00,32000.00,130000.00),(37,25,10,'Cheese Cheddar','Medium',1,40000.00,20000.00,40000.00),(38,26,11,'Cheese Cheddar','Family Pack',1,63000.00,31000.00,63000.00),(39,26,2,'Kukus Original','Regular',1,28000.00,14000.00,28000.00),(40,27,4,'Kukus Original','Family Pack',1,58000.00,28000.00,58000.00),(41,28,6,'Mentai Regular','Family Pack',1,60000.00,30000.00,60000.00),(42,28,9,'Cheese Cheddar','Small',1,31000.00,15000.00,31000.00),(43,29,8,'Mentai Mix Original','Family Pack',2,58000.00,28000.00,116000.00),(44,30,13,'Cheese Cheddar Mix Mentai','Family Pack',1,65000.00,32000.00,65000.00),(45,31,4,'Kukus Original','Family Pack',1,58000.00,28000.00,58000.00),(46,31,6,'Mentai Regular','Family Pack',1,60000.00,30000.00,60000.00),(47,32,5,'Mentai Regular','Medium',2,34000.00,17000.00,68000.00),(48,33,7,'Mentai Mix Original','Medium',2,45000.00,22000.00,90000.00),(49,33,9,'Cheese Cheddar','Small',1,31000.00,15000.00,31000.00),(50,33,2,'Kukus Original','Regular',1,28000.00,14000.00,28000.00),(51,34,1,'Kukus Original','Small',2,25000.00,12000.00,50000.00),(52,34,5,'Mentai Regular','Medium',1,34000.00,17000.00,34000.00),(53,35,13,'Cheese Cheddar Mix Mentai','Family Pack',1,65000.00,32000.00,65000.00),(54,35,6,'Mentai Regular','Family Pack',1,60000.00,30000.00,60000.00),(55,36,1,'Kukus Original','Small',2,25000.00,12000.00,50000.00),(56,37,15,'Frozen','20 pcs',2,80000.00,40000.00,160000.00),(57,37,2,'Kukus Original','Regular',1,28000.00,14000.00,28000.00),(58,38,9,'Cheese Cheddar','Small',1,31000.00,15000.00,31000.00),(59,38,6,'Mentai Regular','Family Pack',1,60000.00,30000.00,60000.00),(60,39,3,'Kukus Original','Medium',1,43000.00,22000.00,43000.00),(61,39,6,'Mentai Regular','Family Pack',1,60000.00,30000.00,60000.00),(62,40,13,'Cheese Cheddar Mix Mentai','Family Pack',1,65000.00,32000.00,65000.00),(63,40,15,'Frozen','20 pcs',1,80000.00,40000.00,80000.00),(64,41,15,'Frozen','20 pcs',1,80000.00,40000.00,80000.00),(65,42,11,'Cheese Cheddar','Family Pack',1,63000.00,31000.00,63000.00),(66,42,10,'Cheese Cheddar','Medium',1,40000.00,20000.00,40000.00),(67,42,9,'Cheese Cheddar','Small',1,31000.00,15000.00,31000.00),(68,43,14,'Frozen','10 pcs',2,44000.00,22000.00,88000.00),(69,43,15,'Frozen','20 pcs',1,80000.00,40000.00,80000.00),(70,44,2,'Kukus Original','Regular',2,28000.00,14000.00,56000.00),(71,45,13,'Cheese Cheddar Mix Mentai','Family Pack',2,65000.00,32000.00,130000.00),(72,45,12,'Cheese Cheddar Mix Mentai','Medium',1,45000.00,22000.00,45000.00),(73,45,1,'Kukus Original','Small',1,25000.00,12000.00,25000.00),(74,46,10,'Cheese Cheddar','Medium',1,40000.00,20000.00,40000.00),(75,46,9,'Cheese Cheddar','Small',1,31000.00,15000.00,31000.00),(76,47,7,'Mentai Mix Original','Medium',2,45000.00,22000.00,90000.00),(77,47,1,'Kukus Original','Small',1,25000.00,12000.00,25000.00),(78,48,3,'Kukus Original','Medium',1,43000.00,22000.00,43000.00),(79,49,15,'Frozen','20 pcs',2,80000.00,40000.00,160000.00);
/*!40000 ALTER TABLE `order_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `orders` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `order_number` varchar(50) NOT NULL,
  `customer_name` varchar(200) NOT NULL,
  `customer_phone` varchar(30) DEFAULT NULL,
  `customer_address` text DEFAULT NULL,
  `delivery_method` enum('Pickup','Delivery') NOT NULL DEFAULT 'Pickup',
  `payment_method` enum('Cash','Transfer','QRIS') NOT NULL DEFAULT 'Cash',
  `total_price` decimal(14,2) NOT NULL DEFAULT 0.00,
  `profit` decimal(14,2) NOT NULL DEFAULT 0.00,
  `status` enum('pending','confirmed','preparing','ready','delivered','cancelled') NOT NULL DEFAULT 'pending',
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_orders_number` (`order_number`),
  KEY `idx_orders_created_at` (`created_at`),
  KEY `idx_orders_status` (`status`)
) ENGINE=InnoDB AUTO_INCREMENT=50 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orders`
--

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
INSERT INTO `orders` VALUES (1,'ORD-20260101-001','Andi Wijaya','081234567890',NULL,'Pickup','Cash',86000.00,42000.00,'delivered',NULL,'2026-07-10 03:30:00'),(2,'ORD-20260101-002','Siti Rahma','081987654321',NULL,'Delivery','Transfer',103000.00,51000.00,'delivered',NULL,'2026-07-11 04:00:00'),(3,'ORD-20260101-003','Budi Santoso','082112345678',NULL,'Pickup','QRIS',58000.00,30000.00,'delivered',NULL,'2026-07-12 06:15:00'),(4,'ORD-20260101-004','Dewi Lestari','083456789012',NULL,'Delivery','Cash',125000.00,63000.00,'delivered',NULL,'2026-07-13 02:45:00'),(5,'ORD-20260101-005','Reza Firmansyah','085678901234',NULL,'Pickup','Transfer',90000.00,45000.00,'delivered',NULL,'2026-07-14 07:00:00'),(6,'ORD-20260101-006','Mega Putri','087890123456',NULL,'Pickup','QRIS',71000.00,35000.00,'delivered',NULL,'2026-07-15 03:00:00'),(7,'ORD-20260101-007','Hendra Kusuma','089012345678',NULL,'Delivery','Cash',138000.00,69000.00,'delivered',NULL,'2026-07-16 05:30:00'),(8,'ORD-20260101-008','Laila Nurhayati','081345678901',NULL,'Pickup','Transfer',80000.00,40000.00,'delivered',NULL,'2026-07-17 04:15:00'),(9,'ORD-20260101-009','Fajar Ramadan','082567890123',NULL,'Pickup','QRIS',43000.00,21000.00,'delivered',NULL,'2026-07-18 08:30:00'),(10,'ORD-20260101-010','Nur Azizah','083789012345',NULL,'Delivery','Cash',168000.00,84000.00,'delivered',NULL,'2026-07-19 03:00:00'),(11,'ORD-20260101-011','Ahmad Fauzi','085901234567',NULL,'Pickup','Transfer',106000.00,53000.00,'delivered',NULL,'2026-07-20 06:00:00'),(12,'ORD-20260101-012','Rina Maulida','087123456789',NULL,'Delivery','QRIS',85000.00,42000.00,'delivered',NULL,'2026-07-21 02:30:00'),(13,'ORD-20260101-013','Dimas Prasetyo','089234567890',NULL,'Pickup','Cash',58000.00,29000.00,'delivered',NULL,'2026-07-22 07:45:00'),(14,'ORD-20260101-014','Putri Handayani','081456789012',NULL,'Delivery','Transfer',120000.00,60000.00,'delivered',NULL,'2026-07-23 03:30:00'),(15,'ORD-20260101-015','Yoga Pratama','082678901234',NULL,'Pickup','QRIS',44000.00,22000.00,'delivered',NULL,'2026-07-24 04:00:00'),(16,'ORD-20260101-016','Citra Dewi','083890123456',NULL,'Delivery','Cash',195000.00,97000.00,'delivered',NULL,'2026-07-25 05:15:00'),(17,'ORD-20260101-017','Rizky Hidayat','085012345678',NULL,'Pickup','Transfer',68000.00,34000.00,'delivered',NULL,'2026-07-26 03:00:00'),(18,'ORD-20260101-018','Fitri Rahmawati','087234567890',NULL,'Pickup','QRIS',110000.00,55000.00,'delivered',NULL,'2026-07-27 07:30:00'),(19,'ORD-20260101-019','Arif Budiman','089456789012',NULL,'Delivery','Cash',80000.00,40000.00,'delivered',NULL,'2026-07-28 02:00:00'),(20,'ORD-20260101-020','Imas Sari','081678901234',NULL,'Pickup','Transfer',58000.00,29000.00,'delivered',NULL,'2026-07-29 06:45:00'),(21,'ORD-20260101-021','Deni Saputra','082890123456',NULL,'Delivery','QRIS',128000.00,64000.00,'delivered',NULL,'2026-07-30 04:30:00'),(22,'ORD-20260101-022','Novita Sari','083012345678',NULL,'Pickup','Cash',90000.00,45000.00,'delivered',NULL,'2026-07-31 03:00:00'),(23,'ORD-20260101-023','Gilang Ramadan','085234567890',NULL,'Pickup','Transfer',43000.00,21000.00,'delivered',NULL,'2026-08-01 07:00:00'),(24,'ORD-20260101-024','Wulan Sari','087456789012',NULL,'Delivery','QRIS',155000.00,77000.00,'delivered',NULL,'2026-08-02 02:30:00'),(25,'ORD-20260101-025','Bagas Adi','089678901234',NULL,'Pickup','Cash',71000.00,35000.00,'delivered',NULL,'2026-08-03 05:00:00'),(26,'ORD-20260101-026','Sinta Dewi','081890123456',NULL,'Delivery','Transfer',103000.00,51000.00,'delivered',NULL,'2026-08-04 03:30:00'),(27,'ORD-20260101-027','Roni Kusuma','082012345678',NULL,'Pickup','QRIS',58000.00,29000.00,'delivered',NULL,'2026-08-05 08:00:00'),(28,'ORD-20260101-028','Anisa Rahma','083234567890',NULL,'Pickup','Cash',80000.00,40000.00,'delivered',NULL,'2026-08-06 04:00:00'),(29,'ORD-20260101-029','Hadi Santoso','085456789012',NULL,'Delivery','Transfer',143000.00,71000.00,'delivered',NULL,'2026-08-07 02:00:00'),(30,'ORD-20260101-030','Lina Marta','087678901234',NULL,'Pickup','QRIS',65000.00,32000.00,'pending',NULL,'2026-08-08 01:00:00'),(31,'ORD-20260809-001','Rizal Mahendra','081200001111','Jl. Soekarno-Hatta 25, Malang','Delivery','Transfer',118000.00,59000.00,'delivered',NULL,'2026-08-09 02:15:00'),(32,'ORD-20260809-002','Kartika Sari','081200002222',NULL,'Pickup','QRIS',68000.00,34000.00,'delivered',NULL,'2026-08-09 04:30:00'),(33,'ORD-20260810-001','Agus Prasetyo','081200003333','Jl. Ijen 12, Malang','Delivery','Transfer',151000.00,75000.00,'delivered','Extra saus mentai','2026-08-10 03:00:00'),(34,'ORD-20260810-002','Maya Indah','081200004444',NULL,'Pickup','Cash',86000.00,43000.00,'delivered',NULL,'2026-08-10 06:45:00'),(35,'ORD-20260810-003','Fauzan Akbar','081200005555','Perum Griya Shanta B-10, Malang','Delivery','QRIS',125000.00,62000.00,'delivered',NULL,'2026-08-10 09:00:00'),(36,'ORD-20260811-001','Lina Marlina','081200006666',NULL,'Pickup','Cash',50000.00,26000.00,'delivered',NULL,'2026-08-11 02:00:00'),(37,'ORD-20260811-002','Tono Sugiarto','081200007777','Jl. Veteran 88, Malang','Delivery','Transfer',186000.00,93000.00,'delivered','Tolong bungkus terpisah','2026-08-11 04:30:00'),(38,'ORD-20260811-003','Nadia Putri','081200008888',NULL,'Pickup','QRIS',91000.00,45000.00,'delivered',NULL,'2026-08-11 07:15:00'),(39,'ORD-20260812-001','Kevin Saputra','081200009999','Jl. Kawi 5, Malang','Delivery','Cash',103000.00,51000.00,'delivered',NULL,'2026-08-12 02:30:00'),(40,'ORD-20260812-002','Ratna Dewi','081200010000',NULL,'Pickup','Transfer',145000.00,72000.00,'delivered','Minta plastik tambahan','2026-08-12 05:00:00'),(41,'ORD-20260812-003','Irfan Hakim','081200011111','Jl. Dieng 17, Malang','Delivery','QRIS',80000.00,40000.00,'delivered',NULL,'2026-08-12 08:30:00'),(42,'ORD-20260813-001','Sari Mulyani','081200012222',NULL,'Pickup','Cash',134000.00,67000.00,'delivered',NULL,'2026-08-13 01:45:00'),(43,'ORD-20260813-002','Joko Widodo','081200013333','Jl. Simpang Borobudur 3, Malang','Delivery','Transfer',168000.00,84000.00,'delivered',NULL,'2026-08-13 04:00:00'),(44,'ORD-20260813-003','Ayu Lestari','081200014444',NULL,'Pickup','QRIS',56000.00,28000.00,'delivered',NULL,'2026-08-13 07:30:00'),(45,'ORD-20260814-001','Bambang Sutrisno','081200015555','Jl. Blimbing Indah A-5, Malang','Delivery','Cash',195000.00,97000.00,'confirmed','Kirim jam 11 siang','2026-08-14 01:00:00'),(46,'ORD-20260814-002','Eka Safitri','081200016666',NULL,'Pickup','Transfer',71000.00,35000.00,'confirmed',NULL,'2026-08-14 02:30:00'),(47,'ORD-20260814-003','Doni Firmansyah','081200017777','Jl. Sulfat 44, Malang','Delivery','QRIS',110000.00,55000.00,'preparing','Extra keju','2026-08-14 03:15:00'),(48,'ORD-20260814-004','Winda Kusuma','081200018888',NULL,'Pickup','Cash',43000.00,21000.00,'pending',NULL,'2026-08-14 04:00:00'),(49,'ORD-20260814-005','Rudi Hartono','081200019999','Jl. Arjuno 7, Malang','Delivery','Transfer',160000.00,80000.00,'pending','Pesanan untuk acara kantor','2026-08-14 05:30:00');
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `out_of_stock_settings`
--

DROP TABLE IF EXISTS `out_of_stock_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `out_of_stock_settings` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `variant_id` int(10) unsigned NOT NULL,
  `product_id` int(10) unsigned NOT NULL,
  `message` varchar(500) DEFAULT NULL,
  `restock_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_variant` (`variant_id`),
  KEY `idx_product` (`product_id`),
  CONSTRAINT `fk_oos_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_oos_variant` FOREIGN KEY (`variant_id`) REFERENCES `product_variants` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `out_of_stock_settings`
--

LOCK TABLES `out_of_stock_settings` WRITE;
/*!40000 ALTER TABLE `out_of_stock_settings` DISABLE KEYS */;
/*!40000 ALTER TABLE `out_of_stock_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_variants`
--

DROP TABLE IF EXISTS `product_variants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `product_variants` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `product_id` int(10) unsigned NOT NULL,
  `label` varchar(100) NOT NULL,
  `pcs` varchar(50) NOT NULL,
  `price` decimal(12,2) NOT NULL DEFAULT 0.00,
  `cost_price` decimal(12,2) NOT NULL DEFAULT 0.00 COMMENT 'HPP / cost price for profit calculation',
  `stock` int(11) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_variants_product` (`product_id`),
  CONSTRAINT `fk_variants_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_variants`
--

LOCK TABLES `product_variants` WRITE;
/*!40000 ALTER TABLE `product_variants` DISABLE KEYS */;
INSERT INTO `product_variants` VALUES (1,1,'Small','5 pcs',25000.00,12000.00,0,'2026-08-16 01:45:19'),(2,1,'Regular','6 pcs',28000.00,14000.00,0,'2026-08-16 01:45:19'),(3,1,'Medium','10 pcs',43000.00,22000.00,0,'2026-08-16 01:45:19'),(4,1,'Family Pack','12 pcs',58000.00,28000.00,0,'2026-08-16 01:45:19'),(5,2,'Medium','6 pcs',34000.00,17000.00,0,'2026-08-16 01:45:19'),(6,2,'Family Pack','12 pcs',60000.00,30000.00,0,'2026-08-16 01:45:19'),(7,3,'Medium','6 pcs',45000.00,22000.00,0,'2026-08-16 01:45:19'),(8,3,'Family Pack','12 pcs',58000.00,28000.00,0,'2026-08-16 01:45:19'),(9,4,'Small','4 pcs',31000.00,15000.00,0,'2026-08-16 01:45:19'),(10,4,'Medium','6 pcs',40000.00,20000.00,0,'2026-08-16 01:45:19'),(11,4,'Family Pack','12 pcs',63000.00,31000.00,0,'2026-08-16 01:45:19'),(12,5,'Medium','6 pcs',45000.00,22000.00,0,'2026-08-16 01:45:19'),(13,5,'Family Pack','12 pcs',65000.00,32000.00,0,'2026-08-16 01:45:19'),(14,6,'10 pcs','10 pcs',44000.00,22000.00,60,'2026-08-16 01:45:19'),(15,6,'20 pcs','20 pcs',80000.00,40000.00,30,'2026-08-16 01:45:19');
/*!40000 ALTER TABLE `product_variants` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `products` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(200) NOT NULL,
  `photo_url` varchar(500) DEFAULT NULL,
  `category_id` int(10) unsigned NOT NULL,
  `description` text DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_products_category` (`category_id`),
  CONSTRAINT `fk_products_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (1,'Kukus Original','https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400&h=300&fit=crop',1,'Dimsum kukus original dengan isian daging pilihan yang lembut dan gurih. Dibuat dari bahan-bahan segar pilihan tanpa MSG.',1,'2026-08-16 01:45:19','2026-08-16 01:45:19'),(2,'Mentai Regular','https://images.unsplash.com/photo-1582482067920-f30e1f5ea75c?w=400&h=300&fit=crop',2,'Dimsum dengan saus mentai creamy yang kaya rasa, dibakar sempurna hingga kecoklatan.',1,'2026-08-16 01:45:19','2026-08-16 01:45:19'),(3,'Mentai Mix Original','https://images.unsplash.com/photo-1569050467447-ce54b3bbc37d?w=400&h=300&fit=crop',2,'Perpaduan sempurna dimsum original dengan topping mentai yang creamy dan lezat.',1,'2026-08-16 01:45:19','2026-08-16 01:45:19'),(4,'Cheese Cheddar','https://images.unsplash.com/photo-1571805529673-0f56b922b359?w=400&h=300&fit=crop',3,'Dimsum dengan lelehan keju cheddar premium yang gurih dan creamy di setiap gigitannya.',1,'2026-08-16 01:45:19','2026-08-16 01:45:19'),(5,'Cheese Cheddar Mix Mentai','https://images.unsplash.com/photo-1615361200141-f45040f367be?w=400&h=300&fit=crop',3,'Kombinasi istimewa keju cheddar dan mentai yang menciptakan cita rasa premium yang tak tertandingi.',1,'2026-08-16 01:45:19','2026-08-16 01:45:19'),(6,'Frozen','https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=400&h=300&fit=crop',4,'Dimsum beku siap masak untuk stok di rumah. Praktis dan tetap lezat kapan saja.',1,'2026-08-16 01:45:19','2026-08-16 01:45:19');
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `promotion_products`
--

DROP TABLE IF EXISTS `promotion_products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `promotion_products` (
  `promotion_id` int(10) unsigned NOT NULL,
  `product_id` int(10) unsigned NOT NULL,
  PRIMARY KEY (`promotion_id`,`product_id`),
  KEY `fk_pp_product` (`product_id`),
  CONSTRAINT `fk_pp_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pp_promotion` FOREIGN KEY (`promotion_id`) REFERENCES `promotions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `promotion_products`
--

LOCK TABLES `promotion_products` WRITE;
/*!40000 ALTER TABLE `promotion_products` DISABLE KEYS */;
/*!40000 ALTER TABLE `promotion_products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `promotion_variants`
--

DROP TABLE IF EXISTS `promotion_variants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `promotion_variants` (
  `promotion_id` int(10) unsigned NOT NULL,
  `product_variant_id` int(10) unsigned NOT NULL,
  PRIMARY KEY (`promotion_id`,`product_variant_id`),
  KEY `fk_pv_variant` (`product_variant_id`),
  CONSTRAINT `fk_pv_promotion` FOREIGN KEY (`promotion_id`) REFERENCES `promotions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pv_variant` FOREIGN KEY (`product_variant_id`) REFERENCES `product_variants` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `promotion_variants`
--

LOCK TABLES `promotion_variants` WRITE;
/*!40000 ALTER TABLE `promotion_variants` DISABLE KEYS */;
INSERT INTO `promotion_variants` VALUES (4,2),(4,4),(4,5),(4,6),(4,8),(4,10),(4,11);
/*!40000 ALTER TABLE `promotion_variants` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `promotions`
--

DROP TABLE IF EXISTS `promotions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `promotions` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(200) NOT NULL,
  `description` text DEFAULT NULL,
  `discount_type` enum('percent','fixed') NOT NULL DEFAULT 'percent',
  `discount_value` decimal(10,2) NOT NULL DEFAULT 0.00,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_promotions_dates` (`start_date`,`end_date`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `promotions`
--

LOCK TABLES `promotions` WRITE;
/*!40000 ALTER TABLE `promotions` DISABLE KEYS */;
INSERT INTO `promotions` VALUES (4,'Spesial Promo Merdeka','','percent',10.00,'2026-08-15','2026-08-17',1,'2026-08-16 02:00:00');
/*!40000 ALTER TABLE `promotions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `shipping_zones`
--

DROP TABLE IF EXISTS `shipping_zones`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `shipping_zones` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `zone_name` varchar(200) NOT NULL,
  `shipping_cost` decimal(12,2) NOT NULL DEFAULT 0.00,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `shipping_zones`
--

LOCK TABLES `shipping_zones` WRITE;
/*!40000 ALTER TABLE `shipping_zones` DISABLE KEYS */;
INSERT INTO `shipping_zones` VALUES (1,'Kota Malang',10000.00,'2026-08-16 01:45:19'),(2,'Kab. Malang',15000.00,'2026-08-16 01:45:19'),(3,'Kota Batu',20000.00,'2026-08-16 01:45:19'),(4,'Pasuruan',25000.00,'2026-08-16 01:45:19'),(5,'Surabaya',35000.00,'2026-08-16 01:45:19'),(6,'Sidoarjo',30000.00,'2026-08-16 01:45:19'),(7,'Gresik',40000.00,'2026-08-16 01:45:19');
/*!40000 ALTER TABLE `shipping_zones` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `site_settings`
--

DROP TABLE IF EXISTS `site_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `site_settings` (
  `key` varchar(100) NOT NULL,
  `value` text DEFAULT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `site_settings`
--

LOCK TABLES `site_settings` WRITE;
/*!40000 ALTER TABLE `site_settings` DISABLE KEYS */;
INSERT INTO `site_settings` VALUES ('maintenance_mode','true'),('store_closed','false'),('store_closed_message','Toko sedang tutup'),('store_reopen_at','2026-08-18T06:00');
/*!40000 ALTER TABLE `site_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary table structure for view `v_daily_sales`
--

DROP TABLE IF EXISTS `v_daily_sales`;
/*!50001 DROP VIEW IF EXISTS `v_daily_sales`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `v_daily_sales` AS SELECT
 1 AS `sale_date`,
  1 AS `order_count`,
  1 AS `total_revenue`,
  1 AS `total_profit` */;
SET character_set_client = @saved_cs_client;

--
-- Temporary table structure for view `v_monthly_sales`
--

DROP TABLE IF EXISTS `v_monthly_sales`;
/*!50001 DROP VIEW IF EXISTS `v_monthly_sales`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `v_monthly_sales` AS SELECT
 1 AS `year_month`,
  1 AS `order_count`,
  1 AS `total_revenue`,
  1 AS `total_profit` */;
SET character_set_client = @saved_cs_client;

--
-- Temporary table structure for view `v_top_variants`
--

DROP TABLE IF EXISTS `v_top_variants`;
/*!50001 DROP VIEW IF EXISTS `v_top_variants`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `v_top_variants` AS SELECT
 1 AS `variant_id`,
  1 AS `product_name`,
  1 AS `category_name`,
  1 AS `variant_label`,
  1 AS `pcs`,
  1 AS `total_sold`,
  1 AS `total_revenue` */;
SET character_set_client = @saved_cs_client;

--
-- Temporary table structure for view `v_weekly_sales`
--

DROP TABLE IF EXISTS `v_weekly_sales`;
/*!50001 DROP VIEW IF EXISTS `v_weekly_sales`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `v_weekly_sales` AS SELECT
 1 AS `year_week`,
  1 AS `week_start`,
  1 AS `order_count`,
  1 AS `total_revenue`,
  1 AS `total_profit` */;
SET character_set_client = @saved_cs_client;

--
-- Dumping routines for database 'baba_abdullah_kitchen'
--

--
-- Final view structure for view `v_daily_sales`
--

/*!50001 DROP VIEW IF EXISTS `v_daily_sales`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_daily_sales` AS select cast(`orders`.`created_at` as date) AS `sale_date`,count(0) AS `order_count`,sum(`orders`.`total_price`) AS `total_revenue`,sum(`orders`.`profit`) AS `total_profit` from `orders` where `orders`.`status` <> 'cancelled' group by cast(`orders`.`created_at` as date) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_monthly_sales`
--

/*!50001 DROP VIEW IF EXISTS `v_monthly_sales`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_monthly_sales` AS select date_format(`orders`.`created_at`,'%Y-%m') AS `year_month`,count(0) AS `order_count`,sum(`orders`.`total_price`) AS `total_revenue`,sum(`orders`.`profit`) AS `total_profit` from `orders` where `orders`.`status` <> 'cancelled' group by date_format(`orders`.`created_at`,'%Y-%m') */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_top_variants`
--

/*!50001 DROP VIEW IF EXISTS `v_top_variants`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_top_variants` AS select `pv`.`id` AS `variant_id`,`p`.`name` AS `product_name`,`c`.`name` AS `category_name`,`pv`.`label` AS `variant_label`,`pv`.`pcs` AS `pcs`,sum(`oi`.`quantity`) AS `total_sold`,sum(`oi`.`subtotal`) AS `total_revenue` from ((((`order_items` `oi` join `product_variants` `pv` on(`pv`.`id` = `oi`.`product_variant_id`)) join `products` `p` on(`p`.`id` = `pv`.`product_id`)) join `categories` `c` on(`c`.`id` = `p`.`category_id`)) join `orders` `o` on(`o`.`id` = `oi`.`order_id`)) where `o`.`status` <> 'cancelled' group by `pv`.`id`,`p`.`name`,`c`.`name`,`pv`.`label`,`pv`.`pcs` order by sum(`oi`.`quantity`) desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_weekly_sales`
--

/*!50001 DROP VIEW IF EXISTS `v_weekly_sales`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_weekly_sales` AS select yearweek(`orders`.`created_at`,1) AS `year_week`,min(cast(`orders`.`created_at` as date)) AS `week_start`,count(0) AS `order_count`,sum(`orders`.`total_price`) AS `total_revenue`,sum(`orders`.`profit`) AS `total_profit` from `orders` where `orders`.`status` <> 'cancelled' group by yearweek(`orders`.`created_at`,1) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-19  0:43:12
