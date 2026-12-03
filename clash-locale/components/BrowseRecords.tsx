"use client";

import { useState } from "react";
import type { RecordData } from "@/lib/entities";
import { useRecords } from "@/lib/useRecords";
import RecordTable from "@/components/RecordTable";

type BrowseControls = {
    title: string;
    searchLabel: string;
    searchColumn: string;
    emptyMessage: string;
    sorts: { value: string; label: string; compare: (a: RecordData, b: RecordData) => number }[];
};

const rarities = ["common", "rare", "epic", "legendary", "champion"];

function compareRarity(a: RecordData, b: RecordData) {
    const first = String(a.Rarity).toLowerCase();
    const second = String(b.Rarity).toLowerCase();
    const firstRank = rarities.indexOf(first);
    const secondRank = rarities.indexOf(second);
    return (firstRank < 0 ? rarities.length : firstRank)
        - (secondRank < 0 ? rarities.length : secondRank)
        || first.localeCompare(second);
}

const browseControls: Record<string, BrowseControls> = {
    clans: {
        title: "Clans",
        searchLabel: "Search clan by name",
        searchColumn: "Clan_name",
        emptyMessage: "No clans found.",
        sorts: [
            { value: "score", label: "Sort by Score", compare: (a, b) => Number(b.Clan_score) - Number(a.Clan_score) },
        ],
    },
    cards: {
        title: "Cards",
        searchLabel: "Search card by name",
        searchColumn: "Card_name",
        emptyMessage: "No cards found.",
        sorts: [
            { value: "rarity", label: "Sort by Rarity", compare: compareRarity },
            { value: "elixir", label: "Sort by Elixir", compare: (a, b) => Number(a.Elixir_cost) - Number(b.Elixir_cost) },
        ],
    },
    battles: {
        title: "Battles",
        searchLabel: "Search battle by player tag",
        searchColumn: "Player_tag",
        emptyMessage: "No battles found.",
        sorts: [
            { value: "time", label: "Sort by Battle Time", compare: (a, b) => String(b.Battle_time).localeCompare(String(a.Battle_time)) },
            { value: "elixir", label: "Sort by Elixir", compare: (a, b) => Number(a.elixir_Leaked) - Number(b.elixir_Leaked) },
        ],
    },
};

export default function BrowseRecords({ entityName, playerTag }: { entityName: string; playerTag?: string }) {
    const { records, loading, error, reload } = useRecords(entityName);
    const controls = browseControls[entityName];
    const [search, setSearch] = useState("");
    const [sort, setSort] = useState("");
    const query = search.trim().toLowerCase();
    const visible = records.filter(record => (
        (!playerTag || record.Player_tag === playerTag)
        && (!controls || String(record[controls.searchColumn] ?? "").toLowerCase().includes(query))
    ));
    if (controls) {
        const selectedSort = controls.sorts.find(option => option.value === sort) ?? controls.sorts[0];
        visible.sort(selectedSort.compare);
    }

    const table = (
        <>
            <button type="button" disabled={loading} onClick={() => void reload()}>Refresh</button>
            {error && <p role="alert">{error}</p>}
            {loading ? <p role="status">Loading records...</p> : (
                <RecordTable entityName={entityName} records={visible} emptyMessage={controls?.emptyMessage} />
            )}
        </>
    );

    if (!controls) return table;

    return (
        <>
            <section className="card">
                <h2>{controls.title}</h2>
                <form className="controls" onSubmit={event => event.preventDefault()}>
                    <input type="search" aria-label={controls.searchLabel} placeholder={controls.searchLabel}
                        value={search} onChange={event => setSearch(event.target.value)} />
                    <select aria-label={`Sort ${entityName}`} value={sort || controls.sorts[0].value}
                        onChange={event => setSort(event.target.value)}>
                        {controls.sorts.map(option => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                    </select>
                    <button type="submit">Filter</button>
                </form>
            </section>
            <section className="card">{table}</section>
        </>
    );
}
