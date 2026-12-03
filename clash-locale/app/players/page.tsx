import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PlayersBrowser, { type Player } from "@/components/PlayersBrowser";
import { Suspense } from "react";
import { connection } from "next/server";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";

async function PlayersContent() {
    await connection();

    let players: (RowDataPacket & Player)[];
    try {
        [players] = await db.query<(RowDataPacket & Player)[]>(`
            SELECT p.Player_tag, p.Player_name, c.Clan_name, p.Collection_level, p.Arena
            FROM PLAYER AS p
            LEFT JOIN CLAN AS c ON c.Clan_tag = p.Clan_tag
            ORDER BY p.Collection_level DESC, p.Player_tag
        `);
    } catch {
        return (
            <section className="card">
                <p role="alert">Unable to load players. Check MySQL and the settings in .env.local.</p>
            </section>
        );
    }
    return <PlayersBrowser players={players} />;
}

export default function Players() {
    return (
        <div>
            <Header />
            <main>
                <Suspense fallback={<p role="status">Loading players...</p>}>
                    <PlayersContent />
                </Suspense>
                <p className="player-card-format">Click a player tag to view their cards</p>
            </main>
            <Footer />
        </div>
    );
}
