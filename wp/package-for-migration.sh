#!/bin/bash

# WordPress Docker Migration Package Script
# This script packages your WordPress Docker setup with all data for migration

set -e

echo "=== WordPress Docker Migration Packager ==="
echo ""

# Configuration
BACKUP_DIR="./migration-package"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
PACKAGE_NAME="wordpress-docker-migration-${TIMESTAMP}.tar.gz"

# Create backup directory
echo "Creating backup directory..."
mkdir -p "$BACKUP_DIR"

# 1. Copy existing database backup
echo ""
echo "Step 1: Copying existing database backup..."
if [ -f "woo_groovy_backup_20260101_225553.sql" ]; then
    cp woo_groovy_backup_20260101_225553.sql "$BACKUP_DIR/database.sql"
    echo "✓ Database backup copied to $BACKUP_DIR/database.sql"
else
    echo "Warning: woo_groovy_backup_20260101_225553.sql not found!"
    echo "Exporting fresh database backup..."
    docker exec wp-db mysqldump -u wordpress -p'mcnfch !QAZ@WSX3edc' wordpress > "$BACKUP_DIR/database.sql"
    echo "✓ Database exported to $BACKUP_DIR/database.sql"
fi

# 2. Export Docker volumes
echo ""
echo "Step 2: Exporting WordPress files volume..."
docker run --rm -v wp_wp_data:/data -v "$(pwd)/$BACKUP_DIR":/backup alpine tar czf /backup/wp-files.tar.gz -C /data .
echo "✓ WordPress files exported to $BACKUP_DIR/wp-files.tar.gz"

echo ""
echo "Step 3: Exporting MySQL data volume..."
docker run --rm -v wp_db_data:/data -v "$(pwd)/$BACKUP_DIR":/backup alpine tar czf /backup/db-files.tar.gz -C /data .
echo "✓ MySQL data exported to $BACKUP_DIR/db-files.tar.gz"

# 3. Copy configuration files
echo ""
echo "Step 4: Copying configuration files..."
cp docker-compose.yml "$BACKUP_DIR/"
cp ../nginx.conf "$BACKUP_DIR/" 2>/dev/null || echo "Note: nginx.conf not found, skipping"
cp -r ../certs "$BACKUP_DIR/" 2>/dev/null || echo "Note: certs directory not found, skipping"

# 4. Create restore script
echo ""
echo "Step 5: Creating restore script..."
cat > "$BACKUP_DIR/restore.sh" << 'RESTORE_SCRIPT'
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
RESTORE_SCRIPT

chmod +x "$BACKUP_DIR/restore.sh"
echo "✓ Restore script created"

# 5. Create README
echo ""
echo "Step 6: Creating README..."
cat > "$BACKUP_DIR/README.md" << 'README'
# WordPress Docker Migration Package

This package contains everything needed to migrate your WordPress Docker setup to another server.

## Contents

- `docker-compose.yml` - Docker Compose configuration
- `database.sql` - MySQL database dump
- `wp-files.tar.gz` - WordPress files volume backup
- `db-files.tar.gz` - MySQL data volume backup
- `nginx.conf` - Nginx configuration (if present)
- `certs/` - SSL certificates (if present)
- `restore.sh` - Automated restore script

## Prerequisites on Target Server

1. Docker installed
2. Docker Compose installed
3. Ports 80 and 443 available

## Migration Steps

### Option 1: Automated Restore (Recommended)

1. Extract this package on the target server
2. Navigate to the extracted directory
3. Run the restore script:
   ```bash
   ./restore.sh
   ```

### Option 2: Manual Restore

1. Extract this package on the target server
2. Create Docker volumes:
   ```bash
   docker volume create wp_wp_data
   docker volume create wp_db_data
   ```

3. Restore WordPress files:
   ```bash
   docker run --rm -v wp_wp_data:/data -v $(pwd):/backup alpine sh -c "cd /data && tar xzf /backup/wp-files.tar.gz"
   ```

4. Restore MySQL data:
   ```bash
   docker run --rm -v wp_db_data:/data -v $(pwd):/backup alpine sh -c "cd /data && tar xzf /backup/db-files.tar.gz"
   ```

5. Start containers:
   ```bash
   docker-compose up -d
   ```

6. Wait for MySQL to be ready (about 10 seconds), then import database:
   ```bash
   docker exec -i wp-db mysql -u wordpress -p'mcnfch !QAZ@WSX3edc' wordpress < database.sql
   ```

## Post-Migration Steps

1. If using HTTPS with custom certificates:
   - Copy `certs/` directory to parent directory
   - Copy `nginx.conf` to parent directory
   - Update domain names in nginx.conf if needed
   - Restart nginx: `docker-compose restart nginx`

2. Update WordPress site URL if domain changed:
   ```bash
   docker exec -it wp-db mysql -u wordpress -p'mcnfch !QAZ@WSX3edc' wordpress
   ```
   Then run:
   ```sql
   UPDATE wp_options SET option_value = 'https://your-new-domain.com' WHERE option_name IN ('siteurl', 'home');
   ```

3. Verify WooCommerce API keys still work

## Troubleshooting

- If containers don't start, check logs: `docker-compose logs`
- If database import fails, ensure MySQL is fully started: `docker-compose logs db`
- For permission issues, check volume ownership: `docker exec wp-app ls -la /var/www/html`

## Security Notes

- Change database passwords in docker-compose.yml after migration
- Regenerate SSL certificates for new domain
- Update WooCommerce API keys if domain changed
README

echo "✓ README created"

# 6. Package everything
echo ""
echo "Step 7: Creating final tar.gz package..."
cd "$BACKUP_DIR"
tar czf "../$PACKAGE_NAME" .
cd ..
echo "✓ Package created: $PACKAGE_NAME"

# Calculate size
PACKAGE_SIZE=$(du -h "$PACKAGE_NAME" | cut -f1)
echo ""
echo "=== Package Complete ==="
echo "Package: $PACKAGE_NAME"
echo "Size: $PACKAGE_SIZE"
echo ""
echo "To transfer to another server:"
echo "  scp $PACKAGE_NAME user@server:/path/to/destination/"
echo ""
echo "On the target server:"
echo "  tar xzf $PACKAGE_NAME"
echo "  cd migration-package"
echo "  ./restore.sh"
echo ""

# Cleanup
read -p "Remove temporary migration-package directory? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    rm -rf "$BACKUP_DIR"
    echo "✓ Temporary directory removed"
fi

echo ""
echo "Done!"
