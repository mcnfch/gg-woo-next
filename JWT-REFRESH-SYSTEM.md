# JWT Token Refresh System

This system automatically manages JWT tokens for WordPress API authentication.

## How it works

1. **Automatic Refresh**: Tokens are automatically refreshed when they expire during API calls
2. **Manual Refresh**: You can manually refresh tokens via API or scripts
3. **Cron Jobs**: Set up automated refreshing every few hours
4. **Environment Update**: New tokens are automatically written to `.env.local`

## Environment Variables

Add these to your `.env.local`:
```env
WP_ADMIN_USERNAME=admin
WP_ADMIN_PASSWORD=your_wp_password
CRON_SECRET=your-secret-for-cron-endpoints
```

## API Endpoints

### Manual Refresh
```bash
POST /api/auth/refresh-jwt
```

### Cron Job Endpoint (secured)
```bash
GET /api/cron/refresh-jwt?secret=your-cron-secret
# or
GET /api/cron/refresh-jwt
# with Authorization: Bearer your-cron-secret
```

## Usage Examples

### 1. Manual Refresh via NPM Scripts
```bash
# Local development only
npm run jwt:refresh

# For any environment, call the API directly
curl -X POST https://your-current-domain.com/api/auth/refresh-jwt
```

### 2. Using the API Client (Recommended)
```typescript
import { wpClient } from '@/lib/wp-api-client';

// Automatically handles token refresh on auth failures
const response = await wpClient.get('/wp-json/wc/v3/products');
```

### 3. Direct Token Management
```typescript
import { jwtManager } from '@/lib/jwt-refresh';

// Check if token is valid
const isValid = await jwtManager.isTokenValid();

// Force refresh
const result = await jwtManager.refreshToken(true);

// Ensure valid token (checks + refreshes if needed)
await jwtManager.ensureValidToken();
```

## Setting up Cron Jobs

### Option 1: Vercel Cron (Recommended for Vercel deployments)
Create `vercel.json`:
```json
{
  "crons": [
    {
      "path": "/api/cron/refresh-jwt?secret=your-cron-secret",
      "schedule": "0 */6 * * *"
    }
  ]
}
```

### Option 2: External Cron Service (cron-job.org, etc.)
Set up a cron job to call:
```
https://your-current-domain.com/api/cron/refresh-jwt?secret=your-cron-secret
```

Schedule: Every 6 hours (`0 */6 * * *`)

### Option 3: Server Cron (if self-hosting)
```bash
# Edit crontab
crontab -e

# Add this line (refresh every 6 hours) - replace with your actual domain
0 */6 * * * curl -X GET "https://your-current-domain.com/api/cron/refresh-jwt?secret=your-cron-secret"
```

## Troubleshooting

### 405 Method Not Allowed
- Check if JWT Auth plugin is installed and activated in WordPress
- Verify the endpoint URL: `/wp-json/jwt-auth/v1/token`
- Ensure WordPress permalinks are working

### Token Still Invalid After Refresh
- Check WordPress user credentials in `.env.local`
- Verify JWT Auth plugin configuration in WordPress
- Check WordPress error logs

### .env.local Not Updating
- Ensure the application has write permissions to the file
- Check file system permissions
- Restart the application after manual token refresh

## Security Notes

- Keep `CRON_SECRET` secure and unique
- WordPress admin credentials should be for a dedicated API user
- Regularly rotate the `CRON_SECRET`
- Monitor failed refresh attempts in logs