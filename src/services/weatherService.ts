import { WeatherData } from '../types';

export async function getWeatherData(location: string): Promise<WeatherData | null> {
  try {
    // Open-Meteo geocoding works best with just the city name
    const cleanLocation = location.split(',')[0].trim();
    const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanLocation)}&count=1`);
    const geoData = await geoRes.json();
    if (!geoData.results?.length) {
      console.warn(`No geocoding results for location: ${cleanLocation}`);
      return null;
    }
    
    const { latitude, longitude } = geoData.results[0];
    
    const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_probability_max&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto`);
    const weatherData = await weatherRes.json();
    
    const currentTemp = Math.round(weatherData.current.temperature_2m);
    const highTemp = Math.round(weatherData.daily.temperature_2m_max[0]);
    const lowTemp = Math.round(weatherData.daily.temperature_2m_min[0]);
    const precipProb = weatherData.daily.precipitation_probability_max[0];
    const uvIndex = weatherData.daily.uv_index_max[0];
    const windSpeed = Math.round(weatherData.current.wind_speed_10m);
    
    return {
      currentTemp,
      highTemp,
      lowTemp,
      precipProb,
      uvIndex,
      windSpeed,
      isHeatwave: highTemp > 90,
      isFrost: lowTemp < 35,
      isRainy: precipProb > 50,
      isWindy: windSpeed > 20
    };
  } catch (e) {
    console.error("Weather fetch failed", e);
    return null;
  }
}
