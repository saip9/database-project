import Link from "next/link"
export default function Players() {
    return (
        <main>


            <section className="card">
                <Link href="/players/">Back</Link>

                <h2>Player Cards</h2>
                <table>
                    <thead>
                        <tr>
                            <th>Card ID</th>
                        </tr>
                    </thead>
                </table>
            </section>

        </main>

    )
};