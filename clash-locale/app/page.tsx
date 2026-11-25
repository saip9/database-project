import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <div>
      <Header />
      <main>
        <section className="card">
          <h2>Clash Royale Database</h2>
          <p>
            Clash Locale is a locally hosted interface for browsing player,
            clan, card, and battle information.
          </p>
        </section>

        <section className="card">
          <h2>Database Interface</h2>
          <p>Use the navigation above to browse players, clans, cards and battles.</p>
        </section>

      </main>

      <Footer />

    </div>
  );
}
