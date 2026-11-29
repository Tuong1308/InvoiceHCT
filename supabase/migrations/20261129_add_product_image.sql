-- ============================================================
-- ADD OPTIONAL PRODUCT IMAGE URL
-- Safe to run on existing database
-- ============================================================

alter table products
  add column if not exists image_url text;
