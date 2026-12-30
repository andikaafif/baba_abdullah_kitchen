-- ============================================================
-- Baba Abdullah Kitchen — MySQL Database Schema
-- Compatible with phpMyAdmin / MySQL 5.7+
-- ============================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+07:00";

CREATE DATABASE IF NOT EXISTS `baba_abdullah_kitchen`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `baba_abdullah_kitchen`;

-- ------------------------------------------------------------
-- Catalog hierarchy
--
--   Category > Subcategory > Product > (product x variant) > Variant
--                                                            library
--   plus Add-ons and Packages (bundles of real product variants)
--
-- A subcategory is optional: a product sits either under one of its
-- category's subcategories, or directly under the category itself.
-- A variant ("6 pcs") is defined ONCE in `variants` and reused by
-- every product, so labels can never drift apart between products.
-- `product_variants` is therefore a LINK row: it says "product X is
-- sold in variant Y at this price and stock".
-- ------------------------------------------------------------

-- ------------------------------------------------------------
-- Table: categories
-- ------------------------------------------------------------
CREATE TABLE `categories` (
  `id`         INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  `name`       VARCHAR(100)     NOT NULL,
  `slug`       VARCHAR(100)     NOT NULL,
  `sort_order` INT              NOT NULL DEFAULT 0,
  `is_active`  TINYINT(1)       NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: subcategories
-- ------------------------------------------------------------
CREATE TABLE `subcategories` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id` INT UNSIGNED NOT NULL,
  `name`        VARCHAR(100) NOT NULL,
  `slug`        VARCHAR(100) NOT NULL,
  `sort_order`  INT          NOT NULL DEFAULT 0,
  `is_active`   TINYINT(1)   NOT NULL DEFAULT 1,
  `created_at`  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_subcategories_slug` (`category_id`, `slug`),
  KEY `fk_subcategories_category` (`category_id`),
  CONSTRAINT `fk_subcategories_category`
    FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: products
-- ------------------------------------------------------------
CREATE TABLE `products` (
  `id`             INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  `name`           VARCHAR(200)     NOT NULL,
  `photo_url`      VARCHAR(500)              DEFAULT NULL,
  `category_id`    INT UNSIGNED     NOT NULL,
  `subcategory_id` INT UNSIGNED              DEFAULT NULL,
  `description`    TEXT                      DEFAULT NULL,
  `is_active`      TINYINT(1)       NOT NULL DEFAULT 1,
  `created_at`     TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`     TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_products_category` (`category_id`),
  KEY `fk_products_subcategory` (`subcategory_id`),
  CONSTRAINT `fk_products_category`
    FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_products_subcategory`
    FOREIGN KEY (`subcategory_id`) REFERENCES `subcategories` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: variants  (the SHARED variant library)
-- ------------------------------------------------------------
CREATE TABLE `variants` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`       VARCHAR(50)  NOT NULL COMMENT 'display label, e.g. "6 pcs"',
  `pcs`        INT UNSIGNED          DEFAULT NULL COMMENT 'numeric piece count, for sorting/reporting',
  `sort_order` INT          NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_variants_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: product_variants  (product x variant LINK row)
--   Everything that references a sellable item — order_items,
--   inventory_logs, promotion_variants, out_of_stock_settings —
--   points at this table's `id`.
-- ------------------------------------------------------------
CREATE TABLE `product_variants` (
  `id`         INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED     NOT NULL,
  `variant_id` INT UNSIGNED     NOT NULL,
  `price`      DECIMAL(12,2)    NOT NULL DEFAULT 0.00,
  `cost_price` DECIMAL(12,2)    NOT NULL DEFAULT 0.00 COMMENT 'HPP / cost price for profit calculation',
  `stock`      INT              NOT NULL DEFAULT 0 COMMENT 'stock on hand, counted in PIECES',
  `stock_per_sale` INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'pieces consumed per 1 sold unit; 1 = per-serving item',
  `created_at` TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_product_variants_pair` (`product_id`, `variant_id`),
  KEY `fk_pv_product` (`product_id`),
  KEY `fk_pv_variant_lib` (`variant_id`),
  CONSTRAINT `fk_pv_product`
    FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pv_variant_lib`
    FOREIGN KEY (`variant_id`) REFERENCES `variants` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: addons
-- ------------------------------------------------------------
CREATE TABLE `addons` (
  `id`         INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `name`       VARCHAR(100)  NOT NULL,
  `price`      DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `cost_price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `is_active`  TINYINT(1)    NOT NULL DEFAULT 1,
  `sort_order` INT           NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_addons_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: product_addons  (which products may offer which add-on)
-- ------------------------------------------------------------
CREATE TABLE `product_addons` (
  `product_id` INT UNSIGNED NOT NULL,
  `addon_id`   INT UNSIGNED NOT NULL,
  PRIMARY KEY (`product_id`, `addon_id`),
  KEY `fk_pa_addon` (`addon_id`),
  CONSTRAINT `fk_pa_product`
    FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pa_addon`
    FOREIGN KEY (`addon_id`) REFERENCES `addons` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: packages  (a bundle priced on its own)
-- ------------------------------------------------------------
CREATE TABLE `packages` (
  `id`          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `name`        VARCHAR(200)  NOT NULL,
  `photo_url`   VARCHAR(500)           DEFAULT NULL,
  `description` TEXT                   DEFAULT NULL,
  `price`       DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `cost_price`  DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `is_active`   TINYINT(1)    NOT NULL DEFAULT 1,
  `sort_order`  INT           NOT NULL DEFAULT 0,
  `created_at`  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: package_items  (what is inside a package)
--   Points at real product variants, so selling a package can draw
--   down the stock of everything inside it.
-- ------------------------------------------------------------
CREATE TABLE `package_items` (
  `id`                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `package_id`         INT UNSIGNED NOT NULL,
  `product_variant_id` INT UNSIGNED NOT NULL,
  `quantity`           INT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_package_item` (`package_id`, `product_variant_id`),
  KEY `fk_pi_pv` (`product_variant_id`),
  CONSTRAINT `fk_pi_package`
    FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pi_pv`
    FOREIGN KEY (`product_variant_id`) REFERENCES `product_variants` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: orders
-- ------------------------------------------------------------
CREATE TABLE `orders` (
  `id`               INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  `order_number`     VARCHAR(50)      NOT NULL,
  `customer_name`    VARCHAR(200)     NOT NULL,
  `customer_phone`   VARCHAR(30)               DEFAULT NULL,
  `customer_address` TEXT                       DEFAULT NULL,
  `delivery_method`  ENUM('Pickup','Delivery') NOT NULL DEFAULT 'Pickup',
  `payment_method`   ENUM('Cash','Transfer','QRIS') NOT NULL DEFAULT 'Cash',
  `total_price`      DECIMAL(14,2)    NOT NULL DEFAULT 0.00,
  `profit`           DECIMAL(14,2)    NOT NULL DEFAULT 0.00,
  `status`           ENUM('pending','confirmed','preparing','ready','delivered','cancelled')
                                      NOT NULL DEFAULT 'pending',
  `notes`            TEXT                       DEFAULT NULL,
  `created_at`       TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_orders_number` (`order_number`),
  KEY `idx_orders_created_at` (`created_at`),
  KEY `idx_orders_status`     (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: order_items
-- ------------------------------------------------------------
CREATE TABLE `order_items` (
  `id`                  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `order_id`            INT UNSIGNED  NOT NULL,
  `product_variant_id`  INT UNSIGNED           DEFAULT NULL,
  `product_name`        VARCHAR(200)  NOT NULL,
  `variant_label`       VARCHAR(100)  NOT NULL,
  `quantity`            INT UNSIGNED  NOT NULL DEFAULT 1 COMMENT 'units sold (packs/servings), what the customer picked',
  `stock_qty`           INT UNSIGNED  NOT NULL DEFAULT 0 COMMENT 'stock pieces deducted = quantity * stock_per_sale',
  `unit_price`          DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `unit_cost`           DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `subtotal`            DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  KEY `fk_items_order`   (`order_id`),
  KEY `fk_items_variant` (`product_variant_id`),
  CONSTRAINT `fk_items_order`
    FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_items_variant`
    FOREIGN KEY (`product_variant_id`) REFERENCES `product_variants` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: promotions
-- ------------------------------------------------------------
CREATE TABLE `promotions` (
  `id`             INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  `name`           VARCHAR(200)     NOT NULL,
  `description`    TEXT                       DEFAULT NULL,
  `discount_type`  ENUM('percent','fixed')    NOT NULL DEFAULT 'percent',
  `discount_value` DECIMAL(10,2)    NOT NULL DEFAULT 0.00,
  `start_date`     DATE                       NOT NULL,
  `end_date`       DATE                       NOT NULL,
  `is_active`      TINYINT(1)       NOT NULL DEFAULT 1,
  `created_at`     TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_promotions_dates` (`start_date`, `end_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: promotion_products  (pivot)
-- ------------------------------------------------------------
CREATE TABLE `promotion_products` (
  `promotion_id` INT UNSIGNED NOT NULL,
  `product_id`   INT UNSIGNED NOT NULL,
  PRIMARY KEY (`promotion_id`, `product_id`),
  KEY `fk_pp_product` (`product_id`),
  CONSTRAINT `fk_pp_promotion`
    FOREIGN KEY (`promotion_id`) REFERENCES `promotions` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pp_product`
    FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: promotion_variants  (pivot — variant-level promos)
-- ------------------------------------------------------------
CREATE TABLE `promotion_variants` (
  `promotion_id`       INT UNSIGNED NOT NULL,
  `product_variant_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`promotion_id`, `product_variant_id`),
  KEY `fk_pv_variant` (`product_variant_id`),
  CONSTRAINT `fk_pv_promotion`
    FOREIGN KEY (`promotion_id`) REFERENCES `promotions` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pv_variant`
    FOREIGN KEY (`product_variant_id`) REFERENCES `product_variants` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: inventory_logs
-- ------------------------------------------------------------
CREATE TABLE `inventory_logs` (
  `id`                  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `product_variant_id`  INT UNSIGNED  NOT NULL,
  `change_qty`          INT           NOT NULL COMMENT 'positive=restock, negative=sale/adjustment',
  `reason`              VARCHAR(255)           DEFAULT NULL,
  `created_at`          TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_invlog_variant` (`product_variant_id`),
  CONSTRAINT `fk_invlog_variant`
    FOREIGN KEY (`product_variant_id`) REFERENCES `product_variants` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: admin_users
-- ------------------------------------------------------------
CREATE TABLE `admin_users` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username`   VARCHAR(100) NOT NULL,
  `password`   VARCHAR(255) NOT NULL COMMENT 'bcrypt hash',
  `created_at` TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: expenses
-- ------------------------------------------------------------
CREATE TABLE `expenses` (
  `id`             INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  `purpose`        VARCHAR(255)     NOT NULL COMMENT 'Purpose/description of the expense',
  `quantity`       INT UNSIGNED     NOT NULL DEFAULT 1,
  `original_price` DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
  `expense_date`   DATE             NULL COMMENT 'When the expense happened; NULL falls back to created_at',
  `expense_cost`   DECIMAL(14,2)   GENERATED ALWAYS AS (`original_price` * `quantity`) STORED,
  `created_at`     TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_expenses_created_at` (`created_at`),
  KEY `idx_expenses_expense_date` (`expense_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: shipping_zones
-- ------------------------------------------------------------
CREATE TABLE `shipping_zones` (
  `id`            INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  `zone_name`     VARCHAR(200)     NOT NULL,
  `shipping_cost` DECIMAL(12,2)    NOT NULL DEFAULT 0.00,
  `created_at`    TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: site_settings
-- ------------------------------------------------------------
CREATE TABLE `site_settings` (
  `key`   VARCHAR(100) NOT NULL,
  `value` TEXT         DEFAULT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `site_settings` (`key`, `value`) VALUES ('maintenance_mode', 'false');

-- ============================================================
-- VIEWS
-- ============================================================

CREATE OR REPLACE VIEW `v_daily_sales` AS
SELECT
  DATE(`created_at`)      AS `sale_date`,
  COUNT(*)                AS `order_count`,
  SUM(`total_price`)      AS `total_revenue`,
  SUM(`profit`)           AS `total_profit`
FROM `orders`
WHERE `status` NOT IN ('cancelled')
GROUP BY DATE(`created_at`);

CREATE OR REPLACE VIEW `v_weekly_sales` AS
SELECT
  YEARWEEK(`created_at`, 1)  AS `year_week`,
  MIN(DATE(`created_at`))    AS `week_start`,
  COUNT(*)                   AS `order_count`,
  SUM(`total_price`)         AS `total_revenue`,
  SUM(`profit`)              AS `total_profit`
FROM `orders`
WHERE `status` NOT IN ('cancelled')
GROUP BY YEARWEEK(`created_at`, 1);

CREATE OR REPLACE VIEW `v_monthly_sales` AS
SELECT
  DATE_FORMAT(`created_at`, '%Y-%m')  AS `year_month`,
  COUNT(*)                            AS `order_count`,
  SUM(`total_price`)                  AS `total_revenue`,
  SUM(`profit`)                       AS `total_profit`
FROM `orders`
WHERE `status` NOT IN ('cancelled')
GROUP BY DATE_FORMAT(`created_at`, '%Y-%m');

CREATE OR REPLACE VIEW `v_top_variants` AS
SELECT
  pv.`id`              AS `variant_id`,
  p.`name`             AS `product_name`,
  c.`name`             AS `category_name`,
  s.`name`             AS `subcategory_name`,
  v.`name`             AS `variant_label`,
  v.`pcs`              AS `pcs`,
  SUM(oi.`stock_qty`)  AS `total_sold`,
  SUM(oi.`quantity`)   AS `total_units_sold`,
  SUM(oi.`subtotal`)   AS `total_revenue`
FROM `order_items` oi
JOIN `product_variants` pv ON pv.`id` = oi.`product_variant_id`
JOIN `products`          p  ON p.`id`  = pv.`product_id`
JOIN `variants`          v  ON v.`id`  = pv.`variant_id`
JOIN `categories`        c  ON c.`id`  = p.`category_id`
LEFT JOIN `subcategories` s ON s.`id`  = p.`subcategory_id`
JOIN `orders`            o  ON o.`id`  = oi.`order_id`
WHERE o.`status` NOT IN ('cancelled')
GROUP BY pv.`id`, p.`name`, c.`name`, s.`name`, v.`name`, v.`pcs`
ORDER BY `total_sold` DESC;

-- ============================================================
-- SAMPLE DATA
-- ============================================================

-- Categories
INSERT INTO `categories` (`name`, `slug`, `sort_order`) VALUES
  ('Dimsum',  'dimsum',  1),
  ('Nasi',    'nasi',    2),
  ('Minuman', 'minuman', 3);

-- Subcategories (only where they actually apply — Minuman has none)
INSERT INTO `subcategories` (`category_id`, `name`, `slug`, `sort_order`) VALUES
  (1, 'Original',    'original',    1),
  (1, 'Mentai',      'mentai',      2),
  (2, 'Nasi Mandhi', 'nasi-mandhi', 1);

-- Shared variant library — defined once, reused by every product
INSERT INTO `variants` (`name`, `pcs`, `sort_order`) VALUES
  ('4 pcs',   4,  1),
  ('6 pcs',   6,  2),
  ('12 pcs', 12,  3),
  ('Regular', 1,  4);

-- Products
INSERT INTO `products` (`name`, `photo_url`, `category_id`, `subcategory_id`, `description`) VALUES
  ('Dimsum Original', 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400&h=300&fit=crop', 1, 1,
   'Dim sum kukus original dengan isian daging pilihan yang lembut dan gurih, tanpa MSG.'),
  ('Dimsum Mentai', 'https://images.unsplash.com/photo-1582482067920-f30e1f5ea75c?w=400&h=300&fit=crop', 1, 2,
   'Dim sum dengan saus mentai creamy yang kaya rasa, dibakar sempurna hingga kecoklatan.'),
  ('Nasi Mandhi Ayam', 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=400&h=300&fit=crop', 2, 3,
   'Nasi mandhi aromatik dengan ayam berbumbu rempah, disajikan hangat.'),
  ('Es Teh Manis', 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&h=300&fit=crop', 3, NULL,
   'Es teh manis segar, teman makan yang pas.');

-- Product x Variant links (price, cost_price, stock per product)
-- `stock` is counted in PIECES. `stock_per_sale` is how many pieces one
-- sold unit draws out — dimsum is sold by the piece (4/6/12), while nasi
-- and drinks are per-serving (1).
-- product_id -> variant_id (1=4 pcs, 2=6 pcs, 3=12 pcs, 4=Regular)
INSERT INTO `product_variants` (`product_id`, `variant_id`, `price`, `cost_price`, `stock`, `stock_per_sale`) VALUES
  -- Dimsum Original (id=1)
  (1, 1, 28000, 15000, 40,  4),
  (1, 2, 38000, 20000, 35,  6),
  (1, 3, 70000, 38000, 15, 12),
  -- Dimsum Mentai (id=2)
  (2, 1, 31000, 17000, 40,  4),
  (2, 2, 45000, 25000, 30,  6),
  (2, 3, 85000, 47000, 12, 12),
  -- Nasi Mandhi Ayam (id=3) — sold per serving, not per piece
  (3, 2, 38000, 19000, 25,  1),
  (3, 3, 72000, 36000, 10,  1),
  -- Es Teh Manis (id=4) — per serving
  (4, 4,  8000,  2500, 100, 1);

-- Add-ons
INSERT INTO `addons` (`name`, `price`, `cost_price`, `sort_order`) VALUES
  ('Extra Cheese', 8000, 3500, 1),
  ('Extra Telur',  5000, 2000, 2);

-- Which products may offer which add-on
INSERT INTO `product_addons` (`product_id`, `addon_id`) VALUES
  (1, 1),  -- Dimsum Original  -> Extra Cheese
  (2, 1),  -- Dimsum Mentai     -> Extra Cheese
  (3, 2),  -- Nasi Mandhi Ayam  -> Extra Telur
  (3, 1);  -- Nasi Mandhi Ayam  -> Extra Cheese

-- Packages (bundles) + their contents
INSERT INTO `packages` (`name`, `photo_url`, `description`, `price`, `cost_price`, `sort_order`) VALUES
  ('Paket Mandhi Komplit',
   'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=400&h=300&fit=crop',
   'Nasi Mandhi Ayam 12 pcs + Es Teh Manis. Paket hemat untuk berbagi.',
   55000, 30000, 1);

-- package_items.product_variant_id refers to the product_variants row ids:
--   8 = Nasi Mandhi Ayam / 12 pcs,  9 = Es Teh Manis / Regular
INSERT INTO `package_items` (`package_id`, `product_variant_id`, `quantity`) VALUES
  (1, 8, 1),
  (1, 9, 1);

-- Admin user (password: admin123 — bcrypt hash)
INSERT INTO `admin_users` (`username`, `password`) VALUES
  ('admin', '$2b$10$MpU.ANOYrpZfeyHeVK3JZ.yWYfnbSJ3wQyx8uMj5zFgFHXxVndrsK');

-- Sample Orders (49 orders spanning 2026-07-10 - 2026-08-14)
INSERT INTO `orders`
  (`order_number`, `customer_name`, `customer_phone`, `customer_address`, `delivery_method`, `payment_method`, `total_price`, `profit`, `status`, `notes`, `created_at`)
VALUES
  ('ORD-20260101-001', 'Andi Wijaya', '081234567890', NULL, 'Pickup', 'Cash', 101000.00, 46000.00, 'delivered', NULL, '2026-07-10 10:30:00'),
  ('ORD-20260101-002', 'Siti Rahma', '081987654321', 'Jl. Soekarno-Hatta 12, Malang', 'Delivery', 'Transfer', 98000.00, 45000.00, 'delivered', NULL, '2026-07-11 11:00:00'),
  ('ORD-20260101-003', 'Budi Santoso', '082112345678', NULL, 'Pickup', 'QRIS', 101000.00, 49000.00, 'delivered', NULL, '2026-07-12 13:15:00'),
  ('ORD-20260101-004', 'Dewi Lestari', '083456789012', 'Jl. Ijen 20, Malang', 'Delivery', 'Cash', 107000.00, 50000.00, 'delivered', 'Extra saus', '2026-07-13 09:45:00'),
  ('ORD-20260101-005', 'Reza Firmansyah', '085678901234', NULL, 'Pickup', 'Transfer', 72000.00, 36000.00, 'delivered', NULL, '2026-07-14 14:00:00'),
  ('ORD-20260101-006', 'Mega Putri', '087890123456', NULL, 'Pickup', 'QRIS', 185000.00, 84000.00, 'delivered', NULL, '2026-07-15 10:00:00'),
  ('ORD-20260101-007', 'Hendra Kusuma', '089012345678', 'Jl. Veteran 8, Malang', 'Delivery', 'Cash', 102000.00, 49500.00, 'delivered', NULL, '2026-07-16 12:30:00'),
  ('ORD-20260101-008', 'Laila Nurhayati', '081345678901', NULL, 'Pickup', 'Transfer', 69000.00, 33000.00, 'delivered', NULL, '2026-07-17 11:15:00'),
  ('ORD-20260101-009', 'Fajar Ramadan', '082567890123', NULL, 'Pickup', 'QRIS', 70000.00, 32000.00, 'delivered', NULL, '2026-07-18 15:30:00'),
  ('ORD-20260101-010', 'Nur Azizah', '083789012345', 'Jl. Kawi 3, Malang', 'Delivery', 'Cash', 208000.00, 94000.00, 'delivered', 'Bungkus terpisah', '2026-07-19 10:00:00'),
  ('ORD-20260101-011', 'Ahmad Fauzi', '085901234567', NULL, 'Pickup', 'Transfer', 59000.00, 27000.00, 'delivered', NULL, '2026-07-20 13:00:00'),
  ('ORD-20260101-012', 'Rina Maulida', '087123456789', 'Jl. Dieng 9, Malang', 'Delivery', 'QRIS', 54000.00, 30000.00, 'delivered', NULL, '2026-07-21 09:30:00'),
  ('ORD-20260101-013', 'Dimas Prasetyo', '089234567890', NULL, 'Pickup', 'Cash', 90000.00, 40000.00, 'delivered', NULL, '2026-07-22 14:45:00'),
  ('ORD-20260101-014', 'Putri Handayani', '081456789012', 'Jl. Sulfat 15, Malang', 'Delivery', 'Transfer', 108000.00, 50000.00, 'delivered', NULL, '2026-07-23 10:30:00'),
  ('ORD-20260101-015', 'Yoga Pratama', '082678901234', NULL, 'Pickup', 'QRIS', 198000.00, 89000.00, 'delivered', NULL, '2026-07-24 11:00:00'),
  ('ORD-20260101-016', 'Citra Dewi', '083890123456', 'Jl. Arjuno 4, Malang', 'Delivery', 'Cash', 175000.00, 86000.00, 'delivered', 'Extra keju', '2026-07-25 12:15:00'),
  ('ORD-20260101-017', 'Rizky Hidayat', '085012345678', NULL, 'Pickup', 'Transfer', 108000.00, 51000.00, 'delivered', NULL, '2026-07-26 10:00:00'),
  ('ORD-20260101-018', 'Fitri Rahmawati', '087234567890', NULL, 'Pickup', 'QRIS', 121000.00, 56000.00, 'delivered', NULL, '2026-07-27 14:30:00'),
  ('ORD-20260101-019', 'Arif Budiman', '089456789012', 'Jl. Simpang Borobudur 2, Malang', 'Delivery', 'Cash', 56000.00, 26000.00, 'delivered', NULL, '2026-07-28 09:00:00'),
  ('ORD-20260101-020', 'Imas Sari', '081678901234', NULL, 'Pickup', 'Transfer', 39000.00, 19500.00, 'delivered', NULL, '2026-07-29 13:45:00'),
  ('ORD-20260101-021', 'Deni Saputra', '082890123456', 'Jl. Blimbing Indah B-3, Malang', 'Delivery', 'QRIS', 225000.00, 102000.00, 'delivered', NULL, '2026-07-30 11:30:00'),
  ('ORD-20260101-022', 'Novita Sari', '083012345678', NULL, 'Pickup', 'Cash', 114000.00, 55000.00, 'delivered', NULL, '2026-07-31 10:00:00'),
  ('ORD-20260101-023', 'Gilang Ramadan', '085234567890', NULL, 'Pickup', 'Transfer', 31000.00, 14000.00, 'delivered', NULL, '2026-08-01 14:00:00'),
  ('ORD-20260101-024', 'Wulan Sari', '087456789012', 'Jl. Soekarno-Hatta 88, Malang', 'Delivery', 'QRIS', 176000.00, 82500.00, 'delivered', 'Untuk acara keluarga', '2026-08-02 09:30:00'),
  ('ORD-20260101-025', 'Bagas Adi', '089678901234', NULL, 'Pickup', 'Cash', 128000.00, 58000.00, 'delivered', NULL, '2026-08-03 12:00:00'),
  ('ORD-20260101-026', 'Sinta Dewi', '081890123456', 'Jl. Ijen 31, Malang', 'Delivery', 'Transfer', 157000.00, 74000.00, 'delivered', NULL, '2026-08-04 10:30:00'),
  ('ORD-20260101-027', 'Roni Kusuma', '082012345678', NULL, 'Pickup', 'QRIS', 38000.00, 19000.00, 'delivered', NULL, '2026-08-05 15:00:00'),
  ('ORD-20260101-028', 'Anisa Rahma', '083234567890', NULL, 'Pickup', 'Cash', 168000.00, 77000.00, 'delivered', NULL, '2026-08-06 11:00:00'),
  ('ORD-20260101-029', 'Hadi Santoso', '085456789012', 'Jl. Veteran 44, Malang', 'Delivery', 'Transfer', 83000.00, 38000.00, 'delivered', NULL, '2026-08-07 09:00:00'),
  ('ORD-20260101-030', 'Lina Marta', '087678901234', NULL, 'Pickup', 'QRIS', 47000.00, 25000.00, 'pending', NULL, '2026-08-08 08:00:00'),
  ('ORD-20260809-001', 'Rizal Mahendra', '081200001111', 'Jl. Soekarno-Hatta 25, Malang', 'Delivery', 'Transfer', 141000.00, 64000.00, 'delivered', NULL, '2026-08-09 09:15:00'),
  ('ORD-20260809-002', 'Kartika Sari', '081200002222', NULL, 'Pickup', 'QRIS', 45000.00, 20000.00, 'delivered', NULL, '2026-08-09 11:30:00'),
  ('ORD-20260810-001', 'Agus Prasetyo', '081200003333', 'Jl. Ijen 12, Malang', 'Delivery', 'Transfer', 114000.00, 55000.00, 'delivered', 'Extra saus mentai', '2026-08-10 10:00:00'),
  ('ORD-20260810-002', 'Maya Indah', '081200004444', NULL, 'Pickup', 'Cash', 140000.00, 64000.00, 'delivered', NULL, '2026-08-10 13:45:00'),
  ('ORD-20260810-003', 'Fauzan Akbar', '081200005555', 'Perum Griya Shanta B-10, Malang', 'Delivery', 'QRIS', 39000.00, 19500.00, 'delivered', NULL, '2026-08-10 16:00:00'),
  ('ORD-20260811-001', 'Lina Marlina', '081200006666', NULL, 'Pickup', 'Cash', 94000.00, 44000.00, 'delivered', NULL, '2026-08-11 09:00:00'),
  ('ORD-20260811-002', 'Tono Sugiarto', '081200007777', 'Jl. Veteran 88, Malang', 'Delivery', 'Transfer', 242000.00, 112000.00, 'delivered', 'Tolong bungkus terpisah', '2026-08-11 11:30:00'),
  ('ORD-20260811-003', 'Nadia Putri', '081200008888', NULL, 'Pickup', 'QRIS', 115000.00, 52000.00, 'delivered', NULL, '2026-08-11 14:15:00'),
  ('ORD-20260812-001', 'Kevin Saputra', '081200009999', 'Jl. Kawi 5, Malang', 'Delivery', 'Cash', 100000.00, 47000.00, 'delivered', NULL, '2026-08-12 09:30:00'),
  ('ORD-20260812-002', 'Ratna Dewi', '081200010000', NULL, 'Pickup', 'Transfer', 94000.00, 44000.00, 'delivered', 'Minta plastik tambahan', '2026-08-12 12:00:00'),
  ('ORD-20260812-003', 'Irfan Hakim', '081200011111', 'Jl. Dieng 17, Malang', 'Delivery', 'QRIS', 80000.00, 41500.00, 'delivered', NULL, '2026-08-12 15:30:00'),
  ('ORD-20260813-001', 'Sari Mulyani', '081200012222', NULL, 'Pickup', 'Cash', 70000.00, 32000.00, 'delivered', NULL, '2026-08-13 08:45:00'),
  ('ORD-20260813-002', 'Joko Widodo', '081200013333', 'Jl. Simpang Borobudur 3, Malang', 'Delivery', 'Transfer', 208000.00, 94000.00, 'delivered', NULL, '2026-08-13 11:00:00'),
  ('ORD-20260813-003', 'Ayu Lestari', '081200014444', NULL, 'Pickup', 'QRIS', 73000.00, 33000.00, 'delivered', NULL, '2026-08-13 14:30:00'),
  ('ORD-20260814-001', 'Bambang Sutrisno', '081200015555', 'Jl. Blimbing Indah A-5, Malang', 'Delivery', 'Cash', 171000.00, 78000.00, 'confirmed', 'Kirim jam 11 siang', '2026-08-14 08:00:00'),
  ('ORD-20260814-002', 'Eka Safitri', '081200016666', NULL, 'Pickup', 'Transfer', 104000.00, 51000.00, 'confirmed', NULL, '2026-08-14 09:30:00'),
  ('ORD-20260814-003', 'Doni Firmansyah', '081200017777', 'Jl. Sulfat 44, Malang', 'Delivery', 'QRIS', 123000.00, 56000.00, 'preparing', 'Extra keju', '2026-08-14 10:15:00'),
  ('ORD-20260814-004', 'Winda Kusuma', '081200018888', NULL, 'Pickup', 'Cash', 45000.00, 20000.00, 'pending', NULL, '2026-08-14 11:00:00'),
  ('ORD-20260814-005', 'Rudi Hartono', '081200019999', 'Jl. Arjuno 7, Malang', 'Delivery', 'Transfer', 212000.00, 100000.00, 'pending', 'Pesanan untuk acara kantor', '2026-08-14 12:30:00');

-- Sample Order Items - every row points at a real product_variants link id,
-- so the v_top_variants reporting view has data to aggregate.
INSERT INTO `order_items`
  (`order_id`, `product_variant_id`, `product_name`, `variant_label`, `quantity`, `unit_price`, `unit_cost`, `subtotal`)
VALUES
  (1, 1, 'Dimsum Original', '4 pcs', 2, 28000.00, 15000.00, 56000.00),
  (1, 5, 'Dimsum Mentai', '6 pcs', 1, 45000.00, 25000.00, 45000.00),
  (2, 3, 'Dimsum Original', '12 pcs', 1, 70000.00, 38000.00, 70000.00),
  (2, 1, 'Dimsum Original', '4 pcs', 1, 28000.00, 15000.00, 28000.00),
  (3, 6, 'Dimsum Mentai', '12 pcs', 1, 85000.00, 47000.00, 85000.00),
  (3, 9, 'Es Teh Manis', 'Regular', 2, 8000.00, 2500.00, 16000.00),
  (4, 2, 'Dimsum Original', '6 pcs', 2, 38000.00, 20000.00, 76000.00),
  (4, 4, 'Dimsum Mentai', '4 pcs', 1, 31000.00, 17000.00, 31000.00),
  (5, 8, 'Nasi Mandhi Ayam', '12 pcs', 1, 72000.00, 36000.00, 72000.00),
  (6, 5, 'Dimsum Mentai', '6 pcs', 1, 45000.00, 25000.00, 45000.00),
  (6, 3, 'Dimsum Original', '12 pcs', 2, 70000.00, 38000.00, 140000.00),
  (7, 1, 'Dimsum Original', '4 pcs', 2, 28000.00, 15000.00, 56000.00),
  (7, 2, 'Dimsum Original', '6 pcs', 1, 38000.00, 20000.00, 38000.00),
  (7, 9, 'Es Teh Manis', 'Regular', 1, 8000.00, 2500.00, 8000.00),
  (8, 7, 'Nasi Mandhi Ayam', '6 pcs', 1, 38000.00, 19000.00, 38000.00),
  (8, 4, 'Dimsum Mentai', '4 pcs', 1, 31000.00, 17000.00, 31000.00),
  (9, 3, 'Dimsum Original', '12 pcs', 1, 70000.00, 38000.00, 70000.00),
  (10, 6, 'Dimsum Mentai', '12 pcs', 2, 85000.00, 47000.00, 170000.00),
  (10, 2, 'Dimsum Original', '6 pcs', 1, 38000.00, 20000.00, 38000.00),
  (11, 4, 'Dimsum Mentai', '4 pcs', 1, 31000.00, 17000.00, 31000.00),
  (11, 1, 'Dimsum Original', '4 pcs', 1, 28000.00, 15000.00, 28000.00),
  (12, 7, 'Nasi Mandhi Ayam', '6 pcs', 1, 38000.00, 19000.00, 38000.00),
  (12, 9, 'Es Teh Manis', 'Regular', 2, 8000.00, 2500.00, 16000.00),
  (13, 5, 'Dimsum Mentai', '6 pcs', 2, 45000.00, 25000.00, 90000.00),
  (14, 2, 'Dimsum Original', '6 pcs', 1, 38000.00, 20000.00, 38000.00),
  (14, 3, 'Dimsum Original', '12 pcs', 1, 70000.00, 38000.00, 70000.00),
  (15, 1, 'Dimsum Original', '4 pcs', 1, 28000.00, 15000.00, 28000.00),
  (15, 6, 'Dimsum Mentai', '12 pcs', 2, 85000.00, 47000.00, 170000.00),
  (16, 8, 'Nasi Mandhi Ayam', '12 pcs', 2, 72000.00, 36000.00, 144000.00),
  (16, 4, 'Dimsum Mentai', '4 pcs', 1, 31000.00, 17000.00, 31000.00),
  (17, 3, 'Dimsum Original', '12 pcs', 1, 70000.00, 38000.00, 70000.00),
  (17, 7, 'Nasi Mandhi Ayam', '6 pcs', 1, 38000.00, 19000.00, 38000.00),
  (18, 5, 'Dimsum Mentai', '6 pcs', 1, 45000.00, 25000.00, 45000.00),
  (18, 2, 'Dimsum Original', '6 pcs', 2, 38000.00, 20000.00, 76000.00),
  (19, 1, 'Dimsum Original', '4 pcs', 2, 28000.00, 15000.00, 56000.00),
  (20, 9, 'Es Teh Manis', 'Regular', 1, 8000.00, 2500.00, 8000.00),
  (20, 4, 'Dimsum Mentai', '4 pcs', 1, 31000.00, 17000.00, 31000.00),
  (21, 6, 'Dimsum Mentai', '12 pcs', 1, 85000.00, 47000.00, 85000.00),
  (21, 3, 'Dimsum Original', '12 pcs', 2, 70000.00, 38000.00, 140000.00),
  (22, 2, 'Dimsum Original', '6 pcs', 2, 38000.00, 20000.00, 76000.00),
  (22, 7, 'Nasi Mandhi Ayam', '6 pcs', 1, 38000.00, 19000.00, 38000.00),
  (23, 4, 'Dimsum Mentai', '4 pcs', 1, 31000.00, 17000.00, 31000.00),
  (24, 1, 'Dimsum Original', '4 pcs', 1, 28000.00, 15000.00, 28000.00),
  (24, 3, 'Dimsum Original', '12 pcs', 2, 70000.00, 38000.00, 140000.00),
  (24, 9, 'Es Teh Manis', 'Regular', 1, 8000.00, 2500.00, 8000.00),
  (25, 5, 'Dimsum Mentai', '6 pcs', 2, 45000.00, 25000.00, 90000.00),
  (25, 2, 'Dimsum Original', '6 pcs', 1, 38000.00, 20000.00, 38000.00),
  (26, 8, 'Nasi Mandhi Ayam', '12 pcs', 1, 72000.00, 36000.00, 72000.00),
  (26, 6, 'Dimsum Mentai', '12 pcs', 1, 85000.00, 47000.00, 85000.00),
  (27, 7, 'Nasi Mandhi Ayam', '6 pcs', 1, 38000.00, 19000.00, 38000.00),
  (28, 3, 'Dimsum Original', '12 pcs', 2, 70000.00, 38000.00, 140000.00),
  (28, 1, 'Dimsum Original', '4 pcs', 1, 28000.00, 15000.00, 28000.00),
  (29, 2, 'Dimsum Original', '6 pcs', 1, 38000.00, 20000.00, 38000.00),
  (29, 5, 'Dimsum Mentai', '6 pcs', 1, 45000.00, 25000.00, 45000.00),
  (30, 4, 'Dimsum Mentai', '4 pcs', 1, 31000.00, 17000.00, 31000.00),
  (30, 9, 'Es Teh Manis', 'Regular', 2, 8000.00, 2500.00, 16000.00),
  (31, 1, 'Dimsum Original', '4 pcs', 2, 28000.00, 15000.00, 56000.00),
  (31, 6, 'Dimsum Mentai', '12 pcs', 1, 85000.00, 47000.00, 85000.00),
  (32, 5, 'Dimsum Mentai', '6 pcs', 1, 45000.00, 25000.00, 45000.00),
  (33, 7, 'Nasi Mandhi Ayam', '6 pcs', 1, 38000.00, 19000.00, 38000.00),
  (33, 2, 'Dimsum Original', '6 pcs', 2, 38000.00, 20000.00, 76000.00),
  (34, 3, 'Dimsum Original', '12 pcs', 2, 70000.00, 38000.00, 140000.00),
  (35, 4, 'Dimsum Mentai', '4 pcs', 1, 31000.00, 17000.00, 31000.00),
  (35, 9, 'Es Teh Manis', 'Regular', 1, 8000.00, 2500.00, 8000.00),
  (36, 2, 'Dimsum Original', '6 pcs', 1, 38000.00, 20000.00, 38000.00),
  (36, 1, 'Dimsum Original', '4 pcs', 2, 28000.00, 15000.00, 56000.00),
  (37, 6, 'Dimsum Mentai', '12 pcs', 2, 85000.00, 47000.00, 170000.00),
  (37, 8, 'Nasi Mandhi Ayam', '12 pcs', 1, 72000.00, 36000.00, 72000.00),
  (38, 3, 'Dimsum Original', '12 pcs', 1, 70000.00, 38000.00, 70000.00),
  (38, 5, 'Dimsum Mentai', '6 pcs', 1, 45000.00, 25000.00, 45000.00),
  (39, 7, 'Nasi Mandhi Ayam', '6 pcs', 1, 38000.00, 19000.00, 38000.00),
  (39, 4, 'Dimsum Mentai', '4 pcs', 2, 31000.00, 17000.00, 62000.00),
  (40, 1, 'Dimsum Original', '4 pcs', 2, 28000.00, 15000.00, 56000.00),
  (40, 2, 'Dimsum Original', '6 pcs', 1, 38000.00, 20000.00, 38000.00),
  (41, 8, 'Nasi Mandhi Ayam', '12 pcs', 1, 72000.00, 36000.00, 72000.00),
  (41, 9, 'Es Teh Manis', 'Regular', 1, 8000.00, 2500.00, 8000.00),
  (42, 3, 'Dimsum Original', '12 pcs', 1, 70000.00, 38000.00, 70000.00),
  (43, 6, 'Dimsum Mentai', '12 pcs', 2, 85000.00, 47000.00, 170000.00),
  (43, 2, 'Dimsum Original', '6 pcs', 1, 38000.00, 20000.00, 38000.00),
  (44, 1, 'Dimsum Original', '4 pcs', 1, 28000.00, 15000.00, 28000.00),
  (44, 5, 'Dimsum Mentai', '6 pcs', 1, 45000.00, 25000.00, 45000.00),
  (45, 4, 'Dimsum Mentai', '4 pcs', 1, 31000.00, 17000.00, 31000.00),
  (45, 3, 'Dimsum Original', '12 pcs', 2, 70000.00, 38000.00, 140000.00),
  (46, 7, 'Nasi Mandhi Ayam', '6 pcs', 2, 38000.00, 19000.00, 76000.00),
  (46, 1, 'Dimsum Original', '4 pcs', 1, 28000.00, 15000.00, 28000.00),
  (47, 2, 'Dimsum Original', '6 pcs', 1, 38000.00, 20000.00, 38000.00),
  (47, 6, 'Dimsum Mentai', '12 pcs', 1, 85000.00, 47000.00, 85000.00),
  (48, 5, 'Dimsum Mentai', '6 pcs', 1, 45000.00, 25000.00, 45000.00),
  (49, 3, 'Dimsum Original', '12 pcs', 2, 70000.00, 38000.00, 140000.00),
  (49, 8, 'Nasi Mandhi Ayam', '12 pcs', 1, 72000.00, 36000.00, 72000.00);

-- How many pieces each line drew out of stock. Derived from the product
-- variant's multiplier so the demo data matches what the checkout writes.
UPDATE `order_items` oi
JOIN `product_variants` pv ON pv.`id` = oi.`product_variant_id`
SET oi.`stock_qty` = oi.`quantity` * pv.`stock_per_sale`;

-- Promotions
INSERT INTO `promotions` (`name`, `description`, `discount_type`, `discount_value`, `start_date`, `end_date`, `is_active`) VALUES
  ('Promo Lebaran', 'Diskon spesial Lebaran untuk semua produk Dimsum', 'percent', 10.00, '2026-03-28', '2026-04-07', 0),
  ('Weekend Spesial', 'Diskon akhir pekan untuk Dimsum Mentai', 'percent', 15.00, '2026-08-08', '2026-08-31', 1),
  ('Hemat Berbagi', 'Potongan Rp 5.000 untuk Paket Mandhi Komplit', 'fixed', 5000.00, '2026-08-01', '2026-08-31', 1);

-- Product-level promotion targets (product ids 1-4 as seeded above)
INSERT INTO `promotion_products` (`promotion_id`, `product_id`) VALUES
  (1, 1), (1, 2),
  (2, 2),
  (3, 3);

-- Variant-level promotion targets (product_variants link ids)
INSERT INTO `promotion_variants` (`promotion_id`, `product_variant_id`) VALUES
  (1, 1), (1, 2), (1, 3), (1, 4), (1, 5), (1, 6),
  (2, 5),
  (3, 8);

-- Inventory Logs (opening stock, then the quantities sold above)
-- Opening stock == the stock seeded in product_variants + everything sold
-- in the orders above, so the ledger reconciles with the current stock.
INSERT INTO `inventory_logs` (`product_variant_id`, `change_qty`, `reason`, `created_at`) VALUES
  (1, 59, 'Stok awal', '2026-07-10 07:00:00'),
  (2, 52, 'Stok awal', '2026-07-10 07:00:00'),
  (3, 35, 'Stok awal', '2026-07-10 07:00:00'),
  (4, 51, 'Stok awal', '2026-07-10 07:00:00'),
  (5, 42, 'Stok awal', '2026-07-10 07:00:00'),
  (6, 25, 'Stok awal', '2026-07-10 07:00:00'),
  (7, 34, 'Stok awal', '2026-07-10 07:00:00'),
  (8, 17, 'Stok awal', '2026-07-10 07:00:00'),
  (9, 111, 'Stok awal', '2026-07-10 07:00:00'),
  (1, -19, 'Penjualan periode Juli-Agustus 2026', '2026-07-15 17:00:00'),
  (4, -11, 'Penjualan periode Juli-Agustus 2026', '2026-07-18 17:00:00'),
  (2, -17, 'Penjualan periode Juli-Agustus 2026', '2026-07-22 17:00:00'),
  (7,  -9, 'Penjualan periode Juli-Agustus 2026', '2026-07-26 17:00:00'),
  (5, -12, 'Penjualan periode Juli-Agustus 2026', '2026-07-30 17:00:00'),
  (9, -11, 'Penjualan periode Juli-Agustus 2026', '2026-08-02 17:00:00'),
  (3, -20, 'Penjualan periode Juli-Agustus 2026', '2026-08-06 17:00:00'),
  (6, -13, 'Penjualan periode Juli-Agustus 2026', '2026-08-10 17:00:00'),
  (8,  -7, 'Penjualan periode Juli-Agustus 2026', '2026-08-14 17:00:00');

-- ============================================================
-- ADDITIONAL DUMMY DATA
-- ============================================================

-- Shipping Zones
INSERT INTO `shipping_zones` (`zone_name`, `shipping_cost`) VALUES
  ('Kota Malang',       10000),
  ('Kab. Malang',       15000),
  ('Kota Batu',         20000),
  ('Pasuruan',          25000),
  ('Surabaya',          35000),
  ('Sidoarjo',          30000),
  ('Gresik',            40000);

-- Expenses (operational costs over the past month)
INSERT INTO `expenses` (`purpose`, `quantity`, `original_price`, `created_at`) VALUES
  ('Bahan baku kulit dimsum',        5, 35000,  '2026-07-10 08:00:00'),
  ('Daging ayam fillet',             3, 45000,  '2026-07-10 08:00:00'),
  ('Saus mentai',                    4, 28000,  '2026-07-12 09:00:00'),
  ('Keju cheddar slice',             6, 22000,  '2026-07-12 09:00:00'),
  ('Gas LPG 3kg',                    2, 22000,  '2026-07-14 07:30:00'),
  ('Plastik kemasan',                10, 5000,  '2026-07-15 08:00:00'),
  ('Box packaging premium',         50, 3500,   '2026-07-16 10:00:00'),
  ('Stiker label produk',           100, 500,   '2026-07-16 10:00:00'),
  ('Minyak goreng 2L',               2, 38000,  '2026-07-18 08:30:00'),
  ('Beras basmati 5kg',              2, 95000,  '2026-07-19 08:00:00'),
  ('Bahan baku kulit dimsum',        5, 35000,  '2026-07-22 08:00:00'),
  ('Daging ayam fillet',             4, 45000,  '2026-07-22 08:00:00'),
  ('Saus mentai',                    3, 28000,  '2026-07-25 09:00:00'),
  ('Keju cheddar slice',             5, 22000,  '2026-07-25 09:00:00'),
  ('Gas LPG 3kg',                    2, 22000,  '2026-07-28 07:30:00'),
  ('Biaya kurir GoSend',             8, 15000,  '2026-07-30 12:00:00'),
  ('Bahan baku kulit dimsum',        6, 35000,  '2026-08-01 08:00:00'),
  ('Daging ayam fillet',             4, 45000,  '2026-08-01 08:00:00'),
  ('Tepung tapioka 1kg',             3, 15000,  '2026-08-02 08:00:00'),
  ('Saus mentai',                    5, 28000,  '2026-08-03 09:00:00'),
  ('Keju cheddar slice',             8, 22000,  '2026-08-03 09:00:00'),
  ('Box packaging premium',         80, 3500,   '2026-08-05 10:00:00'),
  ('Gas LPG 3kg',                    3, 22000,  '2026-08-06 07:30:00'),
  ('Serbet & tisu makan',           10, 8000,   '2026-08-07 08:00:00'),
  ('Teh tubruk 1kg',                 2, 30000,  '2026-08-08 09:00:00'),
  ('Biaya kurir GoSend',            12, 15000,  '2026-08-10 12:00:00');


-- ------------------------------------------------------------
-- Table: out_of_stock_settings
-- Custom messages & restock dates for out-of-stock variants
-- ------------------------------------------------------------
CREATE TABLE `out_of_stock_settings` (
  `id`          INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  `variant_id`  INT UNSIGNED     NOT NULL,
  `product_id`  INT UNSIGNED     NOT NULL,
  `message`     VARCHAR(500)     DEFAULT NULL,
  `restock_at`  DATETIME         DEFAULT NULL,
  `created_at`  TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_variant` (`variant_id`),
  KEY `idx_product` (`product_id`),
  CONSTRAINT `fk_oos_variant` FOREIGN KEY (`variant_id`) REFERENCES `product_variants`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_oos_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

COMMIT;
