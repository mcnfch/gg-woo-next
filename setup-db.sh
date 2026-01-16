#!/bin/bash

# Database setup script for Next.js WooCommerce app

set -e

echo "🚀 Setting up database for Next.js WooCommerce app..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

# Stop and remove existing container if it exists
if docker ps -a --format 'table {{.Names}}' | grep -q "nextfaster-db"; then
    echo "🛑 Stopping existing database container..."
    docker stop nextfaster-db || true
    docker rm nextfaster-db || true
fi

# Start PostgreSQL container with persistent storage
echo "🐘 Starting PostgreSQL container..."
docker run -d \
    --name nextfaster-db \
    -p 5432:5432 \
    -e POSTGRES_DB=nextfaster \
    -e POSTGRES_USER=postgres \
    -e POSTGRES_PASSWORD=postgres \
    -v nextfaster_data:/var/lib/postgresql/data \
    postgres:15

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
sleep 5

# Check if database is accessible
max_attempts=30
attempt=1
while [ $attempt -le $max_attempts ]; do
    if docker exec nextfaster-db pg_isready -U postgres > /dev/null 2>&1; then
        echo "✅ PostgreSQL is ready!"
        break
    fi
    echo "   Attempt $attempt/$max_attempts - waiting for database..."
    sleep 2
    attempt=$((attempt + 1))
done

if [ $attempt -gt $max_attempts ]; then
    echo "❌ Database failed to start within expected time"
    exit 1
fi

# Reset database schema
echo "🗃️  Setting up database schema..."
npx prisma db push --force-reset

# Seed categories
echo "📂 Seeding categories..."
node scripts/seed-categories.js

# Seed products
echo "📦 Seeding products..."
node scripts/seed-products.js

echo "🎉 Database setup complete!"
echo ""
echo "Database is running on: localhost:5432"
echo "Database name: nextfaster"
echo "Username: postgres"
echo "Password: postgres"
echo ""
echo "To manage the database:"
echo "  Start:  docker start nextfaster-db"
echo "  Stop:   docker stop nextfaster-db"
echo "  Remove: docker rm nextfaster-db"
echo ""