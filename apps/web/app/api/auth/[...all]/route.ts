import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

// The ONLY Next.js API route in this project: the Better Auth handler.
// All marketplace business APIs live in the separate Express server.
export const { GET, POST } = toNextJsHandler(auth.handler);
