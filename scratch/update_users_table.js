require('dotenv').config();
const pool = require('../backend/db/pool');

async function migrate() {
    const client = await pool.connect();
    try {
        console.log('⏳ Updating users table schema...');
        await client.query('BEGIN');
        
        // Add columns if they don't exist
        await client.query(`
            ALTER TABLE users 
            ADD COLUMN IF NOT EXISTS username VARCHAR(32) UNIQUE,
            ADD COLUMN IF NOT EXISTS password_hash TEXT
        `);
        
        await client.query('COMMIT');
        console.log('✅ Users table updated.');
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('❌ Update failed:', err.message);
    } finally {
        client.release();
        process.exit();
    }
}

migrate();
