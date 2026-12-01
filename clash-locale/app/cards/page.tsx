import BrowseRecords from "@/components/BrowseRecords";
import Header from "@/components/Header"
import Footer from "@/components/Footer"

export default function Cards() {
  return (
    <div>
    <Header />
    <main>
<section className="card">
  <h2>Cards</h2>
   <form> 
    <input id="search" type="text" placeholder="Search card by name" />
    <select>
      <option>Sort by Rarity</option>
      <option>Sort by Elixir</option>
    </select>
      <button id="filter-button">Filter</button>
  </form>
</section>

<section className="card">
  <BrowseRecords entityName="cards" />
</section>

</main>
<Footer/>
</div>

)};