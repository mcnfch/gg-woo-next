#!/usr/bin/env python3
"""Aggregate product review metrics from the Postgres store."""

from __future__ import annotations

import argparse
import os
import sys
from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP
from typing import Iterable, List
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

try:  # Optional env loader for local development
    from dotenv import load_dotenv  # type: ignore
except ImportError:  # pragma: no cover - optional dependency
    load_dotenv = None  # type: ignore

try:
    import psycopg
    from psycopg.rows import dict_row
except ImportError as exc:  # pragma: no cover - fail fast with guidance
    raise SystemExit(
        "psycopg is required. Install it with `pip install psycopg[binary]`"
    ) from exc


@dataclass
class ProductReviewStats:
    product_id: int
    name: str
    review_count: int
    average_rating: Decimal | None


@dataclass
class AggregateStats:
    products: List[ProductReviewStats]
    total_reviews: int
    weighted_average_rating: Decimal | None


def fetch_product_review_stats(database_url: str) -> Iterable[ProductReviewStats]:
    """Return per-product review stats from the database."""
    query = """
        SELECT
            id,
            name,
            COALESCE("ratingCount", 0) AS review_count,
            NULLIF("averageRating", 0) AS average_rating
        FROM public.products
        ORDER BY name;
    """

    with psycopg.connect(database_url, row_factory=dict_row) as conn:
        with conn.cursor() as cur:
            cur.execute(query)
            for row in cur:
                yield ProductReviewStats(
                    product_id=int(row["id"]),
                    name=row["name"],
                    review_count=int(row["review_count"] or 0),
                    average_rating=(
                        Decimal(str(row["average_rating"]))
                        if row["average_rating"] is not None
                        else None
                    ),
                )


def aggregate_stats(products: Iterable[ProductReviewStats]) -> AggregateStats:
    products = list(products)
    total_reviews = sum(p.review_count for p in products)

    weighted_sum = Decimal("0")
    for p in products:
        if p.review_count > 0 and p.average_rating is not None:
            weighted_sum += p.average_rating * p.review_count

    weighted_average = None
    if total_reviews > 0:
        weighted_average = (weighted_sum / Decimal(total_reviews)).quantize(
            Decimal("0.01"), rounding=ROUND_HALF_UP
        )

    return AggregateStats(
        products=products,
        total_reviews=total_reviews,
        weighted_average_rating=weighted_average,
    )


def normalize_database_url(database_url: str) -> str:
    """Rewrite Prisma-style schema query parameters into Postgres options."""
    split = urlsplit(database_url)
    if not split.query:
        return database_url

    kept_params: List[tuple[str, str]] = []
    for key, value in parse_qsl(split.query, keep_blank_values=True):
        if key == "schema":
            continue  # Prisma-specific, not understood by libpq
        kept_params.append((key, value))

    new_query = urlencode(kept_params, doseq=True)
    return urlunsplit((split.scheme, split.netloc, split.path, new_query, split.fragment))


def load_database_url(cli_database_url: str | None = None) -> str:
    if load_dotenv:
        load_dotenv()

    database_url = cli_database_url or os.getenv("DATABASE_URL")
    if not database_url:
        raise SystemExit(
            "DATABASE_URL is not set. Pass --database-url or define it in the environment/.env."
        )
    return normalize_database_url(database_url)


def format_decimal(value: Decimal | None) -> str:
    if value is None:
        return "n/a"
    quantized = value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return f"{quantized:.2f}"


def parse_args(argv: List[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Summarise product review counts and average ratings using the Postgres store."
        )
    )
    parser.add_argument(
        "--database-url",
        dest="database_url",
        help="PostgreSQL connection string. Defaults to $DATABASE_URL if unset.",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=None,
        help="Optionally limit the number of products shown in the detailed output.",
    )
    return parser.parse_args(argv)


def main(argv: List[str] | None = None) -> int:
    args = parse_args(argv or sys.argv[1:])
    database_url = load_database_url(args.database_url)

    stats = aggregate_stats(fetch_product_review_stats(database_url))

    print("Product review metrics")
    print("=======================")
    if stats.products:
        to_show = stats.products
        if args.limit is not None:
            to_show = to_show[: args.limit]
        for product in to_show:
            avg = format_decimal(product.average_rating)
            print(
                f"- {product.name} (id={product.product_id}): {product.review_count} reviews, average {avg}"
            )
        if args.limit is not None and len(stats.products) > args.limit:
            print(
                f"  ... skipped {len(stats.products) - args.limit} additional products (use --limit to adjust)"
            )
    else:
        print("No products found.")

    print("\nTotals")
    print("------")
    print(f"Total reviews: {stats.total_reviews}")
    print(
        "Overall weighted average rating: "
        f"{format_decimal(stats.weighted_average_rating)}\n"
    )

    return 0


if __name__ == "__main__":  # pragma: no cover
    raise SystemExit(main())
