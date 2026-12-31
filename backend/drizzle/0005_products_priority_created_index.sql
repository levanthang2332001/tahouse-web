-- Default product list order is (priority ASC, created_at DESC): without a matching index SQLite sorted
-- every product on each page request, which used up the D1 free read quota.
-- Already applied to the live D1 (tahouseta); IF NOT EXISTS keeps re-running it harmless.
CREATE INDEX IF NOT EXISTS `products_priority_created_idx` ON `products` (`priority`, `created_at` DESC);
