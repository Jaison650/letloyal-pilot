-- ─────────────────────────────────────────────────────────────────────────────
-- LetLoyal Pilot — Full Database Schema
-- MySQL 8.0+ | Charset: utf8mb4 | Engine: InnoDB
-- Run: mysql -h 72.60.18.98 -u letloyal_user -p letloyal < scripts/migrate.sql
-- ─────────────────────────────────────────────────────────────────────────────

SET NAMES utf8mb4;
SET foreign_key_checks = 0;
SET time_zone = '+00:00';

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. MERCHANTS — auth credentials only
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS merchants (
  id             VARCHAR(36)                          NOT NULL PRIMARY KEY DEFAULT (UUID()),
  email          VARCHAR(255)                         NOT NULL UNIQUE,
  password_hash  VARCHAR(255)                         NOT NULL,
  status         ENUM('active','suspended','pending') NOT NULL DEFAULT 'pending',
  email_verified BOOLEAN                              NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMP                            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP                            NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_merchants_email  (email),
  INDEX idx_merchants_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. MERCHANT PROFILES — store identity, branding, location
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS merchant_profiles (
  id                    VARCHAR(36)   NOT NULL PRIMARY KEY DEFAULT (UUID()),
  merchant_id           VARCHAR(36)   NOT NULL UNIQUE,
  slug                  VARCHAR(60)   NOT NULL UNIQUE,
  business_name         VARCHAR(120),
  tagline               VARCHAR(200),
  category              VARCHAR(60),
  description           TEXT,
  -- Legal
  registration_number   VARCHAR(60),
  vat_number            VARCHAR(60),
  -- Contact
  phone_number          VARCHAR(30),
  website_url           VARCHAR(500),
  instagram_url         VARCHAR(500),
  facebook_url          VARCHAR(500),
  -- Address
  address               VARCHAR(300),
  city                  VARCHAR(100),
  country               VARCHAR(100)  NOT NULL DEFAULT 'Latvia',
  postal_code           VARCHAR(20),
  -- Location
  gmap_embed_url        TEXT,
  opening_hours         JSON,
  -- Branding (R2 URLs)
  logo_url              TEXT,
  banner_url            TEXT,
  brand_color_primary   VARCHAR(7)    NOT NULL DEFAULT '#0d9488',
  brand_color_secondary VARCHAR(7)    NOT NULL DEFAULT '#14b8a6',
  -- Onboarding & Plan
  setup_complete        BOOLEAN       NOT NULL DEFAULT FALSE,
  plan_tier             VARCHAR(20)   NOT NULL DEFAULT 'starter',
  created_at            TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (merchant_id) REFERENCES merchants(id) ON DELETE CASCADE,
  INDEX idx_profiles_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. EMAIL VERIFICATIONS — merchant email verification tokens
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS email_verifications (
  id          VARCHAR(36)  NOT NULL PRIMARY KEY DEFAULT (UUID()),
  merchant_id VARCHAR(36)  NOT NULL,
  token_hash  VARCHAR(255) NOT NULL UNIQUE,
  expires_at  TIMESTAMP    NOT NULL,
  used_at     TIMESTAMP    NULL,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (merchant_id) REFERENCES merchants(id) ON DELETE CASCADE,
  INDEX idx_ev_token (token_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. PASSWORD RESET TOKENS — for both merchants and customers
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id          VARCHAR(36)                    NOT NULL PRIMARY KEY DEFAULT (UUID()),
  entity_id   VARCHAR(36)                    NOT NULL,
  entity_type ENUM('merchant','customer')    NOT NULL,
  token_hash  VARCHAR(255)                   NOT NULL UNIQUE,
  expires_at  TIMESTAMP                      NOT NULL,
  used_at     TIMESTAMP                      NULL,
  created_at  TIMESTAMP                      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_prt_token      (token_hash),
  INDEX idx_prt_entity     (entity_id, entity_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. CAMPAIGNS — loyalty programs per merchant
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS campaigns (
  id                         VARCHAR(36)                             NOT NULL PRIMARY KEY DEFAULT (UUID()),
  merchant_id                VARCHAR(36)                             NOT NULL,
  name                       VARCHAR(120)                            NOT NULL,
  description                TEXT,
  campaign_type              ENUM('stamp','points')                  NOT NULL DEFAULT 'stamp',
  status                     ENUM('draft','active','paused','ended') NOT NULL DEFAULT 'draft',
  reward_threshold           INT                                     NOT NULL DEFAULT 10,
  reward_value               VARCHAR(300),
  -- Dates
  start_date                 DATE                                    NULL,
  end_date                   DATE                                    NULL,
  -- Rules
  daily_limit_per_customer   INT                                     NULL COMMENT 'Max stamps/points per customer per day',
  min_spend_per_transaction  DECIMAL(10,2)                           NULL COMMENT 'Spend-based: minimum spend per visit',
  points_per_euro            DECIMAL(10,2)                           NULL COMMENT 'Spend-based: points earned per EUR',
  rules                      JSON                                    NULL COMMENT 'Extended rules: bonus days, multipliers, terms',
  -- Denormalised counters
  participants_count         INT                                     NOT NULL DEFAULT 0,
  redemptions_count          INT                                     NOT NULL DEFAULT 0,
  created_at                 TIMESTAMP                               NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at                 TIMESTAMP                               NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (merchant_id) REFERENCES merchants(id) ON DELETE CASCADE,
  INDEX idx_campaigns_merchant (merchant_id),
  INDEX idx_campaigns_status   (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. CUSTOMERS — customer auth (phone and/or email)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customers (
  id                 VARCHAR(36)              NOT NULL PRIMARY KEY DEFAULT (UUID()),
  phone_number       VARCHAR(25)              NULL UNIQUE,
  email              VARCHAR(255)             NULL UNIQUE,
  first_name         VARCHAR(60)              NOT NULL DEFAULT '',
  last_name          VARCHAR(60)              NOT NULL DEFAULT '',
  password_hash      VARCHAR(255)             NOT NULL,
  status             ENUM('active','suspended') NOT NULL DEFAULT 'active',
  marketing_consent  BOOLEAN                  NOT NULL DEFAULT FALSE,
  created_at         TIMESTAMP                NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         TIMESTAMP                NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_customers_phone (phone_number),
  INDEX idx_customers_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. CUSTOMER ENROLLMENTS — customer participation in a campaign
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customer_enrollments (
  id             VARCHAR(36)                             NOT NULL PRIMARY KEY DEFAULT (UUID()),
  customer_id    VARCHAR(36)                             NOT NULL,
  campaign_id    VARCHAR(36)                             NOT NULL,
  stamp_count    INT                                     NOT NULL DEFAULT 0,
  points_balance INT                                     NOT NULL DEFAULT 0,
  cycle_number   INT                                     NOT NULL DEFAULT 1,
  status         ENUM('active','completed','cancelled')  NOT NULL DEFAULT 'active',
  enrolled_at    TIMESTAMP                               NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP                               NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_enrollment (customer_id, campaign_id),
  FOREIGN KEY (customer_id) REFERENCES customers(id)  ON DELETE CASCADE,
  FOREIGN KEY (campaign_id) REFERENCES campaigns(id)  ON DELETE CASCADE,
  INDEX idx_enrollments_customer (customer_id),
  INDEX idx_enrollments_campaign (campaign_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. VISITS — individual scan/spend records
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS visits (
  id             VARCHAR(36)            NOT NULL PRIMARY KEY DEFAULT (UUID()),
  customer_id    VARCHAR(36)            NOT NULL,
  campaign_id    VARCHAR(36)            NOT NULL,
  merchant_id    VARCHAR(36)            NOT NULL,
  enrollment_id  VARCHAR(36)            NOT NULL,
  visit_type     ENUM('scan','spend')   NOT NULL DEFAULT 'scan',
  points_earned  INT                    NOT NULL DEFAULT 1,
  amount_spent   DECIMAL(10,2)          NULL,
  created_at     TIMESTAMP              NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id)   REFERENCES customers(id)            ON DELETE CASCADE,
  FOREIGN KEY (campaign_id)   REFERENCES campaigns(id)            ON DELETE CASCADE,
  FOREIGN KEY (merchant_id)   REFERENCES merchants(id)            ON DELETE CASCADE,
  FOREIGN KEY (enrollment_id) REFERENCES customer_enrollments(id) ON DELETE CASCADE,
  INDEX idx_visits_customer  (customer_id),
  INDEX idx_visits_campaign  (campaign_id),
  INDEX idx_visits_merchant  (merchant_id),
  INDEX idx_visits_created   (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────────────────────
-- 9. REDEMPTIONS — OTP-based reward redemptions
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS redemptions (
  id             VARCHAR(36)                                      NOT NULL PRIMARY KEY DEFAULT (UUID()),
  customer_id    VARCHAR(36)                                      NOT NULL,
  campaign_id    VARCHAR(36)                                      NOT NULL,
  enrollment_id  VARCHAR(36)                                      NOT NULL,
  otp_code       VARCHAR(6)                                       NOT NULL,
  otp_expires_at TIMESTAMP                                        NOT NULL,
  status         ENUM('pending_otp','validated','expired','voided') NOT NULL DEFAULT 'pending_otp',
  attempts       INT                                              NOT NULL DEFAULT 0,
  validated_at   TIMESTAMP                                        NULL,
  created_at     TIMESTAMP                                        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id)   REFERENCES customers(id)            ON DELETE CASCADE,
  FOREIGN KEY (campaign_id)   REFERENCES campaigns(id)            ON DELETE CASCADE,
  FOREIGN KEY (enrollment_id) REFERENCES customer_enrollments(id) ON DELETE CASCADE,
  INDEX idx_redemptions_customer  (customer_id),
  INDEX idx_redemptions_campaign  (campaign_id),
  INDEX idx_redemptions_status    (status),
  INDEX idx_redemptions_otp       (otp_code, campaign_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────────────────────
-- 10. FEEDBACK — customer feedback to merchants
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS feedback (
  id           VARCHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
  customer_id  VARCHAR(36) NOT NULL,
  merchant_id  VARCHAR(36) NOT NULL,
  campaign_id  VARCHAR(36) NULL,
  rating       TINYINT     NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment      TEXT        NULL,
  created_at   TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  FOREIGN KEY (merchant_id) REFERENCES merchants(id) ON DELETE CASCADE,
  FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE SET NULL,
  INDEX idx_feedback_merchant (merchant_id),
  INDEX idx_feedback_customer (customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────────────────────
-- 11. BROADCASTS — merchant messages to customers
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS broadcasts (
  id              VARCHAR(36)  NOT NULL PRIMARY KEY DEFAULT (UUID()),
  merchant_id     VARCHAR(36)  NOT NULL,
  subject         VARCHAR(200) NOT NULL,
  message         TEXT         NOT NULL,
  recipient_count INT          NOT NULL DEFAULT 0,
  sent_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (merchant_id) REFERENCES merchants(id) ON DELETE CASCADE,
  INDEX idx_broadcasts_merchant (merchant_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────────────────────
-- 12. BROADCAST RECIPIENTS — delivery tracking per customer
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS broadcast_recipients (
  id           VARCHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
  broadcast_id VARCHAR(36) NOT NULL,
  customer_id  VARCHAR(36) NOT NULL,
  delivered_at TIMESTAMP   NULL,
  FOREIGN KEY (broadcast_id) REFERENCES broadcasts(id)  ON DELETE CASCADE,
  FOREIGN KEY (customer_id)  REFERENCES customers(id)   ON DELETE CASCADE,
  UNIQUE KEY uq_broadcast_customer (broadcast_id, customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────────────────────
-- 13. NOTIFICATIONS — in-app notifications for customers
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id          VARCHAR(36)                                  NOT NULL PRIMARY KEY DEFAULT (UUID()),
  customer_id VARCHAR(36)                                  NOT NULL,
  merchant_id VARCHAR(36)                                  NULL,
  type        ENUM('stamp','points','reward','broadcast','system') NOT NULL,
  title       VARCHAR(200)                                 NOT NULL,
  message     TEXT                                         NOT NULL,
  read_at     TIMESTAMP                                    NULL,
  created_at  TIMESTAMP                                    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id)  ON DELETE CASCADE,
  FOREIGN KEY (merchant_id) REFERENCES merchants(id)  ON DELETE SET NULL,
  INDEX idx_notifications_customer (customer_id),
  INDEX idx_notifications_read     (read_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────────────────────
-- 14. ADMIN USERS — platform administrators
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_users (
  id            VARCHAR(36)                NOT NULL PRIMARY KEY DEFAULT (UUID()),
  email         VARCHAR(255)               NOT NULL UNIQUE,
  password_hash VARCHAR(255)               NOT NULL,
  name          VARCHAR(120)               NOT NULL,
  role          ENUM('super','support')    NOT NULL DEFAULT 'support',
  status        ENUM('active','suspended') NOT NULL DEFAULT 'active',
  created_at    TIMESTAMP                  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP                  NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────────────────────
-- 15. COOKIE CONSENTS — GDPR cookie preference records
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS cookie_consents (
  id           VARCHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
  customer_id  VARCHAR(36) NULL,
  merchant_id  VARCHAR(36) NULL,
  session_id   VARCHAR(64) NULL,
  necessary    BOOLEAN     NOT NULL DEFAULT TRUE,
  functional   BOOLEAN     NOT NULL DEFAULT FALSE,
  analytics    BOOLEAN     NOT NULL DEFAULT FALSE,
  ip_address   VARCHAR(45) NULL,
  created_at   TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id)  ON DELETE SET NULL,
  FOREIGN KEY (merchant_id) REFERENCES merchants(id)  ON DELETE SET NULL,
  INDEX idx_consent_customer (customer_id),
  INDEX idx_consent_session  (session_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────────────────────
-- 16. CAMPAIGN CHANGE LOG — audit trail
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS campaign_change_log (
  id          VARCHAR(36)  NOT NULL PRIMARY KEY DEFAULT (UUID()),
  campaign_id VARCHAR(36)  NOT NULL,
  merchant_id VARCHAR(36)  NOT NULL,
  field_name  VARCHAR(60)  NOT NULL,
  old_value   TEXT         NULL,
  new_value   TEXT         NULL,
  changed_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (campaign_id) REFERENCES campaigns(id)  ON DELETE CASCADE,
  FOREIGN KEY (merchant_id) REFERENCES merchants(id)  ON DELETE CASCADE,
  INDEX idx_changelog_campaign (campaign_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────────────────────
-- TRIGGERS — auto-update denormalised counters
-- ─────────────────────────────────────────────────────────────────────────────

-- Auto-increment participants_count when a new enrollment is created
DROP TRIGGER IF EXISTS trg_enrollment_insert;
DELIMITER $$
CREATE TRIGGER trg_enrollment_insert
  AFTER INSERT ON customer_enrollments
  FOR EACH ROW
BEGIN
  UPDATE campaigns
  SET participants_count = participants_count + 1
  WHERE id = NEW.campaign_id;
END$$
DELIMITER ;

-- Auto-increment redemptions_count when an OTP is validated
DROP TRIGGER IF EXISTS trg_redemption_validated;
DELIMITER $$
CREATE TRIGGER trg_redemption_validated
  AFTER UPDATE ON redemptions
  FOR EACH ROW
BEGIN
  IF NEW.status = 'validated' AND OLD.status != 'validated' THEN
    UPDATE campaigns
    SET redemptions_count = redemptions_count + 1
    WHERE id = NEW.campaign_id;
  END IF;
END$$
DELIMITER ;

-- Auto-end campaigns that have passed their end_date
-- (Run via a scheduled MySQL event or cron job)
DROP EVENT IF EXISTS evt_auto_end_campaigns;
CREATE EVENT IF NOT EXISTS evt_auto_end_campaigns
  ON SCHEDULE EVERY 1 HOUR
  COMMENT 'Auto-end campaigns past their end date'
  DO
    UPDATE campaigns
    SET status = 'ended'
    WHERE status = 'active'
      AND end_date IS NOT NULL
      AND end_date < CURDATE();

SET foreign_key_checks = 1;

-- ─────────────────────────────────────────────────────────────────────────────
-- Done. Run scripts/vps-setup.sh first to create the DB and user.
-- ─────────────────────────────────────────────────────────────────────────────
