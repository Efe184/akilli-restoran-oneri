import { handleChatPost, handleChatStatus, sharedLimiter } from "@/lib/chat/handler";

// Anahtar yalnızca sunucuda okunur; yanıtlara ve loglara girmez.
export async function GET(): Promise<Response> {
  return handleChatStatus({ env: process.env });
}

export async function POST(request: Request): Promise<Response> {
  return handleChatPost(request, { env: process.env, limiter: sharedLimiter, now: Date.now });
}
