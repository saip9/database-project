import BrowseRecords from "@/components/BrowseRecords";
import Header from "@/components/Header"
import Footer from "@/components/Footer"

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
          <BrowseRecords entityName="players" />
        </section>
        <p className="player-card-format">Click a player tag to view their cards</p>

      </main>

      <Footer />
    </div>
  )
};