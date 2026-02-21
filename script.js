// API Configuration
const API_KEY = 'YOUR_API_KEY_HERE'; // Replace with your OpenWeatherMap API key
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

// DOM Elements
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const locationBtn = document.getElementById('locationBtn');
const loading = document.getElementById('loading');
const error = document.getElementById('error');
const errorMessage = document.getElementById('errorMessage');
const weatherContainer = document.getElementById('weatherContainer');

// Weather display elements
const cityName = document.getElementById('cityName');
const date = document.getElementById('date');
const temperature = document.getElementById('temperature');
const weatherIcon = document.getElementById('weatherIcon');
const weatherDescription = document.getElementById('weatherDescription');
const feelsLike = document.getElementById('feelsLike');
const humidity = document.getElementById('humidity');
const windSpeed = document.getElementById('windSpeed');
const pressure = document.getElementById('pressure');
const visibility = document.getElementById('visibility');
const uvIndex = document.getElementById('uvIndex');
const sunrise = document.getElementById('sunrise');
const sunset = document.getElementById('sunset');
const rainChance = document.getElementById('rainChance');
const maxTemp = document.getElementById('maxTemp');
const minTemp = document.getElementById('minTemp');
const forecastContainer = document.getElementById('forecast');

// Event Listeners
searchBtn.addEventListener('click', searchCity);
locationBtn.addEventListener('click', getUserLocation);
cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') searchCity();
});

// Search city function
async function searchCity() {
    const city = cityInput.value.trim();
    if (!city) {
        showError('Please enter a city name');
        return;
    }
    
    await getWeatherData(city);
}

// Get user location
function getUserLocation() {
    if (navigator.geolocation) {
        showLoading();
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                await getWeatherDataByCoords(position.coords.latitude, position.coords.longitude);
            },
            (error) => {
                hideLoading();
                showError('Unable to get your location. Please enable location access.');
            }
        );
    } else {
        showError('Geolocation is not supported by your browser');
    }
}

// Get weather data by city name
async function getWeatherData(city) {
    try {
        showLoading();
        hideError();
        
        // Current weather
        const currentResponse = await fetch(
            `${BASE_URL}/weather?q=${city}&units=metric&appid=${API_KEY}`
        );
        
        if (!currentResponse.ok) {
            throw new Error('City not found');
        }
        
        const currentData = await currentResponse.json();
        
        // 5-day forecast
        const forecastResponse = await fetch(
            `${BASE_URL}/forecast?q=${city}&units=metric&appid=${API_KEY}`
        );
        const forecastData = await forecastResponse.json();
        
        // UV Index (requires coordinates)
        const uvResponse = await fetch(
            `${BASE_URL}/uvi?lat=${currentData.coord.lat}&lon=${currentData.coord.lon}&appid=${API_KEY}`
        );
        const uvData = await uvResponse.json();
        
        displayWeatherData(currentData, forecastData, uvData);
        hideLoading();
        
    } catch (error) {
        hideLoading();
        showError(error.message);
    }
}

// Get weather data by coordinates
async function getWeatherDataByCoords(lat, lon) {
    try {
        showLoading();
        hideError();
        
        // Current weather
        const currentResponse = await fetch(
            `${BASE_URL}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
        );
        const currentData = await currentResponse.json();
        
        // 5-day forecast
        const forecastResponse = await fetch(
            `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
        );
        const forecastData = await forecastResponse.json();
        
        // UV Index
        const uvResponse = await fetch(
            `${BASE_URL}/uvi?lat=${lat}&lon=${lon}&appid=${API_KEY}`
        );
        const uvData = await uvResponse.json();
        
        displayWeatherData(currentData, forecastData, uvData);
        hideLoading();
        
        // Update input with city name
        cityInput.value = currentData.name;
        
    } catch (error) {
        hideLoading();
        showError('Unable to fetch weather data');
    }
}

// Display weather data
function displayWeatherData(current, forecast, uv) {
    // Current weather
    cityName.textContent = `${current.name}, ${current.sys.country}`;
    date.textContent = new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    
    temperature.textContent = Math.round(current.main.temp);
    weatherIcon.src = `https://openweathermap.org/img/wn/${current.weather[0].icon}@2x.png`;
    weatherDescription.textContent = current.weather[0].description;
    
    feelsLike.textContent = `${Math.round(current.main.feels_like)}°C`;
    humidity.textContent = `${current.main.humidity}%`;
    windSpeed.textContent = `${(current.wind.speed * 3.6).toFixed(1)} km/h`; // Convert m/s to km/h
    pressure.textContent = `${current.main.pressure} hPa`;
    visibility.textContent = `${(current.visibility / 1000).toFixed(1)} km`;
    
    uvIndex.textContent = uv.value ? uv.value.toFixed(1) : 'N/A';
    
    // Sunrise & Sunset
    sunrise.textContent = new Date(current.sys.sunrise * 1000).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit'
    });
    sunset.textContent = new Date(current.sys.sunset * 1000).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit'
    });
    
    // Max & Min temp
    maxTemp.textContent = `${Math.round(current.main.temp_max)}°C`;
    minTemp.textContent = `${Math.round(current.main.temp_min)}°C`;
    
    // Rain chance (from forecast if available)
    if (forecast.list[0] && forecast.list[0].pop) {
        rainChance.textContent = `${Math.round(forecast.list[0].pop * 100)}%`;
    }
    
    // Display forecast
    displayForecast(forecast);
    
    // Show weather container
    weatherContainer.classList.add('active');
}

// Display 5-day forecast
function displayForecast(forecastData) {
    forecastContainer.innerHTML = '';
    
    // Get one forecast per day (every 8th item for 3-hour intervals)
    for (let i = 0; i < forecastData.list.length; i += 8) {
        const item = forecastData.list[i];
        const date = new Date(item.dt * 1000);
        
        const card = document.createElement('div');
        card.className = 'forecast-card';
        
        card.innerHTML = `
            <div class="forecast-day">${date.toLocaleDateString('en-US', { weekday: 'short' })}</div>
            <img class="forecast-icon" src="https://openweathermap.org/img/wn/${item.weather[0].icon}.png" alt="weather icon">
            <div class="forecast-temp">
                <span class="forecast-max">${Math.round(item.main.temp_max)}°</span>
                <span class="forecast-min">${Math.round(item.main.temp_min)}°</span>
            </div>
        `;
        
        forecastContainer.appendChild(card);
    }
}

// Loading functions
function showLoading() {
    loading.classList.add('active');
    weatherContainer.classList.remove('active');
    error.classList.remove('active');
}

function hideLoading() {
    loading.classList.remove('active');
}

// Error functions
function showError(message) {
    errorMessage.textContent = message;
    error.classList.add('active');
    weatherContainer.classList.remove('active');
}

function hideError() {
    error.classList.remove('active');
}

// Initialize with a default city
window.addEventListener('load', () => {
    getWeatherData('London');
});