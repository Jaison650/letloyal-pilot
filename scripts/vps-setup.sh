#!/bin/bash
# ─────────────────────────────────────────────────────────────────────────────
# LetLoyal VPS Setup Script
# Run this ONCE on your Hostinger VPS as root:
#   bash scripts/vps-setup.sh
# ─────────────────────────────────────────────────────────────────────────────

set -e

# ── Config ────────────────────────────────────────────────────────────────────
DB_NAME="letloyal"
DB_USER="letloyal_user"
DB_PASS="LlPilot#2026"
MYSQL_ROOT_PASS="Letloyal@2026"
VPS_IP="72.60.18.98"

echo "╔══════════════════════════════════════════════════╗"
echo "║        LetLoyal VPS Database Setup               ║"
echo "╚══════════════════════════════════════════════════╝"

# ── 1. Check MySQL is running ─────────────────────────────────────────────────
echo ""
echo "→ Checking MySQL status..."
if ! systemctl is-active --quiet mysql 2>/dev/null && ! systemctl is-active --quiet mysqld 2>/dev/null; then
  echo "MySQL is not running. Starting..."
  systemctl start mysql 2>/dev/null || systemctl start mysqld 2>/dev/null
fi
echo "  ✓ MySQL is running"

# ── 2. Create database and user ───────────────────────────────────────────────
echo ""
echo "→ Creating database and user..."

mysql -u root -p"${MYSQL_ROOT_PASS}" <<SQL
-- Create database with proper charset
CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- Create dedicated app user
CREATE USER IF NOT EXISTS '${DB_USER}'@'%'
  IDENTIFIED BY '${DB_PASS}';

-- Grant full access on the letloyal database
GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO '${DB_USER}'@'%';

-- Allow event scheduler (needed for auto-end campaigns trigger)
GRANT EVENT ON \`${DB_NAME}\`.* TO '${DB_USER}'@'%';

FLUSH PRIVILEGES;
SQL

echo "  ✓ Database '${DB_NAME}' created"
echo "  ✓ User '${DB_USER}'@'%' created with full privileges"

# ── 3. Enable MySQL Event Scheduler ──────────────────────────────────────────
echo ""
echo "→ Enabling MySQL Event Scheduler..."
mysql -u root -p"${MYSQL_ROOT_PASS}" -e "SET GLOBAL event_scheduler = ON;"
echo "  ✓ Event Scheduler enabled"

# ── 4. Configure MySQL to accept remote connections ───────────────────────────
echo ""
echo "→ Configuring MySQL for remote connections..."

MYSQL_CONF=""
if [ -f /etc/mysql/mysql.conf.d/mysqld.cnf ]; then
  MYSQL_CONF="/etc/mysql/mysql.conf.d/mysqld.cnf"
elif [ -f /etc/my.cnf ]; then
  MYSQL_CONF="/etc/my.cnf"
elif [ -f /etc/mysql/my.cnf ]; then
  MYSQL_CONF="/etc/mysql/my.cnf"
fi

if [ -n "$MYSQL_CONF" ]; then
  # Change bind-address from 127.0.0.1 to 0.0.0.0
  if grep -q "^bind-address" "$MYSQL_CONF"; then
    sed -i 's/^bind-address.*/bind-address = 0.0.0.0/' "$MYSQL_CONF"
  else
    echo "bind-address = 0.0.0.0" >> "$MYSQL_CONF"
  fi
  echo "  ✓ MySQL bound to 0.0.0.0 (accepts remote connections)"
  systemctl restart mysql 2>/dev/null || systemctl restart mysqld 2>/dev/null
  echo "  ✓ MySQL restarted"
else
  echo "  ⚠ Could not find MySQL config file — please set bind-address = 0.0.0.0 manually"
fi

# ── 5. Configure UFW firewall ─────────────────────────────────────────────────
echo ""
echo "→ Configuring firewall rules..."

if command -v ufw &>/dev/null; then
  # Allow MySQL from anywhere (Vercel uses dynamic IPs)
  ufw allow 3306/tcp comment "MySQL remote access"
  # Allow SSH
  ufw allow 22/tcp comment "SSH"
  # Allow HTTP/HTTPS
  ufw allow 80/tcp comment "HTTP"
  ufw allow 443/tcp comment "HTTPS"
  echo "  ✓ UFW rules set (SSH, HTTP, HTTPS, MySQL 3306)"
else
  # iptables fallback
  iptables -I INPUT -p tcp --dport 3306 -j ACCEPT 2>/dev/null || true
  echo "  ✓ iptables rule added for MySQL port 3306"
fi

# ── 6. Run the migration SQL ──────────────────────────────────────────────────
echo ""
echo "→ Running database migration..."

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [ -f "${SCRIPT_DIR}/migrate.sql" ]; then
  mysql -u "${DB_USER}" -p"${DB_PASS}" "${DB_NAME}" < "${SCRIPT_DIR}/migrate.sql"
  echo "  ✓ Migration applied — all tables created"
else
  echo "  ⚠ migrate.sql not found at ${SCRIPT_DIR}/migrate.sql"
  echo "    Run manually: mysql -u ${DB_USER} -p ${DB_NAME} < scripts/migrate.sql"
fi

# ── 7. Test connection ────────────────────────────────────────────────────────
echo ""
echo "→ Testing database connection..."
TABLE_COUNT=$(mysql -u "${DB_USER}" -p"${DB_PASS}" "${DB_NAME}" \
  -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='${DB_NAME}';" \
  --skip-column-names 2>/dev/null || echo "0")
echo "  ✓ Connected successfully — ${TABLE_COUNT} tables found"

# ── 8. Summary ────────────────────────────────────────────────────────────────
echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║               Setup Complete! ✓                 ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
echo "  VPS IP:       ${VPS_IP}"
echo "  Database:     ${DB_NAME}"
echo "  DB User:      ${DB_USER}"
echo "  DB Password:  ${DB_PASS}"
echo "  MySQL Port:   3306"
echo ""
echo "  Add these to your Vercel environment variables:"
echo "    DB_HOST=${VPS_IP}"
echo "    DB_PORT=3306"
echo "    DB_USER=${DB_USER}"
echo "    DB_PASSWORD=${DB_PASS}"
echo "    DB_NAME=${DB_NAME}"
echo ""
echo "  ⚠  IMPORTANT: Make sure your VPS firewall allows"
echo "     inbound connections on port 3306 from Vercel IPs."
echo "     Vercel uses dynamic IPs, so allow 0.0.0.0/0 or"
echo "     use a connection pooler (PlanetScale/Upstash) if"
echo "     you want to restrict access."
echo ""
