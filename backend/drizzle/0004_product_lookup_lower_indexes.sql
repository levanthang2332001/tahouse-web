-- Case-insensitive product lookups (LOWER(slug) / LOWER(code) = ?) used a full scan of products.
-- Expression indexes let SQLite answer them with an index search.
CREATE INDEX IF NOT EXISTS `products_slug_lower_idx` ON `products` (lower("slug"));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `products_code_lower_idx` ON `products` (lower("code"));
