import BrowseRecords from "@/components/BrowseRecords";
import Header from "@/components/Header"
import Footer from "@/components/Footer"

export default function Clans() {
    return (
        <div>
            <Header />
            <main>
                <BrowseRecords entityName="clans" />

            </main>
            <Footer />
        </div>

    )
};
