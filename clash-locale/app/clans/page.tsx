import Header from "@/components/Header"
import Footer from "@/components/Footer"

export default function Clans() {
    return (
        <div>
            <Header />
            <main>
                <section className="card">
                    <h2>Clans</h2>
                    <form>
                        <input type="text" placeholder="Search clan by name" />
                        <select>
                            <option>Sort by Score</option>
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
                                <th>Score</th>
                            </tr>
                        </thead>
                    </table>
                </section>

            </main>
            <Footer />
        </div>

    )
};