-- ============================================================
--  Baba Abdullah Kitchen — Migration 001
--  Catalog revamp:
--    Category > Subcategory > Product > Variant
--    + shared variant library
--    + add-ons
--    + packages (bundles of real items)
--
--  Target: MariaDB 10.4+ / MySQL 5.7+
--
--  RUN ONCE. Back up first:
--    mysqldump -u root baba_abdullah_kitchen > backup.sql
--
--  Order history is preserved: order_items keeps its own
--  product_name / variant_label / unit_price snapshot, so past
--  orders stay readable even though the catalog is replaced.
-- ============================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+07:00";

-- ------------------------------------------------------------
-- 0. Drop the view that reads product_variants.label / .pcs
--    (recreated at the end against the shared variants table)
-- ------------------------------------------------------------
DROP VIEW IF EXISTS `v_top_variants`;

-- ------------------------------------------------------------
-- 1. categories — add ordering + active flag
-- ------------------------------------------------------------
ALTER TABLE `categories`
  ADD COLUMN `sort_order` INT      NOT NULL DEFAULT 0 AFTER `slug`,
  ADD COLUMN `is_active`  TINYINT(1) NOT NULL DEFAULT 1 AFTER `sort_order`;

-- ------------------------------------------------------------
-- 2. subcategories
--    A subcategory always belongs to exactly one category.
--    Products may sit directly under a category (subcategory_id NULL).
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
-- 3. products — optional subcategory
-- ------------------------------------------------------------
ALTER TABLE `products`
  ADD COLUMN `subcategory_id` INT UNSIGNED DEFAULT NULL AFTER `category_id`,
  ADD KEY `fk_products_subcategory` (`subcategory_id`),
  ADD CONSTRAINT `fk_products_subcategory`
    FOREIGN KEY (`subcategory_id`) REFERENCES `subcategories` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE;

-- ------------------------------------------------------------
-- 4. variants — the SHARED variant library
--    Defined once, reused by every product. "6 pcs" is one row,
--    not one row per product, so labels cannot drift apart.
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
-- 5. product_variants — becomes a LINK row: product x variant
--    plus the price and stock that are specific to that pairing.
--    label/pcs move to `variants`; every existing FK that points
--    at product_variants.id (order_items, inventory_logs,
--    promotion_variants, out_of_stock_settings) keeps working.
-- ------------------------------------------------------------
ALTER TABLE `product_variants`
  ADD COLUMN `variant_id` INT UNSIGNED DEFAULT NULL AFTER `product_id`,
  ADD KEY `fk_pv_variant_lib` (`variant_id`),
  ADD CONSTRAINT `fk_pv_variant_lib`
    FOREIGN KEY (`variant_id`) REFERENCES `variants` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `product_variants`
  DROP COLUMN `label`,
  DROP COLUMN `pcs`;

-- ------------------------------------------------------------
-- 6. addons + product_addons
--    Add-on is defined once, then ticked on for the products
--    that may offer it. Customers only see valid combinations.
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
-- 7. packages + package_items
--    A package is a bundle priced on its own, composed of real
--    product variants so selling one can draw down their stock.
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

-- ============================================================
--  DATA — replace the flat catalog with the new hierarchy
--  Order history (orders / order_items) is left untouched.
-- ============================================================

-- Removing the old products cascades to their variants, which in
-- turn clears inventory_logs / out_of_stock_settings / promotion
-- links for those discontinued variants only.
DELETE FROM `products`;
DELETE FROM `categories`;

ALTER TABLE `categories`       AUTO_INCREMENT = 1;
ALTER TABLE `subcategories`    AUTO_INCREMENT = 1;
ALTER TABLE `variants`         AUTO_INCREMENT = 1;
ALTER TABLE `products`         AUTO_INCREMENT = 1;
ALTER TABLE `product_variants` AUTO_INCREMENT = 1;
ALTER TABLE `addons`           AUTO_INCREMENT = 1;
ALTER TABLE `packages`         AUTO_INCREMENT = 1;

-- ---------- Categories ----------
INSERT INTO `categories` (`name`, `slug`, `sort_order`, `is_active`) VALUES
  ('Dimsum',  'dimsum',  1, 1),
  ('Nasi',    'nasi',    2, 1),
  ('Minuman', 'minuman', 3, 1);

-- ---------- Subcategories (only where they apply) ----------
INSERT INTO `subcategories` (`category_id`, `name`, `slug`, `sort_order`, `is_active`)
SELECT c.`id`, 'Original', 'original', 1, 1 FROM `categories` c WHERE c.`slug` = 'dimsum'
UNION ALL
SELECT c.`id`, 'Mentai', 'mentai', 2, 1 FROM `categories` c WHERE c.`slug` = 'dimsum'
UNION ALL
SELECT c.`id`, 'Nasi Mandhi', 'nasi-mandhi', 1, 1 FROM `categories` c WHERE c.`slug` = 'nasi';

-- ---------- Shared variant library ----------
INSERT INTO `variants` (`name`, `pcs`, `sort_order`) VALUES
  ('4 pcs',   4,  1),
  ('6 pcs',   6,  2),
  ('12 pcs', 12,  3),
  ('Regular', 1,  4);

-- ---------- Products ----------
-- Minuman products carry no subcategory: subcategories are optional.
INSERT INTO `products` (`name`, `photo_url`, `category_id`, `subcategory_id`, `description`, `is_active`)
SELECT 'Dimsum Original',
       'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400&h=300&fit=crop',
       c.`id`, s.`id`,
       'Dim sum kukus original dengan isian daging pilihan yang lembut dan gurih, tanpa MSG.',
       1
FROM `categories` c
JOIN `subcategories` s ON s.`category_id` = c.`id` AND s.`slug` = 'original'
WHERE c.`slug` = 'dimsum'
UNION ALL
SELECT 'Dimsum Mentai',
       'https://images.unsplash.com/photo-1582482067920-f30e1f5ea75c?w=400&h=300&fit=crop',
       c.`id`, s.`id`,
       'Dim sum dengan saus mentai creamy yang kaya rasa, dibakar sempurna hingga kecoklatan.',
       1
FROM `categories` c
JOIN `subcategories` s ON s.`category_id` = c.`id` AND s.`slug` = 'mentai'
WHERE c.`slug` = 'dimsum'
UNION ALL
SELECT 'Nasi Mandhi Ayam',
       'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=400&h=300&fit=crop',
       c.`id`, s.`id`,
       'Nasi mandhi aromatik dengan ayam berbumbu rempah, disajikan hangat.',
       1
FROM `categories` c
JOIN `subcategories` s ON s.`category_id` = c.`id` AND s.`slug` = 'nasi-mandhi'
WHERE c.`slug` = 'nasi'
UNION ALL
SELECT 'Es Teh Manis',
       'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&h=300&fit=crop',
       c.`id`, NULL,
       'Es teh manis segar, teman makan yang pas.',
       1
FROM `categories` c
WHERE c.`slug` = 'minuman';

-- ---------- Product x Variant links (price + stock per product) ----------
INSERT INTO `product_variants` (`product_id`, `variant_id`, `price`, `cost_price`, `stock`)
SELECT p.`id`, v.`id`, x.`price`, x.`cost_price`, x.`stock`
FROM (
  SELECT 'Dimsum Original'   AS product, '4 pcs'   AS variant, 28000.00 AS price, 15000.00 AS cost_price, 40 AS stock
  UNION ALL SELECT 'Dimsum Original',   '6 pcs',   38000.00, 20000.00, 35
  UNION ALL SELECT 'Dimsum Original',   '12 pcs',  70000.00, 38000.00, 15
  UNION ALL SELECT 'Dimsum Mentai',     '4 pcs',   31000.00, 17000.00, 40
  UNION ALL SELECT 'Dimsum Mentai',     '6 pcs',   45000.00, 25000.00, 30
  UNION ALL SELECT 'Dimsum Mentai',     '12 pcs',  85000.00, 47000.00, 12
  UNION ALL SELECT 'Nasi Mandhi Ayam',  '6 pcs',   38000.00, 19000.00, 25
  UNION ALL SELECT 'Nasi Mandhi Ayam',  '12 pcs',  72000.00, 36000.00, 10
  UNION ALL SELECT 'Es Teh Manis',      'Regular',  8000.00,  2500.00, 100
) x
JOIN `products` p ON p.`name` = x.`product`
JOIN `variants` v ON v.`name` = x.`variant`;

-- Every link row now has a library variant, so tighten the column.
ALTER TABLE `product_variants`
  MODIFY COLUMN `variant_id` INT UNSIGNED NOT NULL;

-- ---------- Add-ons ----------
INSERT INTO `addons` (`name`, `price`, `cost_price`, `is_active`, `sort_order`) VALUES
  ('Extra Cheese', 8000.00, 3500.00, 1, 1),
  ('Extra Telur',  5000.00, 2000.00, 1, 2);

-- ---------- Which products offer which add-on ----------
INSERT INTO `product_addons` (`product_id`, `addon_id`)
SELECT p.`id`, a.`id`
FROM (
  SELECT 'Dimsum Original'  AS product, 'Extra Cheese' AS addon
  UNION ALL SELECT 'Dimsum Mentai',    'Extra Cheese'
  UNION ALL SELECT 'Nasi Mandhi Ayam', 'Extra Telur'
  UNION ALL SELECT 'Nasi Mandhi Ayam', 'Extra Cheese'
) x
JOIN `products` p ON p.`name` = x.`product`
JOIN `addons`   a ON a.`name` = x.`addon`;

-- ---------- Packages ----------
INSERT INTO `packages` (`name`, `photo_url`, `description`, `price`, `cost_price`, `is_active`, `sort_order`)
VALUES (
  'Paket Mandhi Komplit',
  'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=400&h=300&fit=crop',
  'Nasi Mandhi Ayam 12 pcs + Es Teh Manis. Paket hemat untuk berbagi.',
  55000.00, 30000.00, 1, 1
);

-- Package contents point at real product variants, so selling a
-- package can draw down the stock of everything inside it.
INSERT INTO `package_items` (`package_id`, `product_variant_id`, `quantity`)
SELECT pk.`id`, pv.`id`, x.`qty`
FROM (
  SELECT 'Nasi Mandhi Ayam' AS product, '12 pcs'  AS variant, 1 AS qty
  UNION ALL SELECT 'Es Teh Manis',      'Regular', 1
) x
JOIN `packages` pk ON pk.`name` = 'Paket Mandhi Komplit'
JOIN `products` p  ON p.`name`  = x.`product`
JOIN `variants` v  ON v.`name`  = x.`variant`
JOIN `product_variants` pv ON pv.`product_id` = p.`id` AND pv.`variant_id` = v.`id`;

-- Re-point the surviving promotion at a variant that still exists,
-- so it is not left applying to nothing.
INSERT IGNORE INTO `promotion_variants` (`promotion_id`, `product_variant_id`)
SELECT pr.`id`, pv.`id`
FROM `promotions` pr
JOIN `products` p ON p.`name` = 'Dimsum Mentai'
JOIN `variants` v ON v.`name` = '6 pcs'
JOIN `product_variants` pv ON pv.`product_id` = p.`id` AND pv.`variant_id` = v.`id`
WHERE pr.`is_active` = 1;

-- ============================================================
--  Rebuild the reporting view against the new structure
-- ============================================================
CREATE OR REPLACE VIEW `v_top_variants` AS
SELECT
  pv.`id`              AS `variant_id`,
  p.`name`             AS `product_name`,
  c.`name`             AS `category_name`,
  s.`name`             AS `subcategory_name`,
  v.`name`             AS `variant_label`,
  v.`pcs`              AS `pcs`,
  SUM(oi.`quantity`)   AS `total_sold`,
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
