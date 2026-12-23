export const noFilters = { category: "all", type: "all", occasions: [], favourite: false }

export function filterItems(items, filters) {
    return items.filter(item => 
            (filters.category === "all" || item.category === filters.category) &&
            (filters.type === "all" || item.type === filters.type) &&
            (filters.occasions.length === 0 || filters.occasions.some(o => item.occasions?.includes(o))) &&
            (!filters.favourite || item.favourite)
        )
}