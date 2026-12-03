export type Field = {
    name: string;
    column: string;
    label: string;
    type: "text" | "integer" | "decimal" | "datetime";
    key?: boolean;
    nullable?: boolean;
    maxLength?: number;
    max?: number;
};

export type Entity = {
    title: string;
    singular: string;
    table: string;
    fields: Field[];
    editableKeys?: boolean;
    deleteMessage: string;
};

export type RecordData = Record<string, string | number | null>;

export const entities: Record<string, Entity> = {
    players: {
        title: "Players",
        singular: "Player",
        table: "PLAYER",
        fields: [
            { name: "tag", column: "Player_tag", label: "Player tag", type: "text", key: true, maxLength: 20 },
            { name: "name", column: "Player_name", label: "Name", type: "text", maxLength: 100 },
            { name: "clan", column: "Clan_tag", label: "Clan tag", type: "text", nullable: true, maxLength: 20 },
            { name: "level", column: "Collection_level", label: "Collection level", type: "integer", max: 4294967295 },
            { name: "arena", column: "Arena", label: "Arena", type: "text", maxLength: 100 },
        ],
        deleteMessage: "Their battle records and card links will also be deleted. Opponent references will be cleared.",
    },
    clans: {
        title: "Clans",
        singular: "Clan",
        table: "CLAN",
        fields: [
            { name: "tag", column: "Clan_tag", label: "Clan tag", type: "text", key: true, maxLength: 20 },
            { name: "name", column: "Clan_name", label: "Name", type: "text", maxLength: 100 },
            { name: "score", column: "Clan_score", label: "Score", type: "integer", max: 4294967295 },
        ],
        deleteMessage: "Players in this clan will have their clan tag cleared.",
    },
    cards: {
        title: "Cards",
        singular: "Card",
        table: "CARD",
        fields: [
            { name: "id", column: "Card_id", label: "Card ID", type: "integer", key: true, max: 4294967295 },
            { name: "name", column: "Card_name", label: "Name", type: "text", maxLength: 100 },
            { name: "rarity", column: "Rarity", label: "Rarity", type: "text", maxLength: 30 },
            { name: "elixir", column: "Elixir_cost", label: "Elixir cost", type: "integer", max: 255 },
            { name: "evolution", column: "Max_evolution_level", label: "Maximum evolution level", type: "integer", max: 255 },
        ],
        deleteMessage: "Player-card links to this card will also be deleted.",
    },
    battles: {
        title: "Battles",
        singular: "Battle",
        table: "BATTLE",
        fields: [
            { name: "tag", column: "Player_tag", label: "Player tag", type: "text", key: true, maxLength: 20 },
            { name: "time", column: "Battle_time", label: "Battle time", type: "datetime", key: true },
            { name: "elixir", column: "elixir_Leaked", label: "Elixir leaked", type: "decimal", max: 999999.99 },
            { name: "arena", column: "Arena", label: "Arena", type: "text", maxLength: 100 },
            { name: "mode", column: "Game_Mode", label: "Game mode", type: "text", maxLength: 100 },
            { name: "opponent", column: "Opponent_tag", label: "Opponent tag", type: "text", nullable: true, maxLength: 20 },
        ],
        deleteMessage: "",
    },
    player_to_card: {
        title: "Player Cards",
        singular: "Player-card link",
        table: "PLAYER_TO_CARD",
        fields: [
            { name: "tag", column: "Player_tag", label: "Player tag", type: "text", key: true, maxLength: 20 },
            { name: "cardId", column: "Card_id", label: "Card ID", type: "integer", key: true, max: 4294967295 },
        ],
        editableKeys: true,
        deleteMessage: "",
    },
};

export function getEntity(name: string): Entity | undefined {
    return Object.hasOwn(entities, name) ? entities[name] : undefined;
}

export function recordKey(entity: Entity, record: RecordData) {
    return JSON.stringify(entity.fields.filter(field => field.key).map(field => record[field.column]));
}

export function recordValues(entity: Entity, record: RecordData): RecordData {
    return Object.fromEntries(entity.fields.map(field => [field.name, record[field.column]]));
}
