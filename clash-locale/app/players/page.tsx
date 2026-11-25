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

          </table>
        </section>
        <p className="player-card-format">Click on the player to get card info</p>

      </main>

      <Footer />
    </div>
  )
};