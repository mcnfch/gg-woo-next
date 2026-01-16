#!/bin/bash

# WordPress Docker Restore Script
set -e

echo "=== WordPress Docker Restore ==="
echo ""
echo "This script will restore your WordPress Docker setup."
echo "Make sure Docker and Docker Compose are installed."
echo ""
read -p "Press Enter to continue or Ctrl+C to cancel..."

# Stop any existing containers
echo ""
echo "Stopping any existing containers..."
docker-compose down -v 2>/dev/null || true

# Create volumes
echo ""
echo "Creating Docker volumes..."
docker volume create wp_wp_data
docker volume create wp_db_data

# Restore WordPress files
echo ""
echo "Restoring WordPress files..."
docker run --rm -v wp_wp_data:/data -v "$(pwd)":/backup alpine sh -c "cd /data && tar xzf /backup/wp-files.tar.gz"

# Restore MySQL data
echo ""
echo "Restoring MySQL data..."
docker run --rm -v wp_db_data:/data -v "$(pwd)":/backup alpine sh -c "cd /data && tar xzf /backup/db-files.tar.gz"

# Start containers
echo ""
echo "Starting Docker containers..."
docker-compose up -d

# Wait for MySQL to be ready
echo ""
echo "Waiting for MySQL to be ready..."
sleep 10

# Import database
echo ""
echo "Importing database..."
docker exec -i wp-db mysql -u wordpress -p'mcnfch !QAZ@WSX3edc' wordpress < database.sql

echo ""
echo "✓ Restore complete!"
echo ""
echo "Your WordPress site should now be running."
echo "If you're using HTTPS, make sure to:"
echo "1. Copy the certs directory to the parent directory"
echo "2. Copy nginx.conf to the parent directory"
echo "3. Update domain names in nginx.conf if needed"
echo "4. Restart nginx: docker-compose restart nginx"
