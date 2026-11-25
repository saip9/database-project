import Header from "@/components/Header"
import Footer from "@/components/Footer"

export default function Battles() {
    return (
        <div>
            <Header />
            <main>
                <section className="card">
                    <h2>Battles</h2>
                    <form>
                        <input id="search" type="text" placeholder="Search battle by player tag" />
                        <select>
                            <option>Sort by Battle Time</option>
                            <option>Sort by Elixir</option>
                        </select>
                        <button id="filter-button">Filter</button>
                    </form>
                </section>

                <section className="card">
                    <table>
                        <thead>
                            <tr>
                                <th>Player Tag</th>
                                <th>Battle Time</th>
                                <th>Elixir Leaked</th>
                                <th>Arena</th>
                                <th>Game Mode</th>
                                <th>Opponent Tag </th>
                            </tr>
                        </thead>
                    </table>
                </section>

            </main>
            <Footer />
        </div>

    )
};