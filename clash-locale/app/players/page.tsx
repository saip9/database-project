import Header from "@/components/Header"
import Footer from "@/components/Footer"
import { Suspense } from "react"
import { connection } from "next/server"
import type { RowDataPacket } from "mysql2"
import { db } from "@/lib/db"

async function PlayerRows() {
  await connection()

  // A player can still be listed without a clan.
  const [players] = await db.query<RowDataPacket[]>(`
    SELECT p.Player_tag, p.Player_name, c.Clan_name, p.Collection_level, p.Arena
    FROM PLAYER AS p
    LEFT JOIN CLAN AS c ON c.Clan_tag = p.Clan_tag
    ORDER BY p.Collection_level DESC, p.Player_tag
  `)

  return players.map((player) => (
    <tr key={player.Player_tag}>
      <td>{player.Player_tag}</td>
      <td>{player.Player_name}</td>
      <td>{player.Clan_name ?? "No clan"}</td>
      <td>{player.Collection_level}</td>
      <td>{player.Arena}</td>
    </tr>
  ))
}

export default function Players() {
  return (
    <div>
      <Header />
      <main>
        <section className="card">
          <h2>Players</h2>
          <form>
            <input type="text" placeholder="Search player by name" />
            <select>
              <option>Sort by Level</option>
              <option>Sort by Arena</option>
            </select>
            <button type="submit">Filter</button>
          </form>
        </section>

        <section className="card">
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
              <Suspense fallback={<tr><td colSpan={5}>Loading players…</td></tr>}>
                <PlayerRows />
              </Suspense>
            </tbody>
          </table>
        </section>
        <p className="player-card-format">Click on the player to get card info</p>

      </main>

      <Footer />
    </div>
  )
};
