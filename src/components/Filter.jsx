import { CATEGORIES, OCCASIONS } from "../data/tags"

function Filter({filters, setFilters}) {
    function pickCategory(category) {
        setFilters(prev => ({...prev, category, type: "all"}))
    }

    function pickFilter(name, value) {
        setFilters(prev => ({...prev, [name]: value}))
    }
    
    function toggleOccasion(occasion) {
        setFilters(prev => ({
            ...prev,
            occasions: prev.occasions.includes(occasion) ? prev.occasions.filter(o => o !== occasion) : [...prev.occasions, occasion],
        }))
    }

    return (
        <div>
            <div className="chips">
                {["all", ...Object.keys(CATEGORIES)].map(c => (
                    <button key={c}
                        className={filters.category === c ? "chip active" : "chip"}
                        onClick={() => pickCategory(c)}>
                        {c === "all" ? "All" : CATEGORIES[c].label}
                    </button>
                ))}
            </div>

            {filters.category !== "all" && (
                <div className="chips">
                    {["all", ...CATEGORIES[filters.category].types].map(t => (
                        <button key={t}
                            className={filters.type === t ? "chip active" : "chip"}
                            onClick={() => pickFilter("type", t)}>
                            {t}
                        </button>
                    ))}
                </div>
            )}

            <div className="optionGrid">
                {OCCASIONS.map(o => (
                    <label key={o} className="option">
                        <input type="checkbox" name="occasions"
                        checked={filters.occasions.includes(o)}
                        onChange={() => toggleOccasion(o)}/>
                        {o}
                    </label>
                ))}
                
                <label className="option">
                    <input type="checkbox" checked={filters.favourite}
                    onChange={() => pickFilter("favourite", !filters.favourite)}/>
                    Favourites
                </label>
            </div>
        </div>
    )
}

export default Filter