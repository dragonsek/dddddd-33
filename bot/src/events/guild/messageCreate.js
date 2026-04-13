const db      = require('../../database/db');
const pg      = require('../../../../backend/db/pool');
const Logger  = require('../../utils/logger');
const { isStaff, getHighestStaffRole } = require('../../utils/staffUtil');

module.exports = {
    name: 'messageCreate',
    execute(msg, client) {
        if (msg.author.bot || !msg.guild) return;

        // ── Staff activity tracking + points ──────────────────────────────────
        if (isStaff(msg.member, db)) {
            // Determine point value
            let pts = 0.2;
            const bc = db.prepare("SELECT value FROM config WHERE key='var_bonuscategory'").get();

            // Check dynamic bonus categories table first
            const dynamicBonus = db.prepare("SELECT multiplier FROM bonus_categories WHERE categoryId=?").get(msg.channel.parentId);
            if (dynamicBonus) {
                pts = dynamicBonus.multiplier;
            } else if (msg.channel.name.startsWith('ticket-')) {
                pts = 1.0;
            } else if (bc && msg.channel.parentId === bc.value) {
                pts = 1.75;
            }

            // Apply special per-message bonus if set
            const special = db.prepare("SELECT value FROM config WHERE key='var_specialbonus'").get();
            if (special) pts += parseFloat(special.value) || 0;

            db.prepare(`
                INSERT INTO staff_points (userId, daily, weekly, lifetime)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(userId) DO UPDATE
                SET daily = daily + ?, weekly = weekly + ?, lifetime = lifetime + ?
            `).run(msg.author.id, pts, pts, pts, pts, pts, pts);

            // Update last_seen
            const staffRole = getHighestStaffRole(msg.member, db);
            db.prepare(`
                INSERT INTO last_seen (userId, lastSeen, staffRole, snapshot)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(userId) DO UPDATE
                SET lastSeen = excluded.lastSeen, staffRole = excluded.staffRole
            `).run(
                msg.author.id,
                new Date().toLocaleString(),
                staffRole?.name || 'Unknown',
                staffRole?.name || 'Unknown'
            );
        }

        // ── Command routing ───────────────────────────────────────────────────
        if (!msg.content.startsWith(client.prefix)) return;
        const args    = msg.content.slice(client.prefix.length).trim().split(/ +/);
        const cmdName = args.shift().toLowerCase();
        const cmd     = client.commands.get(cmdName);
        if (!cmd) return;
        try {
            cmd.execute(msg, args, client, db, pg);
        } catch (e) {
            Logger.error('CMD', e);
        }
    }
};