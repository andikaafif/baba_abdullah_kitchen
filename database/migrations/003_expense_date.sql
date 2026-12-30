-- ============================================================
--  Baba Abdullah Kitchen — Migration 003
--  Expenses record WHEN the spend actually happened, not only
--  when the row was typed in.
--
--  Why: `created_at` is the record timestamp. An expense entered
--  today for last week's shopping could only ever be filtered and
--  grouped by today's date, so the daily/weekly/monthly report
--  never matched reality. `expense_date` is an OPTIONAL business
--  date; when it is NULL the record date stands in, so existing
--  rows and any caller that omits it keep the old behaviour.
--
--  Target: MariaDB 10.4+ / MySQL 5.7+
--
--  RUN ONCE. Back up first:
--    mysqldump -u root baba_abdullah_kitchen > backup.sql
-- ============================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+07:00";

ALTER TABLE `expenses`
  ADD COLUMN `expense_date` DATE NULL
    COMMENT 'When the expense happened; NULL falls back to created_at'
    AFTER `original_price`,
  ADD KEY `idx_expenses_expense_date` (`expense_date`);

-- Existing rows have no business date on file, so the record date is the best
-- available answer. This mirrors what the queries do for NULL anyway.
UPDATE `expenses`
   SET `expense_date` = DATE(`created_at`)
 WHERE `expense_date` IS NULL;
