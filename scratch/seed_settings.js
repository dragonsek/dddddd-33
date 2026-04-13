require('dotenv').config();
const pool = require('../backend/db/pool');

async function seedSettings() {
    const settings = {
        'site_name': 'Terminated.lol',
        'site_description': 'The definitive cheating ecosystem.',
        'discord_invite': 'https://discord.gg/terminated',
        'maintenance_mode': 'false',
        'allow_new_registrations': 'true',
        'contact_email': 'support@terminated.lol'
    };

    console.log('🌱 Seeding settings...');
    for (const [key, value] of Object.entries(settings)) {
        await pool.query(
            'INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING',
            [key, value]
        );
    }
    console.log('✅ Settings seeded.');
    process.exit(0);
}

seedSettings();
