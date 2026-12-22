// Phase 2: Sourced real-world city economy & climate data.
// Prices come from PRICE_LEVELS (World Bank, open licence). Climate and wages are in SOURCED_CITIES.
// See docs/city-sources.md for the method and limits.

export const cities = [];

const RETRIEVED = "2026-12-20";

// SOURCED_CITIES status: draft, partly verified. Not wired into the game. See "Verification" in docs/city-sources.md.
// labor: kept for reference only. Pay is a game balance value by user decision (2026-12-20); do not wire it in.
export const SOURCED_CITIES = {
  new_york: {
    labor: {
      value: 136,
      unit: "USD/day (8h statutory min wage)",
      source: "https://dol.ny.gov/minimum-wage-0",
      retrieved: RETRIEVED,
    },
    winter: {
      value: 1.0,
      unit: "°C (Jan mean, 1991-2020 normal)",
      source: "https://www.weather.gov/okx/climate",
      retrieved: RETRIEVED,
    },
  },
  tokyo: {
    labor: {
      value: 63.47,
      unit: "USD/day (8h statutory min wage)",
      source: "https://saiteichingin.mhlw.go.jp/",
      retrieved: RETRIEVED,
    },
    winter: {
      value: 5.4,
      unit: "°C (Jan mean, 1991-2020 normal)",
      source: "https://www.data.jma.go.jp/",
      retrieved: RETRIEVED,
    },
  },
  berlin: {
    labor: {
      value: 119.98,
      unit: "USD/day (8h statutory min wage)",
      source: "https://www.mindestlohn-kommission.de/",
      retrieved: RETRIEVED,
    },
    winter: {
      value: 1.2,
      unit: "°C (Jan mean, 1991-2020 normal)",
      source: "https://www.dwd.de/",
      retrieved: RETRIEVED,
    },
  },
  mumbai: {
    labor: {
      value: 5.9,
      unit: "USD/day (statutory min wage)",
      source: "https://mahakamgar.maharashtra.gov.in/",
      retrieved: RETRIEVED,
    },
    winter: {
      value: 24.9,
      unit: "°C (Jan mean, 1991-2020 normal)",
      source: "https://mausam.imd.gov.in/",
      retrieved: RETRIEVED,
    },
    blizzard: {
      value: 0,
      unit: "probability/day",
      source: "https://mausam.imd.gov.in/",
      retrieved: RETRIEVED,
    },
  },
  moscow: {
    labor: {
      value: 22.67,
      unit: "USD/day (statutory min wage)",
      source: "https://www.consultant.ru/",
      retrieved: RETRIEVED,
    },
    winter: {
      value: -6.2,
      unit: "°C (Jan mean, 1991-2020 normal)",
      source: "http://www.pogodaiklimat.ru/climate/27612.htm",
      retrieved: RETRIEVED,
    },
    blizzard: {
      value: 0.129,
      unit: "probability/day (Jan, 4/31 days; corrected after verification)",
      source: "http://www.pogodaiklimat.ru/climate/27612.htm",
      retrieved: RETRIEVED,
    },
  },
  lagos: {
    labor: {
      value: 2.28,
      unit: "USD/day (statutory min wage)",
      source: "https://placng.org/",
      retrieved: RETRIEVED,
    },
    winter: {
      value: 24.9,
      unit: "°C (Aug mean, coldest month)",
      source: "https://worldweather.wmo.int/",
      retrieved: RETRIEVED,
    },
    blizzard: {
      value: 0,
      unit: "probability/day",
      source: "https://worldweather.wmo.int/",
      retrieved: RETRIEVED,
    },
  },
};

// World Bank, International Comparison Program (ICP) 2021, "Price level index (World = 100)".
// Licence: CC BY 4.0. Retrieved 2026-12-22. These are COUNTRY averages, not city prices.
export const PRICE_LEVEL_SOURCE = "https://api.worldbank.org/v2/sources/90/country/USA;JPN;DEU;IND;RUT;NGA/series/1111000;1103000;1105000;9080000/classification/PX.WL/time/YR2021?format=json&per_page=1000";
export const PRICE_LEVELS = {
  new_york: { country: "United States", restaurantsHotels: 142.0, clothing: 122.8, furnishings: 114.44, health: 207.91 },
  tokyo: { country: "Japan", restaurantsHotels: 147.86, clothing: 134.51, furnishings: 135.75, health: 97.16 },
  berlin: { country: "Germany", restaurantsHotels: 149.25, clothing: 129.8, furnishings: 123.14, health: 117.52 },
  mumbai: { country: "India", restaurantsHotels: 39.13, clothing: 36.94, furnishings: 47.41, health: 23.03 },
  moscow: { country: "Russian Federation", restaurantsHotels: 53.58, clothing: 85.42, furnishings: 63.02, health: 32.1 },
  lagos: { country: "Nigeria", restaurantsHotels: 50.19, clothing: 40.84, furnishings: 42.9, health: 32.9 },
};

// base = the game's Berlin price in USD. ESTIMATE, no source: it sets the money scale for game balance.
export const PRICE_ITEMS = {
  mealCheap: { base: 4, category: "restaurantsHotels" },
  mealGood: { base: 12, category: "restaurantsHotels" },
  shelter: { base: 15, category: "restaurantsHotels" },
  coat: { base: 40, category: "clothing" },
  blanket: { base: 10, category: "furnishings" },
  medicine: { base: 6, category: "health" },
};

// Whole dollars from $10 up, one decimal below, to match how the game shows money.
const roundPrice = (n) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10);

export const cityPrice = (cityId, item) => {
  const { base, category } = PRICE_ITEMS[item];
  return roundPrice((base * PRICE_LEVELS[cityId][category]) / PRICE_LEVELS.berlin[category]);
};
