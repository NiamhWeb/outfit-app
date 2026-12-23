import { useEffect, useState } from "react"

const memory = {}

export function useMemoryState(key, inital) {
    const [value, setValue] = useState(() => (key in memory ? memory[key] : inital))

    useEffect(() => {
        memory[key] = value
    }, [key, value])

    return [value, setValue]
}