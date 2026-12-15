import { Region } from "./types";

export interface AirportInfo {
  code: string;
  name: string;
  city: string;
  country: string;
  region: Region;
  lat: number;
  lon: number;
}

export const AIRPORTS: AirportInfo[] = [
  // North America
  { code: "JFK", name: "John F. Kennedy Intl", city: "New York", country: "USA", region: "North America", lat: 40.6413, lon: -73.7781 },
  { code: "EWR", name: "Newark Liberty Intl", city: "Newark", country: "USA", region: "North America", lat: 40.6895, lon: -74.1745 },
  { code: "LAX", name: "Los Angeles Intl", city: "Los Angeles", country: "USA", region: "North America", lat: 33.9416, lon: -118.4085 },
  { code: "SFO", name: "San Francisco Intl", city: "San Francisco", country: "USA", region: "North America", lat: 37.6213, lon: -122.379 },
  { code: "ORD", name: "O'Hare Intl", city: "Chicago", country: "USA", region: "North America", lat: 41.9742, lon: -87.9073 },
  { code: "IAD", name: "Washington Dulles Intl", city: "Washington, D.C.", country: "USA", region: "North America", lat: 38.9531, lon: -77.4565 },
  { code: "BOS", name: "Logan Intl", city: "Boston", country: "USA", region: "North America", lat: 42.3656, lon: -71.0096 },
  { code: "MIA", name: "Miami Intl", city: "Miami", country: "USA", region: "North America", lat: 25.7959, lon: -80.287 },
  { code: "DFW", name: "Dallas/Fort Worth Intl", city: "Dallas", country: "USA", region: "North America", lat: 32.8998, lon: -97.0403 },
  { code: "SEA", name: "Seattle-Tacoma Intl", city: "Seattle", country: "USA", region: "North America", lat: 47.4502, lon: -122.3088 },
  { code: "ATL", name: "Hartsfield-Jackson", city: "Atlanta", country: "USA", region: "North America", lat: 33.6407, lon: -84.4277 },
  { code: "IAH", name: "George Bush Intercontinental", city: "Houston", country: "USA", region: "North America", lat: 29.9902, lon: -95.3368 },
  { code: "YYZ", name: "Toronto Pearson Intl", city: "Toronto", country: "Canada", region: "North America", lat: 43.6777, lon: -79.6248 },
  { code: "YVR", name: "Vancouver Intl", city: "Vancouver", country: "Canada", region: "North America", lat: 49.1967, lon: -123.1815 },
  { code: "YUL", name: "Montréal-Trudeau Intl", city: "Montreal", country: "Canada", region: "North America", lat: 45.4706, lon: -73.7408 },
  { code: "MEX", name: "Mexico City Intl", city: "Mexico City", country: "Mexico", region: "North America", lat: 19.4361, lon: -99.0719 },

  // Europe
  { code: "LHR", name: "London Heathrow", city: "London", country: "UK", region: "Europe", lat: 51.47, lon: -0.4543 },
  { code: "CDG", name: "Charles de Gaulle", city: "Paris", country: "France", region: "Europe", lat: 49.0097, lon: 2.5479 },
  { code: "AMS", name: "Amsterdam Schiphol", city: "Amsterdam", country: "Netherlands", region: "Europe", lat: 52.3105, lon: 4.7683 },
  { code: "FRA", name: "Frankfurt Airport", city: "Frankfurt", country: "Germany", region: "Europe", lat: 50.0379, lon: 8.5622 },
  { code: "MUC", name: "Munich Airport", city: "Munich", country: "Germany", region: "Europe", lat: 48.3537, lon: 11.775 },
  { code: "ZRH", name: "Zurich Airport", city: "Zurich", country: "Switzerland", region: "Europe", lat: 47.4647, lon: 8.5492 },
  { code: "MAD", name: "Adolfo Suárez Madrid-Barajas", city: "Madrid", country: "Spain", region: "Europe", lat: 40.4983, lon: -3.5676 },
  { code: "BCN", name: "Barcelona-El Prat", city: "Barcelona", country: "Spain", region: "Europe", lat: 41.2974, lon: 2.0833 },
  { code: "FCO", name: "Rome Fiumicino", city: "Rome", country: "Italy", region: "Europe", lat: 41.8003, lon: 12.2389 },
  { code: "LIS", name: "Lisbon Portela", city: "Lisbon", country: "Portugal", region: "Europe", lat: 38.7756, lon: -9.1354 },
  { code: "DUB", name: "Dublin Airport", city: "Dublin", country: "Ireland", region: "Europe", lat: 53.4264, lon: -6.2499 },
  { code: "IST", name: "Istanbul Airport", city: "Istanbul", country: "Turkey", region: "Europe", lat: 41.2753, lon: 28.7519 },
  { code: "CPH", name: "Copenhagen Airport", city: "Copenhagen", country: "Denmark", region: "Europe", lat: 55.618, lon: 12.6508 },
  { code: "VIE", name: "Vienna Intl", city: "Vienna", country: "Austria", region: "Europe", lat: 48.1103, lon: 16.5697 },
  { code: "ATH", name: "Athens Intl", city: "Athens", country: "Greece", region: "Europe", lat: 37.9364, lon: 23.9445 },

  // Asia
  { code: "HND", name: "Tokyo Haneda", city: "Tokyo", country: "Japan", region: "Asia", lat: 35.5494, lon: 139.7798 },
  { code: "NRT", name: "Tokyo Narita", city: "Tokyo", country: "Japan", region: "Asia", lat: 35.772, lon: 140.3929 },
  { code: "ICN", name: "Incheon Intl", city: "Seoul", country: "South Korea", region: "Asia", lat: 37.4602, lon: 126.4407 },
  { code: "TPE", name: "Taiwan Taoyuan Intl", city: "Taipei", country: "Taiwan", region: "Asia", lat: 25.0797, lon: 121.2342 },
  { code: "SIN", name: "Singapore Changi", city: "Singapore", country: "Singapore", region: "Asia", lat: 1.3644, lon: 103.9915 },
  { code: "HKG", name: "Hong Kong Intl", city: "Hong Kong", country: "Hong Kong", region: "Asia", lat: 22.308, lon: 113.9185 },
  { code: "BKK", name: "Suvarnabhumi", city: "Bangkok", country: "Thailand", region: "Asia", lat: 13.69, lon: 100.7501 },
  { code: "DEL", name: "Indira Gandhi Intl", city: "Delhi", country: "India", region: "Asia", lat: 28.5562, lon: 77.1 },
  { code: "KIX", name: "Kansai Intl", city: "Osaka", country: "Japan", region: "Asia", lat: 34.4347, lon: 135.244 },

  // Middle East
  { code: "DOH", name: "Hamad Intl", city: "Doha", country: "Qatar", region: "Middle East", lat: 25.2731, lon: 51.6081 },
  { code: "DXB", name: "Dubai Intl", city: "Dubai", country: "UAE", region: "Middle East", lat: 25.2532, lon: 55.3657 },
  { code: "AUH", name: "Zayed Intl", city: "Abu Dhabi", country: "UAE", region: "Middle East", lat: 24.433, lon: 54.6511 },

  // Oceania
  { code: "SYD", name: "Sydney Kingsford Smith", city: "Sydney", country: "Australia", region: "Oceania", lat: -33.9399, lon: 151.1753 },
  { code: "MEL", name: "Melbourne Airport", city: "Melbourne", country: "Australia", region: "Oceania", lat: -37.669, lon: 144.841 },
  { code: "AKL", name: "Auckland Airport", city: "Auckland", country: "New Zealand", region: "Oceania", lat: -37.0082, lon: 174.785 },

  // South America
  { code: "GRU", name: "São Paulo-Guarulhos", city: "São Paulo", country: "Brazil", region: "South America", lat: -23.4356, lon: -46.4731 },
  { code: "EZE", name: "Ministro Pistarini", city: "Buenos Aires", country: "Argentina", region: "South America", lat: -34.8222, lon: -58.5358 },
  { code: "BOG", name: "El Dorado Intl", city: "Bogotá", country: "Colombia", region: "South America", lat: 4.7016, lon: -74.1469 },
  { code: "LIM", name: "Jorge Chávez Intl", city: "Lima", country: "Peru", region: "South America", lat: -12.0219, lon: -77.1143 },

  // Africa
  { code: "JNB", name: "O.R. Tambo Intl", city: "Johannesburg", country: "South Africa", region: "Africa", lat: -26.1367, lon: 28.2411 },
  { code: "CPT", name: "Cape Town Intl", city: "Cape Town", country: "South Africa", region: "Africa", lat: -33.9715, lon: 18.6021 },
  { code: "CMN", name: "Mohammed V Intl", city: "Casablanca", country: "Morocco", region: "Africa", lat: 33.3675, lon: -7.5899 },
];

export const AIRPORT_MAP: Record<string, AirportInfo> = Object.fromEntries(
  AIRPORTS.map((a) => [a.code, a])
);

export const REGIONS: Region[] = [
  "North America",
  "Europe",
  "Asia",
  "Middle East",
  "Oceania",
  "South America",
  "Africa",
];

export function getAirport(code: string): AirportInfo | undefined {
  return AIRPORT_MAP[code.toUpperCase()];
}

export function getRegionForAirport(code: string): Region {
  return AIRPORT_MAP[code.toUpperCase()]?.region ?? "North America";
}

export function distanceMiles(originCode: string, destCode: string): number {
  const a = getAirport(originCode);
  const b = getAirport(destCode);
  if (!a || !b) return 4500;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 3958.8;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}
