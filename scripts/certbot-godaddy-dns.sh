#!/bin/bash
# Automated certbot DNS challenge with GoDaddy API
# Usage: sudo ./scripts/certbot-godaddy-dns.sh [domain]

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

DOMAIN="${1:-dev.groovygallerydesigns.com}"
EMAIL="admin@groovygallerydesigns.com"

# GoDaddy API credentials
export GODADDY_API_KEY="A4hHJuWsmfE_LM4CbH3cSo1rh5vKSdfnga"
export GODADDY_API_SECRET="68BNyJnk5ZADWzHM9cXymz"

echo -e "${GREEN}=== Automated Certbot DNS Challenge with GoDaddy ===${NC}"
echo "Domain: $DOMAIN"
echo ""

# Extract base domain
if [[ $DOMAIN =~ ^([a-zA-Z0-9-]+)\.([a-zA-Z0-9-]+\.[a-zA-Z]+)$ ]]; then
    SUBDOMAIN="${BASH_REMATCH[1]}"
    BASE_DOMAIN="${BASH_REMATCH[2]}"
    ACME_NAME="_acme-challenge.${SUBDOMAIN}"
else
    BASE_DOMAIN="$DOMAIN"
    ACME_NAME="_acme-challenge"
fi

export BASE_DOMAIN
export ACME_NAME

echo -e "${BLUE}Base domain: ${BASE_DOMAIN}${NC}"
echo -e "${BLUE}ACME record: ${ACME_NAME}${NC}"
echo ""

# Create auth hook script (use /var/tmp since /tmp has noexec)
HOOK_DIR="/srv/prod/gg-woo-next/scripts/.certbot-hooks"
mkdir -p "$HOOK_DIR"
AUTH_HOOK="${HOOK_DIR}/godaddy-auth-hook.sh"
cat > "$AUTH_HOOK" <<'EOFAUTH'
#!/bin/bash
# Certbot auth hook - adds DNS TXT record to GoDaddy

API_URL="https://api.godaddy.com/v1/domains/${BASE_DOMAIN}/records/TXT/${ACME_NAME}"

echo "Adding TXT record: ${ACME_NAME}.${BASE_DOMAIN} = ${CERTBOT_VALIDATION}"

# Add TXT record
curl -s -X PUT \
    -H "Authorization: sso-key ${GODADDY_API_KEY}:${GODADDY_API_SECRET}" \
    -H "Content-Type: application/json" \
    -d "[{\"data\": \"${CERTBOT_VALIDATION}\", \"ttl\": 600}]" \
    "$API_URL"

echo ""
echo "TXT record added. Waiting for DNS propagation..."

# Wait for DNS propagation
max_attempts=60
attempt=0

while [ $attempt -lt $max_attempts ]; do
    ((attempt++))

    # Check DNS propagation on multiple servers
    success=0
    for dns in 8.8.8.8 1.1.1.1 8.8.4.4; do
        result=$(dig +short @${dns} TXT "${ACME_NAME}.${BASE_DOMAIN}" 2>/dev/null | tr -d '"' | head -n1)
        if [ "$result" = "${CERTBOT_VALIDATION}" ]; then
            ((success++))
        fi
    done

    # Need at least 2/3 DNS servers to confirm
    if [ $success -ge 2 ]; then
        echo "✅ DNS propagated successfully! (attempt $attempt)"
        # Extra wait for safety
        sleep 10
        exit 0
    fi

    echo -ne "⏳ Attempt $attempt/$max_attempts - Checking propagation...\r"
    sleep 5
done

echo ""
echo "❌ DNS propagation timeout - but continuing anyway..."
exit 0
EOFAUTH

# Create cleanup hook script
CLEANUP_HOOK="${HOOK_DIR}/godaddy-cleanup-hook.sh"
cat > "$CLEANUP_HOOK" <<'EOFCLEANUP'
#!/bin/bash
# Certbot cleanup hook - removes DNS TXT record from GoDaddy

API_URL="https://api.godaddy.com/v1/domains/${BASE_DOMAIN}/records/TXT/${ACME_NAME}"

echo "Cleaning up TXT record: ${ACME_NAME}.${BASE_DOMAIN}"

curl -s -X DELETE \
    -H "Authorization: sso-key ${GODADDY_API_KEY}:${GODADDY_API_SECRET}" \
    "$API_URL"

echo ""
echo "✅ TXT record cleaned up"
EOFCLEANUP

chmod +x "$AUTH_HOOK" "$CLEANUP_HOOK"

# Verify hooks are executable
if [ ! -x "$AUTH_HOOK" ]; then
    echo -e "${RED}❌ Auth hook not executable${NC}"
    exit 1
fi

if [ ! -x "$CLEANUP_HOOK" ]; then
    echo -e "${RED}❌ Cleanup hook not executable${NC}"
    exit 1
fi

echo -e "${YELLOW}Starting certbot with DNS challenge...${NC}"
echo ""

# Run certbot with manual DNS challenge and hooks
certbot certonly \
    --manual \
    --preferred-challenges dns \
    --manual-auth-hook "$AUTH_HOOK" \
    --manual-cleanup-hook "$CLEANUP_HOOK" \
    --agree-tos \
    --email "$EMAIL" \
    --no-eff-email \
    --non-interactive \
    -d "$DOMAIN"

CERTBOT_EXIT=$?

# Cleanup hook scripts and directory
rm -rf "$HOOK_DIR"

echo ""
if [ $CERTBOT_EXIT -eq 0 ]; then
    echo -e "${GREEN}🎉 Certificate obtained successfully!${NC}"
    echo ""
    echo -e "${BLUE}Certificate files:${NC}"
    echo "  Cert: /etc/letsencrypt/live/${DOMAIN}/fullchain.pem"
    echo "  Key:  /etc/letsencrypt/live/${DOMAIN}/privkey.pem"
    echo ""

    # Install certificate in nginx
    echo -e "${YELLOW}Installing certificate in nginx...${NC}"
    certbot install --nginx --cert-name "$DOMAIN" --non-interactive

    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Certificate installed in nginx!${NC}"
        echo ""
        echo -e "${GREEN}Your site is now available at:${NC}"
        echo -e "${BLUE}https://${DOMAIN}${NC}"
    else
        echo -e "${YELLOW}⚠️  Certificate obtained but nginx install failed${NC}"
        echo "Manually update nginx config or run:"
        echo "  sudo certbot install --nginx --cert-name ${DOMAIN}"
    fi
else
    echo -e "${RED}❌ Certificate request failed (exit code: $CERTBOT_EXIT)${NC}"
    exit $CERTBOT_EXIT
fi
