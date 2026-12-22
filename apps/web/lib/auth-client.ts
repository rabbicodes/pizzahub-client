import { createAuthClient } from "better-auth/react";
import { jwtClient } from "better-auth/client/plugins";

// Browser-side Better Auth client (Next.js app only). The JWT client plugin
// enables authClient.token() for calling the Express backend with
// `Authorization: Bearer <JWT>`; the raw session cookie is never sent there.
export const authClient = createAuthClient({
  plugins: [jwtClient()],
});

export const { signIn, signUp, signOut, useSession } = authClient;
