import Header from "@/components/Header"
import Footer from "@/components/Footer"

export default function Admin() {
    return (
        <div>
            <Header />
            <main>
                <section className="card">
                    <h2>Admin</h2>
                    <br></br>
                    <div>
                        <h4> Manage Players</h4>
                    </div>
                    <form className="admin-form">
                        <label htmlFor="tag" className="admin-label">Tag </label>
                        <input type="text" id="tag" name="tag" placeholder="Tag" className="admin-input" />
                        <label htmlFor="name" className="admin-label">Name </label>
                        <input type="text" id="name" name="name" placeholder="Name" className="admin-input" />
                        <label htmlFor="clan" className="admin-label">Clan </label>
                        <input type="text" id="clan" name="clan" placeholder="Clan" className="admin-input" />
                        <label htmlFor="level" className="admin-label">Level </label>
                        <input type="text" id="level" name="level" placeholder="Level" className="admin-input" />
                        <label htmlFor="arena" className="admin-label">Arena </label>
                        <input type="text" id="level" name="arena" placeholder="Arena" className="admin-input" />


                        <button>Add Player</button>


                    </form>
                </section>



            </main>

            <Footer />
        </div>

    )
};