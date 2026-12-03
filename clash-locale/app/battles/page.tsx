import BrowseRecords from "@/components/BrowseRecords";
import Header from "@/components/Header"
import Footer from "@/components/Footer"

export default function Battles() {
    return (
        <div>
            <Header />
            <main>
                <BrowseRecords entityName="battles" />

            </main>
            <Footer />
        </div>

    )
};
