import { getDb } from "@/db";
import { companyApplications } from "@/db/schema";

const clean = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const name = clean(body.name, 120);
    const profileType = clean(body.profileType, 40) || "company";
    const category = clean(body.primaryCategory ?? body.category, 120);
    const specialties = clean(body.specialties, 800);
    const city = clean(body.city, 120);
    const coverage = clean(body.coverage, 400);
    const eventTypes = clean(body.eventTypes, 800);
    const description = clean(body.description, 1200);
    const services = clean(body.services, 1600);
    const priceLabel = clean(body.priceLabel, 300);
    const vkUrl = clean(body.vkUrl, 300);
    const phone = clean(body.phone, 100);
    const websiteUrl = clean(body.websiteUrl, 300);
    const telegramUrl = clean(body.telegramUrl, 300);
    const portfolioUrl = clean(body.portfolioUrl, 500);
    const contact = phone || vkUrl || telegramUrl || websiteUrl || portfolioUrl || clean(body.contact, 300);
    const consent = body.consent === true;
    const website = clean(body.website, 200);

    if (website) return Response.json({ ok: true }, { status: 201 });
    if (!name || !category || !city || !contact) {
      return Response.json({ error: "Заполните обязательные поля." }, { status: 400 });
    }
    if (!consent) {
      return Response.json({ error: "Нужно согласие на обработку данных." }, { status: 400 });
    }

    const db = getDb();
    const [application] = await db.insert(companyApplications).values({
      name,
      profileType,
      category,
      specialties,
      city,
      coverage,
      eventTypes,
      contact,
      description,
      services,
      priceLabel,
      vkUrl,
      phone,
      websiteUrl,
      telegramUrl,
      portfolioUrl,
      consentAt: new Date().toISOString(),
    }).returning({ id: companyApplications.id });

    return Response.json({ ok: true, id: application.id }, { status: 201 });
  } catch (error) {
    console.error("company application failed", error);
    return Response.json({ error: "Не удалось сохранить заявку. Попробуйте ещё раз." }, { status: 500 });
  }
}
