/**
 * SQL for the 10 reports.
 *
 * Conventions, applied uniformly:
 *   - Lowercase quoted identifiers ("order_id", not order_id) — Snowflake folds
 *     unquoted identifiers to uppercase and the source data is lowercase.
 *   - Output aliases are ALSO quoted (AS "month", not AS month) so the column
 *     names returned by the Query Service stay lowercase and match the React
 *     destructuring code 1:1.
 *   - Bucket name only, never the database name. The Keboola workspace's session
 *     default DB varies between Main and dev branches; hardcoding it (e.g.
 *     "KBC_USE4_5725") will break the deploy when it lands in a branch.
 *   - All numeric columns arrive as TEXT in Storage; TRY_CAST them per query.
 *   - All timestamp columns arrive as TEXT; TO_TIMESTAMP_NTZ() at the CTE
 *     boundary so downstream date math is sane.
 *   - Revenue analyses restrict to "order_status" = 'delivered'. The other
 *     statuses (canceled, unavailable, in_progress, …) are tracked separately
 *     in report #9 (delivery performance).
 */

const BUCKET = 'in.c-olist-brazilian-ecommerce';
const t = (table) => `"${BUCKET}"."${table}"`;

// 1. KPI Overview — single-row aggregate fanning out to a tile grid.
export const kpisSQL = `
  WITH delivered_orders AS (
    SELECT
      o."order_id",
      o."customer_id",
      TO_TIMESTAMP_NTZ(o."order_delivered_customer_date") AS delivered_ts,
      TO_TIMESTAMP_NTZ(o."order_estimated_delivery_date") AS estimated_ts
    FROM ${t('olist_orders_dataset')} o
    WHERE o."order_status" = 'delivered'
  ),
  order_gmv AS (
    SELECT "order_id",
      SUM(TRY_CAST("price" AS FLOAT) + TRY_CAST("freight_value" AS FLOAT)) AS gmv
    FROM ${t('olist_order_items_dataset')}
    GROUP BY 1
  ),
  order_facts AS (
    SELECT
      d."order_id",
      d.delivered_ts,
      d.estimated_ts,
      c."customer_unique_id",
      g.gmv
    FROM delivered_orders d
    LEFT JOIN ${t('olist_customers_dataset')} c ON d."customer_id" = c."customer_id"
    LEFT JOIN order_gmv g ON d."order_id" = g."order_id"
  )
  SELECT
    COUNT(*)                                    AS "total_orders",
    COUNT(DISTINCT "customer_unique_id")        AS "unique_buyers",
    ROUND(SUM(gmv), 2)                          AS "gross_revenue_brl",
    ROUND(AVG(gmv), 2)                          AS "avg_order_value_brl",
    ROUND(
      100.0 * SUM(CASE WHEN delivered_ts IS NOT NULL AND delivered_ts <= estimated_ts THEN 1 ELSE 0 END)
      / NULLIF(COUNT(*), 0), 1
    )                                           AS "on_time_pct",
    (SELECT ROUND(AVG(TRY_CAST("review_score" AS FLOAT)), 2)
     FROM ${t('olist_order_reviews_dataset')})  AS "avg_review_score"
  FROM order_facts
`;

// 2. Revenue trend, monthly — orders + revenue per YYYY-MM.
export const revenueTrendSQL = `
  WITH delivered AS (
    SELECT "order_id",
      DATE_TRUNC('month', TO_TIMESTAMP_NTZ("order_purchase_timestamp")) AS month
    FROM ${t('olist_orders_dataset')}
    WHERE "order_status" = 'delivered'
      AND "order_purchase_timestamp" IS NOT NULL
  ),
  items AS (
    SELECT "order_id",
      SUM(TRY_CAST("price" AS FLOAT) + TRY_CAST("freight_value" AS FLOAT)) AS gmv
    FROM ${t('olist_order_items_dataset')}
    GROUP BY 1
  )
  SELECT
    TO_CHAR(d.month, 'YYYY-MM')         AS "month",
    COUNT(DISTINCT d."order_id")        AS "orders",
    ROUND(SUM(i.gmv), 2)                AS "revenue_brl"
  FROM delivered d
  LEFT JOIN items i ON d."order_id" = i."order_id"
  GROUP BY 1
  ORDER BY 1
`;

// 3. Top product categories — items + revenue, English names.
export const topCategoriesSQL = `
  SELECT
    COALESCE(tr."product_category_name_english", p."product_category_name", 'unknown') AS "category",
    COUNT(*)                                       AS "items_sold",
    ROUND(SUM(TRY_CAST(oi."price" AS FLOAT)), 2)   AS "revenue_brl"
  FROM ${t('olist_order_items_dataset')} oi
  LEFT JOIN ${t('olist_products_dataset')} p ON oi."product_id" = p."product_id"
  LEFT JOIN ${t('product_category_name_translation')} tr
    ON p."product_category_name" = tr."product_category_name"
  GROUP BY 1
  ORDER BY "revenue_brl" DESC NULLS LAST
  LIMIT 15
`;

// 4. Top 20 products — per-product GMV + avg review.
export const topProductsSQL = `
  WITH item_revenue AS (
    SELECT
      oi."product_id",
      COUNT(*) AS units_sold,
      SUM(TRY_CAST(oi."price" AS FLOAT)) AS revenue
    FROM ${t('olist_order_items_dataset')} oi
    GROUP BY 1
  ),
  product_reviews AS (
    SELECT
      oi."product_id",
      AVG(TRY_CAST(r."review_score" AS FLOAT)) AS avg_review
    FROM ${t('olist_order_items_dataset')} oi
    LEFT JOIN ${t('olist_order_reviews_dataset')} r ON oi."order_id" = r."order_id"
    GROUP BY 1
  )
  SELECT
    ir."product_id"                                AS "product_id",
    COALESCE(tr."product_category_name_english", p."product_category_name", 'unknown') AS "category",
    ir.units_sold                                  AS "units_sold",
    ROUND(ir.revenue, 2)                           AS "revenue_brl",
    ROUND(pr.avg_review, 2)                        AS "avg_review"
  FROM item_revenue ir
  LEFT JOIN ${t('olist_products_dataset')} p ON ir."product_id" = p."product_id"
  LEFT JOIN ${t('product_category_name_translation')} tr
    ON p."product_category_name" = tr."product_category_name"
  LEFT JOIN product_reviews pr ON ir."product_id" = pr."product_id"
  ORDER BY ir.revenue DESC NULLS LAST
  LIMIT 20
`;

// 5. Revenue by Brazilian state (UF).
export const revenueByStateSQL = `
  WITH delivered AS (
    SELECT "order_id", "customer_id"
    FROM ${t('olist_orders_dataset')}
    WHERE "order_status" = 'delivered'
  ),
  items AS (
    SELECT "order_id",
      SUM(TRY_CAST("price" AS FLOAT) + TRY_CAST("freight_value" AS FLOAT)) AS gmv
    FROM ${t('olist_order_items_dataset')}
    GROUP BY 1
  )
  SELECT
    c."customer_state"                             AS "state",
    COUNT(DISTINCT d."order_id")                   AS "orders",
    COUNT(DISTINCT c."customer_unique_id")         AS "unique_buyers",
    ROUND(SUM(i.gmv), 2)                           AS "revenue_brl"
  FROM delivered d
  JOIN ${t('olist_customers_dataset')} c ON d."customer_id" = c."customer_id"
  LEFT JOIN items i ON d."order_id" = i."order_id"
  GROUP BY 1
  ORDER BY "revenue_brl" DESC NULLS LAST
`;

// 6. New vs returning orders per month — based on customer_unique_id first-order month.
export const newVsReturningSQL = `
  WITH orders AS (
    SELECT
      o."order_id",
      c."customer_unique_id",
      DATE_TRUNC('month', TO_TIMESTAMP_NTZ(o."order_purchase_timestamp")) AS month
    FROM ${t('olist_orders_dataset')} o
    JOIN ${t('olist_customers_dataset')} c ON o."customer_id" = c."customer_id"
    WHERE o."order_status" = 'delivered'
      AND o."order_purchase_timestamp" IS NOT NULL
  ),
  first_order AS (
    SELECT "customer_unique_id", MIN(month) AS first_month
    FROM orders
    GROUP BY 1
  )
  SELECT
    TO_CHAR(o.month, 'YYYY-MM')                                              AS "month",
    SUM(CASE WHEN o.month = f.first_month THEN 1 ELSE 0 END)                 AS "new_buyer_orders",
    SUM(CASE WHEN o.month > f.first_month THEN 1 ELSE 0 END)                 AS "returning_buyer_orders"
  FROM orders o
  JOIN first_order f USING ("customer_unique_id")
  GROUP BY 1
  ORDER BY 1
`;

// 7. Payment method mix.
export const paymentMixSQL = `
  SELECT
    "payment_type"                                          AS "payment_type",
    COUNT(*)                                                AS "n_payments",
    ROUND(AVG(TRY_CAST("payment_installments" AS FLOAT)), 2) AS "avg_installments",
    ROUND(SUM(TRY_CAST("payment_value" AS FLOAT)), 2)        AS "total_brl"
  FROM ${t('olist_order_payments_dataset')}
  WHERE "payment_type" IS NOT NULL
    AND "payment_type" != 'not_defined'
  GROUP BY 1
  ORDER BY "n_payments" DESC
`;

// 8a. Review score distribution — count per 1–5 star.
export const reviewDistributionSQL = `
  SELECT
    TRY_CAST("review_score" AS INTEGER) AS "score",
    COUNT(*)                            AS "n_reviews"
  FROM ${t('olist_order_reviews_dataset')}
  WHERE TRY_CAST("review_score" AS INTEGER) BETWEEN 1 AND 5
  GROUP BY 1
  ORDER BY 1
`;

// 8b. Review trend — monthly avg star score.
export const reviewTrendSQL = `
  SELECT
    TO_CHAR(DATE_TRUNC('month', TO_TIMESTAMP_NTZ("review_creation_date")), 'YYYY-MM') AS "month",
    ROUND(AVG(TRY_CAST("review_score" AS FLOAT)), 3) AS "avg_score",
    COUNT(*)                                         AS "n_reviews"
  FROM ${t('olist_order_reviews_dataset')}
  WHERE "review_creation_date" IS NOT NULL
  GROUP BY 1
  ORDER BY 1
`;

// 9. Delivery performance — on-time vs late vs other, + avg days-to-deliver.
export const deliveryPerformanceSQL = `
  WITH orders AS (
    SELECT
      "order_id",
      "order_status",
      TO_TIMESTAMP_NTZ("order_purchase_timestamp") AS purchase_ts,
      TO_TIMESTAMP_NTZ("order_delivered_customer_date") AS delivered_ts,
      TO_TIMESTAMP_NTZ("order_estimated_delivery_date") AS estimated_ts
    FROM ${t('olist_orders_dataset')}
  )
  SELECT
    CASE
      WHEN "order_status" = 'delivered' AND delivered_ts <= estimated_ts THEN 'on_time'
      WHEN "order_status" = 'delivered' AND delivered_ts >  estimated_ts THEN 'late'
      WHEN "order_status" IN ('canceled', 'unavailable')                  THEN 'not_fulfilled'
      ELSE 'in_progress'
    END                                                       AS "bucket",
    COUNT(*)                                                  AS "n_orders",
    ROUND(AVG(DATEDIFF('day', purchase_ts, delivered_ts)), 1) AS "avg_days_to_deliver"
  FROM orders
  GROUP BY 1
  ORDER BY "n_orders" DESC
`;

// 10. Top 20 sellers by GMV.
export const topSellersSQL = `
  WITH item_facts AS (
    SELECT
      oi."seller_id",
      oi."order_id",
      TRY_CAST(oi."price" AS FLOAT) + TRY_CAST(oi."freight_value" AS FLOAT) AS line_gmv
    FROM ${t('olist_order_items_dataset')} oi
  ),
  seller_reviews AS (
    SELECT
      oi."seller_id",
      AVG(TRY_CAST(r."review_score" AS FLOAT)) AS avg_review
    FROM ${t('olist_order_items_dataset')} oi
    LEFT JOIN ${t('olist_order_reviews_dataset')} r ON oi."order_id" = r."order_id"
    GROUP BY 1
  ),
  agg AS (
    SELECT
      "seller_id",
      COUNT(*) AS items_sold,
      COUNT(DISTINCT "order_id") AS orders_fulfilled,
      SUM(line_gmv) AS gmv
    FROM item_facts
    GROUP BY 1
  )
  SELECT
    a."seller_id"                                  AS "seller_id",
    s."seller_state"                               AS "seller_state",
    s."seller_city"                                AS "seller_city",
    a.items_sold                                   AS "items_sold",
    a.orders_fulfilled                             AS "orders_fulfilled",
    ROUND(a.gmv, 2)                                AS "gmv_brl",
    ROUND(sr.avg_review, 2)                        AS "avg_review"
  FROM agg a
  LEFT JOIN ${t('olist_sellers_dataset')} s ON a."seller_id" = s."seller_id"
  LEFT JOIN seller_reviews sr ON a."seller_id" = sr."seller_id"
  ORDER BY a.gmv DESC NULLS LAST
  LIMIT 20
`;
