import { getChatGPTUser } from "@/app/chatgpt-auth";
import { getDb } from "@/db";
import { userFavorites } from "@/db/schema";
import { providers } from "@/lib/demo-data";
import { eq } from "drizzle-orm";

const knownIds = new Set(providers.map((provider) => provider.id));

export async function GET() {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Нужен вход." }, { status: 401 });

  const rows = await getDb()
    .select({ providerId: userFavorites.providerId })
    .from(userFavorites)
    .where(eq(userFavorites.userId, user.userId));

  return Response.json({ ids: rows.map((row) => row.providerId) });
}

export async function PUT(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Нужен вход." }, { status: 401 });

  const body = await request.json() as { ids?: unknown };
  const ids = Array.isArray(body.ids)
    ? [...new Set(body.ids.filter((id): id is string => typeof id === "string" && knownIds.has(id)))].slice(0, 200)
    : [];

  const db = getDb();
  await db.delete(userFavorites).where(eq(userFavorites.userId, user.userId));
  if (ids.length) {
    await db.insert(userFavorites).values(ids.map((providerId) => ({
      userId: user.userId,
      providerId,
    })));
  }

  return Response.json({ ok: true, ids });
}
