
const form = document.getElementById("form");
const cityInput = document.getElementById("city");
const button = document.getElementById("searchButton");
const statusText = document.getElementById("status");
const current = document.getElementById("current");
const forecast = document.getElementById("forecast");
const forecastSection = document.getElementById("forecastSection");

const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

function getCondition(code) {
  const conditions = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    80: "Rain showers",
    81: "Moderate showers",
    82: "Heavy showers",
    95: "Thunderstorm"
  };

  return conditions[code] || "Variable conditions";
}

async function findCity(name) {
  const url = `${GEO_URL}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("The city search service is unavailable.");
  }

  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    throw new Error("City not found. Please check the spelling.");
  }

  const city = data.results[0];

  return {
    name: city.name,
    country: city.country,
    latitude: city.latitude,
    longitude: city.longitude
  };
}

async function getWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: "temperature_2m,weather_code",
    daily: "temperature_2m_max,temperature_2m_min,weather_code",
    forecast_days: "5",
    timezone: "auto"
  });

  const response = await fetch(`${WEATHER_URL}?${params}`);

  if (!response.ok) {
    throw new Error("Unable to load weather information.");
  }

  return await response.json();
}

function showWeather(city, data) {
  current.innerHTML = "";
  forecast.innerHTML = "";

  const heading = document.createElement("h2");
  heading.textContent = `${city.name}, ${city.country}`;

  const temperature = document.createElement("p");
  temperature.className = "temperature";
  temperature.textContent = `${data.current.temperature_2m} °C`;

  const condition = document.createElement("p");
  condition.className = "condition";
  condition.textContent = getCondition(data.current.weather_code);

  current.append(heading, temperature, condition);
  current.classList.remove("hidden");

  data.daily.time.forEach((date, index) => {
    const card = document.createElement("article");
    card.className = "day";

    const day = document.createElement("h3");
    day.textContent = new Date(date + "T12:00:00")
      .toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short"
      });

    const description = document.createElement("p");
    description.textContent = getCondition(
      data.daily.weather_code[index]
    );

    const max = document.createElement("p");
    max.textContent = `Max: ${data.daily.temperature_2m_max[index]}°C`;

    const min = document.createElement("p");
    min.textContent = `Min: ${data.daily.temperature_2m_min[index]}°C`;

    card.append(day, description, max, min);
    forecast.append(card);
  });

  forecastSection.classList.remove("hidden");
}

async function searchWeather(name) {
  button.disabled = true;
  statusText.textContent = "Loading weather information...";
  current.classList.add("hidden");
  forecastSection.classList.add("hidden");

  try {
    const city = await findCity(name);
    const data = await getWeather(city.latitude, city.longitude);

    showWeather(city, data);

    statusText.textContent = "Weather loaded successfully.";
    localStorage.setItem("lastCity", name);

  } catch (error) {
    statusText.textContent = error instanceof TypeError
      ? "Network problem. Check your internet connection."
      : error.message;
  } finally {
    button.disabled = false;
  }
}

form.addEventListener("submit", function(event) {
  event.preventDefault();

  const city = cityInput.value.trim();

  if (!city) {
    statusText.textContent = "Please enter a city name.";
    return;
  }

  searchWeather(city);
});

const lastCity = localStorage.getItem("lastCity");

if (lastCity) {
  cityInput.value = lastCity;
  searchWeather(lastCity);
}
