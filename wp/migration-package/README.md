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
