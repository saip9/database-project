import { Suspense } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BrowseRecords from "@/components/BrowseRecords";

type Props = {
    searchParams: Promise<{ tag?: string | string[] }>;
};

async function PlayerCards({ searchParams }: Props) {
    const params = await searchParams;
    const tag = typeof params.tag === "string" ? params.tag : undefined;
    return (
        <section className="card">
            <Link href="/players/">Back</Link>
            <h2>Player Cards{tag ? ` for ${tag}` : ""}</h2>
            <BrowseRecords entityName="player_to_card" playerTag={tag} />
        </section>
    );
}

export default function PlayerCardsPage({ searchParams }: Props) {
    return (
        <div>
            <Header />
            <main>
                <Suspense fallback={<p role="status">Loading player cards...</p>}>
                    <PlayerCards searchParams={searchParams} />
                </Suspense>
            </main>
            <Footer />
        </div>
    );
}
