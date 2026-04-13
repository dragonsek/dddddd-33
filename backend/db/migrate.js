require('dotenv').config();
const pool = require('./pool');

const schema = `
-- =============================================
--  Terminated.lol — PostgreSQL Schema
-- =============================================

-- Brands (multi-brand / white-label support)
CREATE TABLE IF NOT EXISTS brands (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(64) NOT NULL UNIQUE,
    slug        VARCHAR(32) NOT NULL UNIQUE,
    logo_url    TEXT,
    discord_guild_id VARCHAR(32),
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Subscription Types (1d, 7d, 30d, lifetime)
CREATE TABLE IF NOT EXISTS subscription_types (
    id          SERIAL PRIMARY KEY,
    product_id  INTEGER REFERENCES products(id) ON DELETE CASCADE,
    name        VARCHAR(64) NOT NULL,
    duration_days INTEGER,           -- NULL = lifetime
    price       NUMERIC(10,2) DEFAULT 0,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Files (encrypted payloads stored on disk / S3)
CREATE TABLE IF NOT EXISTS files (
    id              SERIAL PRIMARY KEY,
    brand_id        INTEGER REFERENCES brands(id) ON DELETE SET NULL,
    name            VARCHAR(128) NOT NULL,
    original_name   VARCHAR(256),
    path            TEXT NOT NULL,
    sha256          CHAR(64),
    encryption_key  CHAR(64),       -- hex AES-256 key
    size_bytes      BIGINT DEFAULT 0,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Products (cheats, tools, services)
CREATE TABLE IF NOT EXISTS products (
    id              SERIAL PRIMARY KEY,
    brand_id        INTEGER REFERENCES brands(id) ON DELETE SET NULL,
    name            VARCHAR(128) NOT NULL,
    slug            VARCHAR(64) NOT NULL UNIQUE,
    description     TEXT,
    type            VARCHAR(16) DEFAULT 'dll' CHECK (type IN ('exe','dll','other')),
    file_id         INTEGER REFERENCES files(id) ON DELETE SET NULL,
    version         VARCHAR(32) DEFAULT '1.0.0',
    changelog       TEXT,
    is_active       BOOLEAN DEFAULT TRUE,
    detection_status VARCHAR(16) DEFAULT 'undetected'
                        CHECK (detection_status IN ('undetected','detected','updating','unknown')),
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Fix FK order: subscription_types has FK to products,
-- but products is created after — re-add after both exist.
ALTER TABLE subscription_types
    ADD CONSTRAINT fk_sub_types_product
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;

-- Users (Discord OAuth / loader login)
CREATE TABLE IF NOT EXISTS users (
    id              SERIAL PRIMARY KEY,
    discord_id      VARCHAR(32) UNIQUE,
    discord_username VARCHAR(64),
    discord_avatar  VARCHAR(256),
    email           VARCHAR(256),
    username        VARCHAR(32) UNIQUE,
    password_hash   TEXT,
    hwid            VARCHAR(128),
    ip_last         VARCHAR(64),
    role            VARCHAR(20) DEFAULT 'user',
    is_banned       BOOLEAN DEFAULT FALSE,
    ban_reason      TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    last_login      TIMESTAMPTZ
);

-- License Keys
CREATE TABLE IF NOT EXISTS licenses (
    id                  SERIAL PRIMARY KEY,
    key                 VARCHAR(64) NOT NULL UNIQUE,
    product_id          INTEGER REFERENCES products(id) ON DELETE SET NULL,
    subscription_type_id INTEGER REFERENCES subscription_types(id) ON DELETE SET NULL,
    owner_id            INTEGER REFERENCES users(id) ON DELETE SET NULL,
    hwid_lock           VARCHAR(128),
    note                TEXT,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    expires_at          TIMESTAMPTZ,                -- NULL = lifetime
    is_active           BOOLEAN DEFAULT TRUE,
    is_banned           BOOLEAN DEFAULT FALSE,
    ban_reason          TEXT,
    reseller_id         INTEGER REFERENCES users(id) ON DELETE SET NULL,
    uses_count          INTEGER DEFAULT 0
);

-- Subscriptions (active entitlements per user+product)
CREATE TABLE IF NOT EXISTS subscriptions (
    id                  SERIAL PRIMARY KEY,
    user_id             INTEGER REFERENCES users(id) ON DELETE CASCADE,
    product_id          INTEGER REFERENCES products(id) ON DELETE CASCADE,
    license_id          INTEGER REFERENCES licenses(id) ON DELETE SET NULL,
    starts_at           TIMESTAMPTZ DEFAULT NOW(),
    expires_at          TIMESTAMPTZ,                -- NULL = lifetime
    is_active           BOOLEAN DEFAULT TRUE,
    is_frozen           BOOLEAN DEFAULT FALSE,
    frozen_at           TIMESTAMPTZ,
    frozen_balance_days NUMERIC(6,2) DEFAULT 0,
    freeze_allowed      BOOLEAN DEFAULT TRUE,       -- product toggle
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- Sessions (loader active sessions)
CREATE TABLE IF NOT EXISTS sessions (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
    license_id  INTEGER REFERENCES licenses(id) ON DELETE CASCADE,
    token_hash  VARCHAR(128) NOT NULL UNIQUE,
    hwid        VARCHAR(128),
    ip          VARCHAR(64),
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    expires_at  TIMESTAMPTZ NOT NULL,
    is_revoked  BOOLEAN DEFAULT FALSE
);

-- Resellers
CREATE TABLE IF NOT EXISTS resellers (
    id              SERIAL PRIMARY KEY,
    user_id         INTEGER REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    balance         NUMERIC(12,2) DEFAULT 0,
    commission_pct  NUMERIC(5,2) DEFAULT 10,
    discount_pct    NUMERIC(5,2) DEFAULT 0,
    parent_id       INTEGER REFERENCES resellers(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Steam Accounts (ban tracking)
CREATE TABLE IF NOT EXISTS steam_accounts (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
    steam_id    VARCHAR(32) NOT NULL UNIQUE,
    vac_bans    INTEGER DEFAULT 0,
    game_bans   INTEGER DEFAULT 0,
    last_ban_days INTEGER,
    last_check  TIMESTAMPTZ,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Invites (role-based invite codes)
CREATE TABLE IF NOT EXISTS invites (
    id                  SERIAL PRIMARY KEY,
    code                VARCHAR(32) NOT NULL UNIQUE,
    created_by          INTEGER REFERENCES users(id) ON DELETE SET NULL,
    product_id          INTEGER REFERENCES products(id) ON DELETE SET NULL,
    subscription_type_id INTEGER REFERENCES subscription_types(id) ON DELETE SET NULL,
    used_by             INTEGER REFERENCES users(id) ON DELETE SET NULL,
    used_at             TIMESTAMPTZ,
    expires_at          TIMESTAMPTZ,
    is_revoked          BOOLEAN DEFAULT FALSE,
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- Discord Guilds (managed servers)
CREATE TABLE IF NOT EXISTS guilds (
    id              SERIAL PRIMARY KEY,
    guild_id        VARCHAR(32) NOT NULL UNIQUE,
    brand_id        INTEGER REFERENCES brands(id) ON DELETE SET NULL,
    owner_discord_id VARCHAR(32),
    setup_at        TIMESTAMPTZ DEFAULT NOW(),
    config          JSONB DEFAULT '{}'
);

-- Discord Bots (white-label bots)
CREATE TABLE IF NOT EXISTS bots (
    id          SERIAL PRIMARY KEY,
    brand_id    INTEGER REFERENCES brands(id) ON DELETE CASCADE,
    client_id   VARCHAR(32),
    token_enc   TEXT,                        -- AES encrypted bot token
    guild_id    VARCHAR(32),
    status      VARCHAR(16) DEFAULT 'offline'
                    CHECK (status IN ('online','offline','error')),
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Product Access (manual grants outside subscriptions)
CREATE TABLE IF NOT EXISTS access_grants (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
    product_id  INTEGER REFERENCES products(id) ON DELETE CASCADE,
    granted_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
    granted_at  TIMESTAMPTZ DEFAULT NOW(),
    expires_at  TIMESTAMPTZ,
    UNIQUE(user_id, product_id)
);

-- Audit Log
CREATE TABLE IF NOT EXISTS audit_log (
    id          BIGSERIAL PRIMARY KEY,
    action      VARCHAR(64) NOT NULL,
    performed_by VARCHAR(64),              -- discord ID or "system" or "api"
    target_type VARCHAR(32),
    target_id   VARCHAR(64),
    detail      JSONB DEFAULT '{}',
    ip          VARCHAR(64),
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Global Settings
CREATE TABLE IF NOT EXISTS settings (
    key         VARCHAR(64) PRIMARY KEY,
    value       TEXT,
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Add archived_at to products and licenses
ALTER TABLE products ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;
ALTER TABLE licenses ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

-- Indices
CREATE INDEX IF NOT EXISTS idx_licenses_key       ON licenses(key);
CREATE INDEX IF NOT EXISTS idx_licenses_owner     ON licenses(owner_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token     ON sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_sessions_user      ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_created      ON audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_steam_user         ON steam_accounts(user_id);
`;

async function migrate() {
    const client = await pool.connect();
    try {
        console.log('⏳ Running migrations...');

        // We need to create tables in dependency order
        // brands → files → products → subscription_types (with FK fix) → users → licenses → subscriptions → sessions → ...
        // The FK fix above (re-adding FK after both tables exist) requires a workaround.
        // We'll split into ordered statements.

        await client.query('BEGIN');

        await client.query(`
            CREATE TABLE IF NOT EXISTS brands (
                id SERIAL PRIMARY KEY,
                name VARCHAR(64) NOT NULL UNIQUE,
                slug VARCHAR(32) NOT NULL UNIQUE,
                logo_url TEXT,
                discord_guild_id VARCHAR(32),
                created_at TIMESTAMPTZ DEFAULT NOW()
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS files (
                id SERIAL PRIMARY KEY,
                brand_id INTEGER REFERENCES brands(id) ON DELETE SET NULL,
                name VARCHAR(128) NOT NULL,
                original_name VARCHAR(256),
                path TEXT NOT NULL,
                sha256 CHAR(64),
                encryption_key CHAR(64),
                size_bytes BIGINT DEFAULT 0,
                created_at TIMESTAMPTZ DEFAULT NOW(),
                updated_at TIMESTAMPTZ DEFAULT NOW()
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS products (
                id SERIAL PRIMARY KEY,
                brand_id INTEGER REFERENCES brands(id) ON DELETE SET NULL,
                name VARCHAR(128) NOT NULL,
                slug VARCHAR(64) NOT NULL UNIQUE,
                description TEXT,
                type VARCHAR(16) DEFAULT 'dll' CHECK (type IN ('exe','dll','other')),
                file_id INTEGER REFERENCES files(id) ON DELETE SET NULL,
                version VARCHAR(32) DEFAULT '1.0.0',
                changelog TEXT,
                is_active BOOLEAN DEFAULT TRUE,
                detection_status VARCHAR(16) DEFAULT 'undetected'
                    CHECK (detection_status IN ('undetected','detected','updating','unknown')),
                created_at TIMESTAMPTZ DEFAULT NOW()
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS subscription_types (
                id SERIAL PRIMARY KEY,
                product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
                name VARCHAR(64) NOT NULL,
                duration_days INTEGER,
                price NUMERIC(10,2) DEFAULT 0,
                created_at TIMESTAMPTZ DEFAULT NOW()
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                discord_id VARCHAR(32) UNIQUE,
                discord_username VARCHAR(64),
                discord_avatar VARCHAR(256),
                email VARCHAR(256),
                hwid VARCHAR(128),
                ip_last VARCHAR(64),
                role VARCHAR(20) DEFAULT 'user',
                is_banned BOOLEAN DEFAULT FALSE,
                ban_reason TEXT,
                created_at TIMESTAMPTZ DEFAULT NOW(),
                last_login TIMESTAMPTZ
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS licenses (
                id SERIAL PRIMARY KEY,
                key VARCHAR(64) NOT NULL UNIQUE,
                product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
                subscription_type_id INTEGER REFERENCES subscription_types(id) ON DELETE SET NULL,
                owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
                hwid_lock VARCHAR(128),
                note TEXT,
                created_at TIMESTAMPTZ DEFAULT NOW(),
                expires_at TIMESTAMPTZ,
                is_active BOOLEAN DEFAULT TRUE,
                is_banned BOOLEAN DEFAULT FALSE,
                ban_reason TEXT,
                reseller_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
                uses_count INTEGER DEFAULT 0
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS subscriptions (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
                license_id INTEGER REFERENCES licenses(id) ON DELETE SET NULL,
                starts_at TIMESTAMPTZ DEFAULT NOW(),
                expires_at TIMESTAMPTZ,
                is_active BOOLEAN DEFAULT TRUE,
                is_frozen BOOLEAN DEFAULT FALSE,
                frozen_at TIMESTAMPTZ,
                frozen_balance_days NUMERIC(6,2) DEFAULT 0,
                freeze_allowed BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMPTZ DEFAULT NOW()
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS sessions (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                license_id INTEGER REFERENCES licenses(id) ON DELETE CASCADE,
                token_hash VARCHAR(128) NOT NULL UNIQUE,
                hwid VARCHAR(128),
                ip VARCHAR(64),
                created_at TIMESTAMPTZ DEFAULT NOW(),
                expires_at TIMESTAMPTZ NOT NULL,
                is_revoked BOOLEAN DEFAULT FALSE
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS resellers (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE UNIQUE,
                balance NUMERIC(12,2) DEFAULT 0,
                commission_pct NUMERIC(5,2) DEFAULT 10,
                discount_pct NUMERIC(5,2) DEFAULT 0,
                parent_id INTEGER REFERENCES resellers(id) ON DELETE SET NULL,
                created_at TIMESTAMPTZ DEFAULT NOW()
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS steam_accounts (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                steam_id VARCHAR(32) NOT NULL UNIQUE,
                vac_bans INTEGER DEFAULT 0,
                game_bans INTEGER DEFAULT 0,
                last_ban_days INTEGER,
                last_check TIMESTAMPTZ,
                created_at TIMESTAMPTZ DEFAULT NOW()
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS invites (
                id SERIAL PRIMARY KEY,
                code VARCHAR(32) NOT NULL UNIQUE,
                created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
                product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
                subscription_type_id INTEGER REFERENCES subscription_types(id) ON DELETE SET NULL,
                used_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
                used_at TIMESTAMPTZ,
                expires_at TIMESTAMPTZ,
                is_revoked BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMPTZ DEFAULT NOW()
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS guilds (
                id SERIAL PRIMARY KEY,
                guild_id VARCHAR(32) NOT NULL UNIQUE,
                brand_id INTEGER REFERENCES brands(id) ON DELETE SET NULL,
                owner_discord_id VARCHAR(32),
                setup_at TIMESTAMPTZ DEFAULT NOW(),
                config JSONB DEFAULT '{}'
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS bots (
                id SERIAL PRIMARY KEY,
                brand_id INTEGER REFERENCES brands(id) ON DELETE CASCADE,
                client_id VARCHAR(32),
                token_enc TEXT,
                guild_id VARCHAR(32),
                status VARCHAR(16) DEFAULT 'offline'
                    CHECK (status IN ('online','offline','error')),
                created_at TIMESTAMPTZ DEFAULT NOW()
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS access_grants (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
                granted_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
                granted_at TIMESTAMPTZ DEFAULT NOW(),
                expires_at TIMESTAMPTZ,
                UNIQUE(user_id, product_id)
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS audit_log (
                id BIGSERIAL PRIMARY KEY,
                action VARCHAR(64) NOT NULL,
                performed_by VARCHAR(64),
                target_type VARCHAR(32),
                target_id VARCHAR(64),
                detail JSONB DEFAULT '{}',
                ip VARCHAR(64),
                created_at TIMESTAMPTZ DEFAULT NOW()
            )
        `);

        // Global Settings
        await client.query(`
            CREATE TABLE IF NOT EXISTS settings (
                key VARCHAR(64) PRIMARY KEY,
                value TEXT,
                updated_at TIMESTAMPTZ DEFAULT NOW()
            )
        `);

        // Archive columns
        try { await client.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ`); } catch(e) {}
        try { await client.query(`ALTER TABLE licenses ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ`); } catch(e) {}

        // Indexes
        await client.query(`CREATE INDEX IF NOT EXISTS idx_licenses_key ON licenses(key)`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_licenses_owner ON licenses(owner_id)`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id)`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash)`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at DESC)`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_steam_user ON steam_accounts(user_id)`);

        // Migration: Ensure 'role' column exists for existing users
        try { await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'user'`); } catch(e) {}

        await client.query('COMMIT');
        console.log('✅ Migrations complete.');
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('❌ Migration failed:', err.message);
        process.exit(1);
    } finally {
        client.release();
    }
}

if (require.main === module) {
    require('dotenv').config();
    migrate().then(() => process.exit(0));
}

module.exports = migrate;
