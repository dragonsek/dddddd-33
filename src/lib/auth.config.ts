import Discord from "next-auth/providers/discord";
import type { NextAuthConfig } from "next-auth";

/**
 * Edge-compatible configuration for NextAuth.
 * This file is imported by middleware.ts.
 */
export default {
  providers: [
    Discord({
      clientId: process.env.DISCORD_CLIENT_ID!,
      clientSecret: process.env.DISCORD_CLIENT_SECRET!,
      authorization: { params: { scope: "identify guilds.members.read" } },
    }),
  ],

  callbacks: {
    async jwt({ token, account, profile }) {
      if (account) {
        token.accessToken = account.access_token;
        token.discordId = (profile as any)?.id ?? "";
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        (session.user as any).discordId = token.discordId as string;
        (session.user as any).id = token.sub ?? "";
        (session.user as any).role = (token as any).role || 'user';
      }
      session.accessToken = token.accessToken as string | undefined;

      // 1. If we have a persistent DB role, it can override Discord status
      const userRole = (token as any).role || 'user';
      (session.user as any).role = userRole;
      
      if (userRole === 'admin') {
        session.isAdmin = true;
        return session;
      }

      // 2. If we already cached the Discord isAdmin check in this token, use it
      if ((token as any).isAdmin !== undefined) {
        session.isAdmin = (token as any).isAdmin;
        return session;
      }

      // 2. Check if user has the admin role via Discord API
      // We only do this if it's not already cached in the JWT token
      let isAdmin = false;
      const guildId = process.env.DISCORD_GUILD_ID;
      const adminRoleId = process.env.ADMIN_ROLE_ID;

      if (session.accessToken && guildId && adminRoleId) {
        try {
          console.log(`[Auth] Caching Admin Status for ${session.user.discordId}...`);
          const res = await fetch(
            `https://discord.com/api/v10/users/@me/guilds/${guildId}/member`,
            { headers: { Authorization: `Bearer ${session.accessToken}` } }
          );
          
          if (res.ok) {
            const member = await res.json();
            isAdmin = (member.roles as string[]).includes(adminRoleId);
            // Cache it in the token for future requests in this session
            (token as any).isAdmin = isAdmin;
          } else if (res.status === 429) {
            console.warn(`[Auth] Discord Rate Limit hit. Admin check skipped.`);
          }
        } catch (err: any) {
          console.error(`[Auth] Admin check failed:`, err.message);
        }
      }

      session.isAdmin = isAdmin;
      return session;
    },
  },

  pages: {
    signIn: "/login",
    error: "/login",
  },
  basePath: "/api/auth",
  trustHost: true,
  debug: true,
  secret: process.env.AUTH_SECRET,
} satisfies NextAuthConfig;
