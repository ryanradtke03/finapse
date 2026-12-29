-- Finapse now has its own categories (see apps/api/src/lib/categories.ts).
-- Plaid's columns stay as they are and are mapped when read. This converts what
-- users chose themselves: category overrides, merchant rules and budgets.
-- Custom categories (CUSTOM_*) are left alone.

-- The new category for one of Plaid's.
CREATE FUNCTION pg_temp.new_category(old TEXT) RETURNS TEXT LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN starts_with(old, 'CUSTOM_') THEN old
    WHEN old = 'LOAN_PAYMENTS_CREDIT_CARD_PAYMENT' THEN 'TRANSFERS'
    WHEN old = 'LOAN_PAYMENTS_MORTGAGE_PAYMENT' THEN 'HOUSING_MORTGAGE'
    WHEN old = 'FOOD_AND_DRINK_GROCERIES' THEN 'GROCERIES'
    WHEN old = 'MEDICAL_PHARMACIES_AND_SUPPLEMENTS' THEN 'HEALTH_PHARMACY'
    WHEN old = 'MEDICAL_VETERINARY_SERVICES' THEN 'OTHER'
    WHEN old = 'PERSONAL_CARE_GYMS_AND_FITNESS_CENTERS' THEN 'HEALTH_GYM'
    WHEN old = 'GENERAL_SERVICES_AUTOMOTIVE' THEN 'TRANSPORTATION_CAR_REPAIRS'
    WHEN old = 'GENERAL_SERVICES_INSURANCE' THEN 'BILLS_INSURANCE'
    WHEN old = 'GOVERNMENT_AND_NON_PROFIT_TAX_PAYMENT' THEN 'DEBT_AND_FEES_TAXES'
    WHEN old = 'TRANSPORTATION_GAS' THEN 'TRANSPORTATION_GAS'
    WHEN old IN ('TRANSPORTATION_BIKES_AND_SCOOTERS', 'TRANSPORTATION_PUBLIC_TRANSIT',
                 'TRANSPORTATION_TAXIS_AND_RIDE_SHARES') THEN 'TRANSPORTATION_TRANSIT'
    WHEN old IN ('TRANSPORTATION_PARKING', 'TRANSPORTATION_TOLLS')
      THEN 'TRANSPORTATION_PARKING_AND_TOLLS'
    WHEN old = 'RENT_AND_UTILITIES_RENT' THEN 'HOUSING_RENT'
    WHEN old IN ('RENT_AND_UTILITIES_GAS_AND_ELECTRICITY', 'RENT_AND_UTILITIES_WATER',
                 'RENT_AND_UTILITIES_SEWAGE_AND_WASTE_MANAGEMENT') THEN 'BILLS_POWER_AND_WATER'
    WHEN old IN ('RENT_AND_UTILITIES_INTERNET_AND_CABLE', 'RENT_AND_UTILITIES_TELEPHONE')
      THEN 'BILLS_INTERNET_AND_PHONE'
    -- Everything else goes by Plaid's broad category.
    WHEN starts_with(old, 'INCOME') THEN 'INCOME'
    WHEN starts_with(old, 'TRANSFER_') THEN 'TRANSFERS'
    WHEN starts_with(old, 'LOAN_DISBURSEMENTS') THEN 'DEBT_AND_FEES'
    WHEN starts_with(old, 'LOAN_PAYMENTS') THEN 'DEBT_AND_FEES_LOANS'
    WHEN starts_with(old, 'BANK_FEES') THEN 'DEBT_AND_FEES_BANK_FEES'
    WHEN starts_with(old, 'ENTERTAINMENT') THEN 'ENTERTAINMENT'
    WHEN starts_with(old, 'FOOD_AND_DRINK') THEN 'DINING'
    WHEN starts_with(old, 'GENERAL_MERCHANDISE') THEN 'SHOPPING'
    WHEN starts_with(old, 'HOME_IMPROVEMENT') THEN 'HOUSING_HOME'
    WHEN starts_with(old, 'MEDICAL') THEN 'HEALTH_MEDICAL'
    WHEN starts_with(old, 'PERSONAL_CARE') THEN 'PERSONAL_CARE'
    WHEN starts_with(old, 'TRANSPORTATION') THEN 'TRANSPORTATION'
    WHEN starts_with(old, 'TRAVEL') THEN 'TRAVEL'
    WHEN starts_with(old, 'RENT_AND_UTILITIES') THEN 'BILLS'
    ELSE 'OTHER'
  END
$$;

-- ── Budgets ─────────────────────────────────────────────────────────────────
-- Goes first, because it reads the old overrides.

-- Plaid's broad categories that a budget could cover as a whole. `fallback` is
-- the new category when there is no spending to go by.
CREATE TEMP TABLE old_groups (name TEXT PRIMARY KEY, fallback TEXT NOT NULL);
INSERT INTO old_groups VALUES
  ('BANK_FEES', 'DEBT_AND_FEES_BANK_FEES'),
  ('ENTERTAINMENT', 'ENTERTAINMENT'),
  ('FOOD_AND_DRINK', 'DINING'),
  ('GENERAL_MERCHANDISE', 'SHOPPING'),
  ('GENERAL_SERVICES', 'OTHER'),
  ('GOVERNMENT_AND_NON_PROFIT', 'OTHER'),
  ('HOME_IMPROVEMENT', 'HOUSING_HOME'),
  ('LOAN_PAYMENTS', 'DEBT_AND_FEES_LOANS'),
  ('MEDICAL', 'HEALTH'),
  ('PERSONAL_CARE', 'PERSONAL_CARE'),
  ('RENT_AND_UTILITIES', 'HOUSING'),
  ('TRANSPORTATION', 'TRANSPORTATION'),
  ('TRAVEL', 'TRAVEL');

-- Some groups now span several categories: Food & Drink is Groceries and Dining
-- out. Their limit is split in whole dollars by what was spent on each in the
-- budget's month and the two before, so the parts add up to the old limit.
CREATE TEMP TABLE group_shares AS
WITH spending AS (
  SELECT
    b.id,
    CASE
      WHEN b.category = 'RENT_AND_UTILITIES' AND starts_with(n.category, 'BILLS') THEN 'BILLS'
      WHEN b.category = 'MEDICAL' AND starts_with(n.category, 'HEALTH') THEN 'HEALTH'
      WHEN b.category = 'TRANSPORTATION' THEN 'TRANSPORTATION'
      ELSE n.category
    END AS category,
    SUM(t.amount) AS spent
  FROM budgets b
  JOIN old_groups g ON g.name = b.category
  JOIN plaid_items i ON i.user_id = b.user_id
  JOIN accounts a ON a.plaid_item_id = i.id
  JOIN transactions t ON t.account_id = a.id
  CROSS JOIN LATERAL (
    SELECT COALESCE(t.user_category, t.personal_finance_category_detail,
                    t.personal_finance_category) AS old
  ) o
  CROSS JOIN LATERAL (SELECT pg_temp.new_category(o.old) AS category) n
  WHERE t.deleted_at IS NULL
    AND t.amount > 0
    AND t.date >= b.period_start - INTERVAL '2 months'
    AND t.date < b.period_start + INTERVAL '1 month'
    AND (o.old = b.category OR starts_with(o.old, b.category || '_'))
    AND n.category <> 'TRANSFERS'
  GROUP BY 1, 2
),
ranked AS (
  SELECT
    b.id,
    s.category,
    ROUND(b.limit_amount * s.spent / SUM(s.spent) OVER (PARTITION BY b.id)) AS share,
    ROW_NUMBER() OVER (PARTITION BY b.id ORDER BY s.spent DESC, s.category) AS rank
  FROM spending s
  JOIN budgets b ON b.id = s.id
)
-- The biggest one takes whatever rounding leaves over.
SELECT
  r.id,
  r.category,
  CASE
    WHEN r.rank = 1 THEN b.limit_amount
      - COALESCE((SELECT SUM(o.share) FROM ranked o WHERE o.id = r.id AND o.rank > 1), 0)
    ELSE r.share
  END AS limit_amount
FROM ranked r
JOIN budgets b ON b.id = r.id
UNION ALL
SELECT b.id, g.fallback, b.limit_amount
FROM budgets b
JOIN old_groups g ON g.name = b.category
WHERE NOT EXISTS (SELECT 1 FROM spending s WHERE s.id = b.id);

-- One new category can come from several old budgets, so their limits are added
-- up. A budget that sat inside a whole-group one (Coffee in Food & Drink) was
-- already part of that limit, so there the larger of the two is kept.
--
-- Two kinds have no successor and are dropped: Subscription, which is now a tag
-- instead of a category, and card payments, which never counted as spending.
CREATE TEMP TABLE new_budgets AS
WITH parts AS (
  SELECT b.user_id, b.period_start, b.created_at, b.category AS old_group,
         s.category, s.limit_amount, TRUE AS is_group
  FROM group_shares s
  JOIN budgets b ON b.id = s.id
  UNION ALL
  SELECT b.user_id, b.period_start, b.created_at,
         (SELECT g.name FROM old_groups g WHERE starts_with(b.category, g.name || '_')),
         pg_temp.new_category(b.category), b.limit_amount, FALSE
  FROM budgets b
  WHERE b.category NOT IN (SELECT name FROM old_groups)
    AND b.category <> 'SUBSCRIPTION'
    AND NOT starts_with(b.category, 'CUSTOM_')
),
per_group AS (
  SELECT user_id, period_start, category, old_group, MIN(created_at) AS created_at,
         GREATEST(SUM(limit_amount) FILTER (WHERE is_group),
                  SUM(limit_amount) FILTER (WHERE NOT is_group)) AS limit_amount
  FROM parts
  GROUP BY user_id, period_start, category, old_group
)
SELECT user_id, period_start, category, MIN(created_at) AS created_at,
       SUM(limit_amount) AS limit_amount
FROM per_group
WHERE category <> 'TRANSFERS'
GROUP BY user_id, period_start, category
HAVING SUM(limit_amount) > 0;

DELETE FROM budgets WHERE NOT starts_with(category, 'CUSTOM_');

INSERT INTO budgets (id, user_id, category, limit_amount, period_start, created_at, updated_at)
SELECT gen_random_uuid()::TEXT, user_id, category, limit_amount, period_start, created_at, NOW()
FROM new_budgets;

-- ── Overrides and merchant rules ────────────────────────────────────────────
-- Subscription is a tag now, so these go back to the bank's own category.
UPDATE transactions SET user_category = NULL, category_source = NULL
WHERE user_category = 'SUBSCRIPTION';

DELETE FROM merchant_category_rules WHERE category = 'SUBSCRIPTION';

UPDATE transactions SET user_category = pg_temp.new_category(user_category)
WHERE user_category IS NOT NULL;

UPDATE merchant_category_rules SET category = pg_temp.new_category(category);

DROP TABLE new_budgets, group_shares, old_groups;
DROP FUNCTION pg_temp.new_category(TEXT);
