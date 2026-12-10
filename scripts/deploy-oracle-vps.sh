#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Asateel ERP v2.5 — 1-Command Oracle Cloud Always Free VPS (Ubuntu ARM64/AMD64)
# Deploys: PostgreSQL 16 (RLS) + Redis 7 + MinIO S3 + NestJS API + Next.js 15 + Nginx
# ==============================================================================

echo "=== [1/6] Installing Docker & Docker Compose (if missing) ==="
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER" || true
fi

if ! docker compose version >/dev/null 2>&1; then
  sudo apt-get update -y
  sudo apt-get install -y docker-compose-plugin
fi

echo "=== [2/6] Opening HTTP (80) & HTTPS (443) in Oracle Ubuntu Firewall ==="
# Oracle Cloud Ubuntu images ship with a default iptables REJECT rule before UFW
if command -v iptables >/dev/null 2>&1; then
  sudo iptables -C INPUT -p tcp --dport 80 -j ACCEPT 2>/dev/null || sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
  sudo iptables -C INPUT -p tcp --dport 443 -j ACCEPT 2>/dev/null || sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
  if command -v netfilter-persistent >/dev/null 2>&1; then
    sudo netfilter-persistent save || true
  fi
fi

echo "=== [3/6] Detecting Public IP & Generating .env.production (if missing) ==="
PUBLIC_IP="${PUBLIC_IP:-$(curl -fsSL https://api.ipify.org || echo "127.0.0.1")}"
DOMAIN="${DOMAIN:-}"

if [ -n "$DOMAIN" ]; then
  ORIGIN_LIST="https://${DOMAIN},http://${DOMAIN},http://${PUBLIC_IP}"
  COOKIE_SECURE_VAL="true"
else
  ORIGIN_LIST="http://${PUBLIC_IP},http://localhost"
  COOKIE_SECURE_VAL="false"
fi

if [ ! -f .env.production ]; then
  PG_ADMIN_PASS="$(openssl rand -hex 20)"
  MINIO_SECRET="$(openssl rand -hex 24)"
  JWT_SEC="$(openssl rand -hex 32)"
  JWT_REF="$(openssl rand -hex 32)"

  cat > .env.production <<EOF
POSTGRES_ADMIN_PASSWORD=${PG_ADMIN_PASS}
DATABASE_URL=postgresql://asateel_app:AsateelAppRole2026!@postgres:5432/asateel_erp?schema=public
REDIS_URL=redis://redis:6379
JWT_SECRET=${JWT_SEC}
JWT_REFRESH_SECRET=${JWT_REF}
JWT_ACCESS_EXPIRES=1h
JWT_REFRESH_EXPIRES=30d
COOKIE_SECURE=${COOKIE_SECURE_VAL}
ENFORCE_PRODUCTION_SECRETS=true
REQUIRE_DRIVER_PASSWORD=false
ALLOWED_ORIGINS=${ORIGIN_LIST}
S3_ENDPOINT=http://minio:9000
S3_PUBLIC_ENDPOINT=http://minio:9000
S3_REGION=us-east-1
S3_BUCKET=asateel-private-docs
S3_ACCESS_KEY=asateel_minio_admin
S3_SECRET_KEY=${MINIO_SECRET}
S3_FORCE_PATH_STYLE=true
S3_SIGNED_URL_TTL_SECONDS=900
EOF
  chmod 600 .env.production
  echo "Created .env.production with fresh 256-bit cryptographic secrets."
else
  echo "Using existing .env.production."
fi

echo "=== [4/6] Building & Starting Containers (ARM64/AMD64 native) ==="
sudo docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build

echo "=== [5/6] Waiting for PostgreSQL & Running Prisma Migrations ==="
sleep 8
PG_ADMIN_PASS_VAL="$(grep '^POSTGRES_ADMIN_PASSWORD=' .env.production | cut -d'=' -f2-)"
sudo docker compose -f docker-compose.prod.yml --env-file .env.production exec -T \
  -e DATABASE_URL="postgresql://asateel_admin:${PG_ADMIN_PASS_VAL}@postgres:5432/asateel_erp?schema=public" \
  api npx prisma migrate deploy

# Grant app role permissions on newly migrated tables
sudo docker compose -f docker-compose.prod.yml --env-file .env.production exec -T postgres \
  psql -U asateel_admin -d asateel_erp -c "GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO asateel_app; GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO asateel_app;"

if [ "${SEED_DEMO_DATA:-true}" = "true" ]; then
  echo "=== [6/6] Seeding Initial Demo Tenant & Fleet Data ==="
  sudo docker compose -f docker-compose.prod.yml --env-file .env.production exec -T \
    -e DATABASE_URL="postgresql://asateel_admin:${PG_ADMIN_PASS_VAL}@postgres:5432/asateel_erp?schema=public" \
    api npx --yes tsx prisma/seed-test-data.ts
fi

echo ""
echo "================================================================="
echo "  Asateel ERP v2.5 is LIVE!"
echo "  URL:     http://${PUBLIC_IP}"
echo "  Health:  http://${PUBLIC_IP}/api/health"
echo "================================================================="
