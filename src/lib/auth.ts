import NextAuth from "next-auth";
import authConfig from "./auth.config";
import { pool } from "@/lib/db";

/**
 * Shared logic to synchronize a Discord user to our PostgreSQL database.
 * Uses an UPSERT (Insert or Update) based on the discord_id.
 */
export async function syncUserWithDb(discordId: string, username?: string | null, avatar?: string | null) {
  try {
    const res = await pool.query(
      `INSERT INTO users (discord_id, discord_username, discord_avatar, last_login)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (discord_id) DO UPDATE SET
         discord_username = EXCLUDED.discord_username,
         discord_avatar = EXCLUDED.discord_avatar,
         last_login = NOW()
       RETURNING role`,
      [discordId, username || "Unknown", avatar || null]
    );
    return { success: true, role: res.rows[0]?.role || 'user' };
  } catch (err) {
    console.error("❌ Failed to sync user to DB:", err);
    return { success: false, error: err, role: 'user' };
  }
}

/**
 * Main NextAuth handlers. 
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account, profile }) {
      if (account?.provider === "discord" && profile?.id) {
        // Use the shared sync logic during initial sign-in
        const { role } = await syncUserWithDb(
          profile.id as string, 
          (profile as any).username || user.name, 
          (profile as any).image_url || user.image
        );
        // Attach the DB role to the user object so the JWT callback can persist it
        (user as any).role = role;
      }
      return true;
    },

    async jwt({ token, user, account, profile, trigger }) {
      // Import the base JWT logic from config
      if (authConfig.callbacks?.jwt) {
        token = await authConfig.callbacks.jwt({ token, user, account, profile, trigger }) as any;
      }
      
      // If we just signed in and have a role from the DB, persist it
      if (user && (user as any).role) {
        token.role = (user as any).role;
      }
      
      return token;
    },

    async session({ session, token }) {
      // Import the base session logic from config (handles Discord role check)
      if (authConfig.callbacks?.session) {
        session = await authConfig.callbacks.session({ session, token }) as any;
      }

      // If we have a persistent DB role (admin/staff), it overrides the Discord check
      if (token.role) {
        (session.user as any).role = token.role;
        if (token.role === 'admin') {
          session.isAdmin = true;
        }
      }

      return session;
    },
  },
});
