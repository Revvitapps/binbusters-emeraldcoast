import { BookFunnel } from "@/components/book-funnel";
import { Breadcrumbs } from "@/components/ui";
import { JsonLd, breadcrumbNode, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Book Trash Can Cleaning",
  description: "Check your ZIP, pick monthly, quarterly or one-time, see your exact price and book your first bin cleaning online.",
  path: "/book",
});

type Props = { searchParams: Promise<{ plan?: string; town?: string; go?: string }> };

export default async function Book({ searchParams }: Props) {
  const { plan, town, go } = await searchParams;
  return (
    <>
      <Breadcrumbs items={[{ name: "Book" }]} />
      <section className="page-head">
        <div className="wrap narrow">
          <h1>Book your bin cleaning</h1>
          <p className="lede">Four quick steps. You see your exact price before you book.</p>
          <BookFunnel initialPlan={plan} initialTown={town} startAtForm={go === "form"} />
        </div>
      </section>
      <JsonLd nodes={[breadcrumbNode([{ name: "Book", path: "/book" }])]} />
    </>
  );
}
