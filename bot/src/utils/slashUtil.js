/**
 * slashUtil.js — Shared helpers for slash command responses.
 */

const { EmbedBuilder } = require('discord.js');
const brand = require('./branding');

const COLORS = { success: 0x57F287, error: 0xED4245, warning: 0xFEE75C, info: 0x5865F2 };

/**
 * Wrap a slash command execute in a try/catch.
 * Replies ephemerally on error, hiding internal error messages from others.
 */
async function safe(interaction, fn) {
    try {
        await fn();
    } catch (err) {
        const status  = err.status ? `HTTP ${err.status} — ` : '';
        const msg     = `${status}${err.message || 'Unknown error'}`;
        const payload = { content: `❌ **API Error:** ${msg}`, ephemeral: true };
        if (interaction.deferred || interaction.replied) {
            await interaction.editReply(payload).catch(() => {});
        } else {
            await interaction.reply(payload).catch(() => {});
        }
    }
}

/**
 * Build a branded embed from the API client module.
 */
function embed() {
    return brand.createEmbed();
}

/**
 * Format a date string to Discord timestamp or 'Never'.
 */
function ts(dateStr, style = 'R') {
    if (!dateStr) return '`Never`';
    const epoch = Math.floor(new Date(dateStr).getTime() / 1000);
    return `<t:${epoch}:${style}>`;
}

/**
 * Truncate a string to max length with ellipsis.
 */
function trunc(str, max = 1024) {
    if (!str) return '—';
    return str.length > max ? str.slice(0, max - 3) + '...' : str;
}

/**
 * Format a list of rows into a code block table.
 * rows: array of objects, cols: array of { key, label, width?}
 */
function table(rows, cols, maxRows = 20) {
    if (!rows.length) return '`No results.`';
    const header = cols.map(c => (c.label || c.key).padEnd(c.width || 18)).join(' ');
    const sep    = cols.map(c => '─'.repeat(c.width || 18)).join('─');
    const body   = rows.slice(0, maxRows).map(r =>
        cols.map(c => String(r[c.key] ?? '—').slice(0, c.width || 18).padEnd(c.width || 18)).join(' ')
    ).join('\n');
    const extra  = rows.length > maxRows ? `\n… and ${rows.length - maxRows} more` : '';
    return `\`\`\`\n${header}\n${sep}\n${body}${extra}\n\`\`\``;
}

/**
 * Status badge for license/subscription.
 */
function statusBadge(row) {
    if (row?.is_banned)  return '🔴 Banned';
    if (!row?.is_active) return '⚫ Inactive';
    if (row?.is_frozen)  return '🔵 Frozen';
    const exp = row?.expires_at ? new Date(row.expires_at) : null;
    if (exp && exp < new Date()) return '🟡 Expired';
    return '🟢 Active';
}

module.exports = { safe, embed, ts, trunc, table, statusBadge };
