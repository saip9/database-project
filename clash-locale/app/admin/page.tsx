"use client";

import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import RecordManager from "@/components/RecordManager";
import { entities } from "@/lib/entities";

export default function Admin() {
    const [entityName, setEntityName] = useState("players");

    return (
        <div>
            <Header />
            <main>
                <section className="card">
                    <h2>Admin</h2>
                    <label htmlFor="table">Manage </label>
                    <select id="table" value={entityName} onChange={event => setEntityName(event.target.value)}>
                        {Object.entries(entities).map(([name, entity]) => (
                            <option key={name} value={name}>{entity.title}</option>
                        ))}
                    </select>
                </section>
                <RecordManager key={entityName} entityName={entityName} />
            </main>
            <Footer />
        </div>
    );
}
