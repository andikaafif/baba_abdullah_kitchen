-- ============================================================
--  Baba Abdullah Kitchen — Migration 002
--  Stock is counted in PIECES, and each product variant declares
--  how many pieces one sold unit consumes.
--
--  Why: a "4 pcs" dimsum pack is sold by the piece, so one unit
--  ordered must draw 4 pieces out of stock. Nasi Mandhi / boxed
--  rice cannot be counted per piece — they are sold per serving,
--  so one unit consumes 1. The multiplier therefore has to be
--  adjustable PER PRODUCT VARIANT, not derived from the variant
--  library alone.
--
--  Target: MariaDB 10.4+ / MySQL 5.7+
--
--  RUN ONCE. Back up first:
--    mysqldump -u root baba_abdullah_kitchen > backup.sql
-- ============================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+07:00";

USE `baba_abdullah_kitchen`;

-- ------------------------------------------------------------
-- 1. product_variants.stock_per_sale
--    Stock units (pieces) consumed by ONE sold unit of this row.
--    Defaults to 1 = "one sale takes one out of stock", which is
--    the correct behaviour for per-serving items (nasi, minuman).
-- ------------------------------------------------------------
ALTER TABLE `product_variants`
  ADD COLUMN `stock_per_sale` INT UNSIGNED NOT NULL DEFAULT 1
    COMMENT 'stock units (pieces) consumed per 1 sold unit; 1 = per-serving item' AFTER `stock`;

-- ------------------------------------------------------------
-- 2. order_items.stock_qty
--    Snapshot of how many stock units the line actually drew
--    (= quantity * stock_per_sale at the time of sale). Kept on
--    the row so reports stay accurate even if the multiplier is
--    edited later.
-- ------------------------------------------------------------
ALTER TABLE `order_items`
  ADD COLUMN `stock_qty` INT UNSIGNED NOT NULL DEFAULT 0
    COMMENT 'stock units deducted for this line = quantity * stock_per_sale' AFTER `quantity`;

-- Existing history predates the multiplier, so the best available
-- approximation is "one unit took one stock unit".
UPDATE `order_items` SET `stock_qty` = `quantity` WHERE `stock_qty` = 0;

-- ------------------------------------------------------------
-- 3. Seed the multiplier for the demo catalog.
--    Dimsum is sliced by the piece, so a pack draws its piece
--    count. Everything else (nasi, minuman) stays per-serving (1).
--    Adjust individual rows from the dashboard afterwards.
-- ------------------------------------------------------------
UPDATE `product_variants` pv
JOIN `products`   p  ON p.id = pv.product_id
JOIN `categories` c  ON c.id = p.category_id
JOIN `variants`   v  ON v.id = pv.variant_id
SET pv.`stock_per_sale` = v.`pcs`
WHERE c.`slug` = 'dimsum'
  AND v.`pcs` IS NOT NULL
  AND v.`pcs` > 1;

-- ------------------------------------------------------------
-- 4. v_top_variants now reports pieces sold (stock_qty) rather
--    than packs, with the unit count kept alongside.
-- ------------------------------------------------------------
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
