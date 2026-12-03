import Link from "next/link"

export default function Header() {
    return (
        <div>
            <header>
                <h1 style={{ textAlign: 'center' }}>Clash Locale</h1>
                <nav style={{ display: 'flex' }}>
                    <Link href="/">Home</Link>
                    <Link href="/players/">Players</Link>
                    <Link href="/clans/">Clans</Link>
                    <Link href="/cards/">Cards</Link>
                    <Link href="/battles/">Battles</Link>
                    <Link href="/sql-injection/">SQL Injection</Link>
                    <Link style={{ marginLeft: 'auto' }} href="/admin/">Admin</Link>


                </nav>

            </header>
        </div>
    )
};