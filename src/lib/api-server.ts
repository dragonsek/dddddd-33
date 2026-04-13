import "server-only";
import { auth, syncUserWithDb } from "@/lib/auth";
import { api, ApiResponse, Subscription, request } from "./api";

/**
 * Server-only API client that uses NextAuth's auth() and direct DB sync.
 * This should NEVER be imported in "use client" components.
 */
export const clientApi = {
  profile: {
    get: async () => {
      const session = await auth();
      if (!session?.user?.discordId) throw new Error("Unauthorized");
      
      try {
        // Attempt to fetch profile from backend
        return await api.users.info(session.user.discordId as any);
      } catch (err: any) {
        // If user is not found in DB (404), trigger a silent sync and retry once
        if (err.status === 404) {
          console.log(`[API-Server] User ${session.user.discordId} not found in DB. Triggering silent sync...`);
          await syncUserWithDb(
            session.user.discordId,
            session.user.name,
            session.user.image
          );
          // Retry the fetch
          return await api.users.info(session.user.discordId as any);
        }
        throw err;
      }
    }
  },
  subscriptions: {
    list: async () => {
      const session = await auth();
      if (!session?.user?.discordId) throw new Error("Unauthorized");
      
      // First get the user to get their numeric DB ID
      const { data: user } = await clientApi.profile.get();
      return request<ApiResponse<Subscription[]>>("GET", `/subscriptions?user_id=${user.id}`);
    }
  }
};
