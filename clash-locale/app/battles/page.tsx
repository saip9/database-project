import BrowseRecords from "@/components/BrowseRecords";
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
                    <BrowseRecords entityName="battles" />
                </section>

            </main>
            <Footer />
        </div>

    )
};