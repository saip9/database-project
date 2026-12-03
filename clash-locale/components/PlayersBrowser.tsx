"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export type Player = {
    Player_tag: string;
    Player_name: string;
    Clan_name: string | null;
    Collection_level: number;
    Arena: string;
};

export default function PlayersBrowser({ players }: { players: Player[] }) {
    const router = useRouter();
    const [search, setSearch] = useState("");
    const [sort, setSort] = useState("level");
    const [refreshing, startRefresh] = useTransition();
    const query = search.trim().toLowerCase();

    const visible = players
        .filter(player => player.Player_name.toLowerCase().includes(query))
        .sort((first, second) => {
            if (sort === "arena") {
                return first.Arena.localeCompare(second.Arena, undefined, { sensitivity: "base" });
            }
            return second.Collection_level - first.Collection_level;
        });

    return (
        <>
            <section className="card">
                <h2>Players</h2>
                <form className="controls" onSubmit={event => event.preventDefault()}>
                    <input type="search" aria-label="Search players by name"
                        placeholder="Search player by name" value={search}
                        onChange={event => setSearch(event.target.value)} />
                    <select aria-label="Sort players" value={sort}
                        onChange={event => setSort(event.target.value)}>
                        <option value="level">Sort by Level</option>
                        <option value="arena">Sort by Arena</option>
                    </select>
                    <button type="submit">Filter</button>
                </form>
            </section>

            <section className="card">
                <button type="button" disabled={refreshing}
                    onClick={() => startRefresh(() => router.refresh())}>
                    {refreshing ? "Refreshing..." : "Refresh"}
                </button>
                <div className="table-scroll">
                    <table>
                        <thead>
                            <tr>
                                <th>Tag</th>
                                <th>Name</th>
                                <th>Clan</th>
                                <th>Level</th>
                                <th>Arena</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visible.map(player => (
                                <tr key={player.Player_tag}>
                                    <td>
                                        <Link href={`/player_to_card?tag=${encodeURIComponent(player.Player_tag)}`}>
                                            {player.Player_tag}
                                        </Link>
                                    </td>
                                    <td>{player.Player_name}</td>
                                    <td>{player.Clan_name ?? "No clan"}</td>
                                    <td>{player.Collection_level}</td>
                                    <td>{player.Arena}</td>
                                </tr>
                            ))}
                            {visible.length === 0 && (
                                <tr><td colSpan={5} className="empty">No players found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </>
    );
}
