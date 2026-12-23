import { useEffect, useState } from "react"
import { getWeather, loadCity, saveCity, searchCity } from "../api/Weather"

function WeatherArea({ onWeather }) {
    const [weather, setWeather] = useState(null)
    const [city, setCity] = useState(loadCity())
    const [error, setError] = useState(null)
    const [query, setQuery] = useState("")
    const [results, setResults] = useState([])
    const [editing, setEditing] = useState(!loadCity())

    useEffect(() => {
        if (!city) return
        setWeather(null)
        setError(null)
        getWeather(city.latitude, city.longitude)
            .then( data => {
                setWeather(data)
                onWeather?.(data)
            }).catch(() => setError("Couldn't Load Weather"))
    }, [city])
    
    async function handleSearch() {
        setResults(await searchCity(query))
    }

    function pickCity(result) {
        saveCity(result)
        setCity(result)
        setEditing(false)
        setQuery("")    
        setResults([])
    }

    if (editing) {
        return (
            <div>
                <div className="controls">
                    <input
                        value={query}
                        placeholder="City, Country"
                        onChange={e => setQuery(e.target.value)}
                    />
                    <button onClick={handleSearch}>Search</button>
                    {city && <button onClick={() => setEditing(false)}>Cancel</button>}
                </div>
                <div className="weatherRow">
                    {results.map(result => (
                        <div key={result.id}>
                            <button onClick={() => pickCity(result)}>
                                {result.name}, {result.admin1}, {result.country}
                            </button>
                        </div>
                    ))}
                </div>
            </div>
            )
        }
    
    if (error) return <button onClick={() => setEditing(true)}>{error}. Change city</button>
    if (!weather) return <p>Loading…</p>
    
    return (
        <button onClick={() => setEditing(true)} className="weatherBtn">
            <div>
                <strong>{city.name}</strong>
                <div>Current {Math.round(weather.current.temperature_2m)}°C</div>
                <div>Low {Math.round(weather.daily.temperature_2m_min[0])}°C High {Math.round(weather.daily.temperature_2m_max[0])}°C</div>
                <div>Feels like {Math.round(weather.current.apparent_temperature)}°C</div>
                <div>Rain chance {weather.daily.precipitation_probability_max[0]}%</div>
            </div>
        </button>
    )
}

export default WeatherArea