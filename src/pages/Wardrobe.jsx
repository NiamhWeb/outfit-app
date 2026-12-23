import { useLiveQuery } from "dexie-react-hooks"
import { db } from "../db/db"
import { Link } from "react-router-dom"
import { MdDelete, MdEdit, MdFilterAlt, MdLocalLaundryService, MdStar, MdStarOutline } from "react-icons/md"
import { dirtyClothes, handleFav } from "../logic/itemActions"
import Filter from "../components/Filter"
import { filterItems, noFilters } from "../logic/filters"
import { useState } from "react"
import EmptyState from "../components/EmptyState"
import { useMemoryState } from "../logic/useMemoryState"

function Wardrobe() {
    const items = useLiveQuery(() => db.items.toArray())
    const [filters, setFilters] = useMemoryState("wardrobe.filters", noFilters)

    if (!items) return <p>Loading…</p>

    const shown = filterItems(items, filters)

    async function deleteItem(id) {
        if (confirm("Delete this item?")) await db.items.delete(id)
    }

    return(
        <div>
            <h1>Wardrobe</h1>
            
            <Filter filters={filters} setFilters={setFilters}/>
            {items.length > 0 && shown.length === 0 && <EmptyState message="No items match"/>}
            {items.length === 0 && <EmptyState message="Your closet is empty. Add something with the (name of the upload when label navbar) tab"/>}
            <div className="itemsGrid"> 
                {shown.map(item => (
                    <div key={item.id} className="imageItem">
                        <img className="itemPhoto" src={item.photo} alt={item.type} />
                        <p>{item.category}: {item.type}</p>
                        <div className="itemBar">
                            <Link className="iconBtn" to={`/upload/${item.id}`}><MdEdit/> </Link>
                            {item.category !== "shoes" && (
                                <button className="iconBtn" onClick={() => dirtyClothes(item.id)}><MdLocalLaundryService/> </button>
                            )}
                            <button className="iconBtn" onClick={() => handleFav(item)}>{item.favourite ? <MdStar/> : <MdStarOutline/>}</button>
                            <button className="iconBtn" onClick={() => deleteItem(item.id) }><MdDelete/></button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default Wardrobe