import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categories, providers } from "@/lib/demo-data";

export const dynamicParams = false;

export function generateStaticParams() {
  return categories.map((category) => ({ category: category.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category: id } = await params;
  const category = categories.find((item) => item.id === id);
  if (!category) return {};
  return {
    title: `${category.title} в Архангельске — Праздникс`,
    description: `${category.description} Каталог подрядчиков Архангельска и Архангельской области с прямыми контактами.`,
    alternates: { canonical: `/catalog/${category.id}` },
  };
}

export default async function CategoryLanding({ params }: { params: Promise<{ category: string }> }) {
  const { category: id } = await params;
  const category = categories.find((item) => item.id === id);
  if (!category) notFound();
  const items = providers.filter((provider) => provider.categoryIds.includes(category.id));

  return <main className="mx-auto min-h-screen max-w-[1180px] px-5 py-10 sm:px-8 lg:px-10 lg:py-16">
    <Link href="/" className="text-link">Праздникс · все направления</Link>
    <header className="mt-14 max-w-4xl"><p className="eyebrow">Архангельск и область</p><h1 className="font-display mt-5 text-5xl leading-[.98] tracking-[-.045em] sm:text-7xl">{category.title}</h1><p className="mt-7 max-w-2xl text-lg leading-8 text-[#59645f]">{category.description}</p></header>
    <div className="mt-10 flex flex-wrap gap-2">{category.examples.map((example) => <span className="tag" key={example}>{example}</span>)}</div>
    {items.length ? <section className="mt-14 grid gap-6 md:grid-cols-2 xl:grid-cols-3">{items.map((provider) => <article key={provider.id} className="border border-[#dfe2e4] bg-white p-6"><p className="provider-kicker">{provider.specialties[0]}</p><h2 className="font-display mt-3 text-3xl leading-tight">{provider.name}</h2><p className="mt-4 text-sm leading-6 text-[#64686c]">{provider.description}</p><p className="mt-5 border-t border-[#dfe2e4] pt-4 text-xs text-[#72777b]">{provider.coverage}</p><Link className="text-link mt-5 inline-flex" href={`/#provider/${provider.id}`}>Открыть профиль</Link></article>)}</section> : <p className="mt-14 border border-dashed border-[#aebdb6] p-10">Профили этого направления проходят проверку.</p>}
  </main>;
}
