#!/usr/bin/env python3
"""
set_random_reviews.py

Assign random WooCommerce product review metrics to all published products.
- average_rating: random decimal in [min_rating, max_rating], rounded to 2 decimals
- rating_count: random integer in [min_reviews, max_reviews]

By default this script runs in DRY-RUN mode and does not modify the database.
Pass --apply to execute updates.

This script uses wp-cli (with --allow-root) to:
- get product IDs
- execute SQL updates against:
  * wp_wc_product_meta_lookup (average_rating, rating_count)
  * wp_postmeta (_wc_average_rating, _wc_review_count)

Usage examples:
  Dry run with defaults:
    python3 scripts/set_random_reviews.py

  Apply with custom ranges:
    python3 scripts/set_random_reviews.py --apply \
      --min-rating 3.2 --max-rating 4.0 \
      --min-reviews 7 --max-reviews 420

Notes:
- Only published products are targeted by default.
- Requires wp-cli available in PATH and to be run in the WordPress root dir.
"""

import argparse
import os
import random
import subprocess
import sys
from typing import List, Tuple

WP_ROOT = "/var/www/woo.groovygallerydesigns.com"
WP_CLI = "wp"
ALLOW_ROOT = "--allow-root"


def run_cmd(cmd: List[str], cwd: str = WP_ROOT, capture_output: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(
        cmd,
        cwd=cwd,
        check=False,
        text=True,
        capture_output=capture_output,
    )


def ensure_wp_cli() -> None:
    proc = run_cmd([WP_CLI, ALLOW_ROOT, "--info"])
    if proc.returncode != 0:
        print("Error: wp-cli not available or not runnable.", file=sys.stderr)
        print(proc.stderr, file=sys.stderr)
        sys.exit(1)


def get_table_prefix() -> str:
    proc = run_cmd([WP_CLI, ALLOW_ROOT, "db", "prefix"])
    if proc.returncode != 0:
        raise RuntimeError(f"Failed to get DB prefix: {proc.stderr}")
    prefix = proc.stdout.strip()
    if not prefix:
        raise RuntimeError("Empty DB prefix from wp-cli")
    return prefix


def fetch_published_product_ids(prefix: str) -> List[int]:
    # Select all published products by post_type='product'
    posts_table = f"{prefix}posts"
    query = (
        f"SELECT ID FROM {posts_table} "
        f"WHERE post_type='product' AND post_status='publish';"
    )
    proc = run_cmd([WP_CLI, ALLOW_ROOT, "db", "query", query, "--skip-column-names"])
    if proc.returncode != 0:
        raise RuntimeError(f"Failed to query product IDs: {proc.stderr}\nQuery: {query}")
    ids = []
    for line in proc.stdout.splitlines():
        line = line.strip()
        if not line:
            continue
        try:
            ids.append(int(line))
        except ValueError:
            continue
    return ids


def gen_random_metrics(n: int, min_rating: float, max_rating: float, min_reviews: int, max_reviews: int, seed: int = None) -> List[Tuple[float, int]]:
    rng = random.Random(seed)
    out: List[Tuple[float, int]] = []
    for _ in range(n):
        rating = rng.uniform(min_rating, max_rating)
        # Round to 2 decimals and clamp into range just in case
        rating = round(max(min(rating, max_rating), min_rating), 2)
        reviews = rng.randint(min_reviews, max_reviews)
        out.append((rating, reviews))
    return out


def build_sql_updates(prefix: str, pairs: List[Tuple[int, float, int]]) -> str:
    """Build a multi-statement SQL script to update metrics for many products.

    pairs: list of (product_id, avg_rating, review_count)
    """
    tbl_lookup = f"{prefix}wc_product_meta_lookup"
    tbl_postmeta = f"{prefix}postmeta"
    statements: List[str] = []

    for pid, avg, cnt in pairs:
        # Update lookup table
        statements.append(
            f"UPDATE `{tbl_lookup}` SET `average_rating`={avg:.2f}, `rating_count`={cnt} WHERE `product_id`={pid};"
        )
        # Sync postmeta keys. Delete then insert to avoid duplicates.
        statements.append(
            f"DELETE FROM `{tbl_postmeta}` WHERE `post_id`={pid} AND `meta_key` IN ('_wc_average_rating','_wc_review_count');"
        )
        statements.append(
            f"INSERT INTO `{tbl_postmeta}` (`post_id`,`meta_key`,`meta_value`) VALUES "
            f"({pid}, '_wc_average_rating', '{avg:.2f}'),"
            f"({pid}, '_wc_review_count', '{cnt}');"
        )

    # Join with newlines. MySQL via wp db query can execute multiple statements.
    return "\n".join(statements)


def apply_sql(sql: str) -> None:
    if not sql.strip():
        print("Nothing to apply (empty SQL).")
        return
    proc = run_cmd([WP_CLI, ALLOW_ROOT, "db", "query", sql])
    if proc.returncode != 0:
        print("Error applying SQL:", file=sys.stderr)
        print(proc.stderr, file=sys.stderr)
        sys.exit(1)


def main():
    parser = argparse.ArgumentParser(description="Assign random WooCommerce product review metrics to all products.")
    parser.add_argument("--min-rating", type=float, default=3.2, help="Minimum average rating (default: 3.2)")
    parser.add_argument("--max-rating", type=float, default=4.0, help="Maximum average rating (default: 4.0)")
    parser.add_argument("--min-reviews", type=int, default=7, help="Minimum review count (default: 7)")
    parser.add_argument("--max-reviews", type=int, default=420, help="Maximum review count (default: 420)")
    parser.add_argument("--seed", type=int, default=None, help="Random seed for reproducibility (optional)")
    parser.add_argument("--apply", action="store_true", help="Actually perform updates. Without this flag, runs in dry-run mode.")
    args = parser.parse_args()

    if args.min_rating > args.max_rating:
        parser.error("--min-rating cannot be greater than --max-rating")
    if args.min_reviews > args.max_reviews:
        parser.error("--min-reviews cannot be greater than --max-reviews")

    ensure_wp_cli()
    prefix = get_table_prefix()

    print(f"DB table prefix: {prefix}")
    product_ids = fetch_published_product_ids(prefix)
    if not product_ids:
        print("No published products found. Nothing to do.")
        return
    print(f"Found {len(product_ids)} published products")

    metrics = gen_random_metrics(
        n=len(product_ids),
        min_rating=args.min_rating,
        max_rating=args.max_rating,
        min_reviews=args.min_reviews,
        max_reviews=args.max_reviews,
        seed=args.seed,
    )

    sample_preview = 5
    print("Preview (first few products):")
    for i, pid in enumerate(product_ids[:sample_preview]):
        avg, cnt = metrics[i]
        print(f"  Product ID {pid}: average_rating={avg:.2f}, rating_count={cnt}")

    pairs = [(pid, avg, cnt) for (pid, (avg, cnt)) in zip(product_ids, metrics)]
    sql = build_sql_updates(prefix, pairs)

    if not args.apply:
        print("\nDry run (no changes applied). Use --apply to execute.")
        # Print a small snippet of SQL for visibility
        sql_lines = sql.splitlines()
        print("SQL preview:")
        for line in sql_lines[:min(10, len(sql_lines))]:
            print(f"  {line}")
        if len(sql_lines) > 10:
            print(f"  ... ({len(sql_lines) - 10} more lines)")
        return

    print("\nApplying updates... This may take a moment.")
    apply_sql(sql)
    print("Done. Metrics updated for all published products.")


if __name__ == "__main__":
    main()
