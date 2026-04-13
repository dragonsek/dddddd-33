/**
 * Shared staff utilities — avoids duplicating role-check logic across commands.
 * All functions accept `db` as a parameter (the better-sqlite3 instance).
 */

/**
 * Returns true if the given member holds any configured staff role.
 */
function isStaff(member, db) {
    const ids = db.prepare("SELECT value FROM config WHERE key LIKE 'role_%'").all().map(r => r.value);
    return ids.length > 0 && member.roles.cache.some(r => ids.includes(r.id));
}

/**
 * Returns { name, id } for the first (highest-priority) staff role the member holds,
 * or null if they have none.
 */
function getHighestStaffRole(member, db) {
    const roles = db.prepare("SELECT * FROM config WHERE key LIKE 'role_%'").all();
    for (const r of roles) {
        if (member.roles.cache.has(r.value)) {
            return { name: r.key.replace('role_', ''), id: r.value };
        }
    }
    return null;
}

module.exports = { isStaff, getHighestStaffRole };
