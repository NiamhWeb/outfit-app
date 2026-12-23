export async function searchCity(name) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=5&language=en&format=json`
    const response = await fetch(url)
    if (!response.ok) throw new Error("City Search Failed")
    const data = await response.json()
    return data.results || []
}

export async function getWeather(latitude, longitude){
    const params = new URLSearchParams({
        latitude,
        longitude,
        current: "temperature_2m,apparent_temperature,wind_speed_10m,precipitation,weather_code",
        daily : "temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,apparent_temperature_max,apparent_temperature_min",
        // hourly: "temperature_2m,apparent_temperature,weather_code,precipitation,wind_speed_10m",
        timezone: "auto",
        forecast_days: 1,
    })
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`)
    if (!response.ok) throw new Error("Weather Fetch Failed")  
    return response.json()
}

export function saveCity(city) {
    localStorage.setItem("city", JSON.stringify(city))
}

export function loadCity() {
    const saved = localStorage.getItem("city")
    return saved ? JSON.parse(saved) : null
}