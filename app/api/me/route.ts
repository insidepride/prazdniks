import { getChatGPTUser } from "@/app/chatgpt-auth";

export async function GET() {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ signedIn: false });

  return Response.json({
    signedIn: true,
    displayName: user.displayName,
  });
}
