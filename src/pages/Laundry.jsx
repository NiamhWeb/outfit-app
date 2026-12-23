import { useLiveQuery } from "dexie-react-hooks"
import { db } from "../db/db"
import Filter from "../components/Filter"
import { useState } from "react"
import { filterItems, noFilters } from "../logic/filters"
import EmptyState from "../components/EmptyState"
import { useMemoryState } from "../logic/useMemoryState"

function Laundry() {
    const dirtyClothes = useLiveQuery(() => db.items.where("status").equals("wash").toArray())
    const [filters, setFilters] = useMemoryState("laundry.filters", noFilters)
    if (!dirtyClothes) return <p>Loading...</p>
    const shown = filterItems(dirtyClothes, filters)

    async function cleanWashing(id) {
        await db.items.update(id, {
            wearCount: 0,
            status: "clean",
        })
    }

    async function cleanAll() {
        const id = shown.map(item => item.id)
        await db.items.where("id").anyOf(id).modify({ wearCount: 0, status: "clean" })
    }

    return(
        <div>
            <h1>Laundry</h1>
            <Filter filters={filters} setFilters={setFilters}/>
            {shown.length > 1 && <button className="washBtn action" onClick={() => cleanAll()}>Wash All</button>}
            {shown.length === 0 && <EmptyState message="Nothing in the wash"/>}
            <div className="itemsGrid">
                {shown.map(item => (
                    <div key={item.id} className="laundryItem">
                        <img className="itemPhoto" src={item.photo} alt={item.type}/>
                        <p>{item.category}: {item.type}</p>
                        <button className="action" onClick={() => cleanWashing(item.id)}>Wash</button>
                    </div>
                ))}
            </div>
        </div>
        
    )
}

export default Laundry