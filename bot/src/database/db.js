const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dataFolder = path.join(__dirname, '../../data');
if (!fs.existsSync(dataFolder)) fs.mkdirSync(dataFolder, { recursive: true });

const db = new Database(path.join(dataFolder, 'bot.sqlite'));
db.pragma('journal_mode = WAL');

db.exec(`
    CREATE TABLE IF NOT EXISTS staff_points (
        userId TEXT PRIMARY KEY, daily REAL DEFAULT 0,
        weekly REAL DEFAULT 0, lifetime REAL DEFAULT 0, lastActive TEXT
    );
    CREATE TABLE IF NOT EXISTS config (key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE IF NOT EXISTS warns (
        id INTEGER PRIMARY KEY AUTOINCREMENT, userId TEXT, reason TEXT, date TEXT
    );
    CREATE TABLE IF NOT EXISTS promo_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT, userId TEXT,
        action TEXT, role TEXT, reason TEXT, date TEXT
    );
    CREATE TABLE IF NOT EXISTS loa (
        userId TEXT PRIMARY KEY, startDate TEXT, endDate TEXT, reason TEXT
    );
    CREATE TABLE IF NOT EXISTS tags (name TEXT PRIMARY KEY, content TEXT);
    CREATE TABLE IF NOT EXISTS last_seen (
        userId TEXT PRIMARY KEY, lastSeen TEXT, staffRole TEXT, snapshot TEXT
    );
    CREATE TABLE IF NOT EXISTS bonus_categories (
        categoryId TEXT PRIMARY KEY, multiplier REAL DEFAULT 1.0
    );
    CREATE TABLE IF NOT EXISTS product_status (
        product TEXT PRIMARY KEY, status TEXT DEFAULT 'online', note TEXT DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS channel_backups (
        id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT, date TEXT
    );
    CREATE TABLE IF NOT EXISTS tickets (
        channelId TEXT PRIMARY KEY, openerId TEXT, claimedBy TEXT, date TEXT
    );
    CREATE TABLE IF NOT EXISTS ticket_ratings (
        id INTEGER PRIMARY KEY AUTOINCREMENT, staffId TEXT, rating INTEGER, date TEXT
    );
    CREATE TABLE IF NOT EXISTS products_catalog (
        name TEXT PRIMARY KEY,
        emoji TEXT DEFAULT '📦',
        description TEXT DEFAULT '',
        url TEXT DEFAULT '',
        active INTEGER DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS plusrep_cooldowns (
        giverId  TEXT,
        targetId TEXT,
        lastGiven TEXT,
        PRIMARY KEY (giverId, targetId)
    );
`);

// Safe migrations
try { db.exec("ALTER TABLE promo_history ADD COLUMN role TEXT DEFAULT ''"); } catch (_) {}
try { db.exec("CREATE TABLE IF NOT EXISTS plusrep_cooldowns (giverId TEXT, targetId TEXT, lastGiven TEXT, PRIMARY KEY (giverId, targetId))"); } catch (_) {}

// Pre-populate default products on first run (INSERT OR IGNORE = safe to run every time)
const seedProducts = db.prepare("INSERT OR IGNORE INTO products_catalog (name, emoji, description, url) VALUES (?, ?, ?, ?)");
const defaults = [
    ['fortnite',  '🎮', 'Undetected Fortnite cheat — aimbot, ESP, misc.',              'https://terminated.lol/products/fortnite'  ],
    ['rust',      '🔧', 'External Rust ESP — players, resources, stashes.',              'https://terminated.lol/products/rust'      ],
    ['cs2',       '🔫', 'CS2 external — aimbot, triggerbot, wallhack.',                 'https://terminated.lol/products/cs2'       ],
    ['eft',       '🎯', 'EFT radar + ESP solution.',                                    'https://terminated.lol/products/eft'       ],
    ['r6',        '🛡️', 'R6 external ESP and aimbot.',                                  'https://terminated.lol/products/r6'        ],
    ['apex',      '🏹', 'Apex external aimbot and wallhack.',                           'https://terminated.lol/products/apex'      ],
    ['monoauth',  '🔐', 'Authentication middleware and licensing solution.',             'https://terminated.lol/products/monoauth'  ],
    ['melonapi',  '🍈', 'Melon Loader injection & API wrapper.',                        'https://terminated.lol/products/melonapi'  ],
    ['reseller',  '💼', 'Become a reseller and earn commission on every sale.',         'https://terminated.lol/reseller'           ],
    ['loader',    '📦', 'White-label loader ready for your own branding.',              'https://terminated.lol/products/loader'    ],
    ['unbranded', '🏷️', 'Generic unbranded cheat for private/reseller use.',           'https://terminated.lol/products/unbranded' ],
];
defaults.forEach(d => seedProducts.run(...d));

module.exports = db;