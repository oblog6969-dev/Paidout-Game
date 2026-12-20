// Phase 2: Sourced real-world city economy & climate data.
// Only values backed by public sources are included; fields without a source are omitted.
// See docs/city-sources.md for full FX conversion details and game comparison tables.

export const cities = [];

const RETRIEVED = "2026-12-20";

// STATUS: draft, partly verified. Not wired into the game. See "Verification" in docs/city-sources.md.
// labor: kept for reference only. Pay is a game balance value by user decision (2026-12-20); do not wire it in.
export const SOURCED_CITIES = {
  new_york: {
    labor: {
      value: 136,
      unit: "USD/day (8h statutory min wage)",
      source: "https://dol.ny.gov/minimum-wage-0",
      retrieved: RETRIEVED,
    },
    mealCheap: {
      value: 15,
      unit: "USD/meal",
      source: "https://www.numbeo.com/cost-of-living/in/New-York",
      retrieved: RETRIEVED,
    },
    mealGood: {
      value: 26.5,
      unit: "USD/meal",
      source: "https://www.numbeo.com/cost-of-living/in/New-York",
      retrieved: RETRIEVED,
    },
    shelter: {
      value: 47,
      unit: "USD/night",
      source: "https://www.budgetyourtrip.com/hotels/united-states-of-america/new-york-city",
      retrieved: RETRIEVED,
    },
    coat: {
      value: 89.9,
      unit: "USD/item",
      source: "https://www.uniqlo.com/us/en/",
      retrieved: RETRIEVED,
    },
    // blanket removed: IKEA US $4.99 claim failed verification (2026-12-20).
    medicine: {
      value: 20,
      unit: "USD/pack",
      source: "https://www.expatistan.com/cost-of-living/new-york",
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
    mealCheap: {
      value: 4.96,
      unit: "USD/meal",
      source: "https://www.numbeo.com/cost-of-living/in/Tokyo",
      retrieved: RETRIEVED,
    },
    mealGood: {
      value: 7.44,
      unit: "USD/meal",
      source: "https://www.numbeo.com/cost-of-living/in/Tokyo",
      retrieved: RETRIEVED,
    },
    shelter: {
      value: 31,
      unit: "USD/night",
      source: "https://www.budgetyourtrip.com/hotels/japan/tokyo",
      retrieved: RETRIEVED,
    },
    coat: {
      value: 49.53,
      unit: "USD/item",
      source: "https://www.uniqlo.com/jp/ja/",
      retrieved: RETRIEVED,
    },
    blanket: {
      value: 3.09,
      unit: "USD/item",
      source: "https://www.ikea.com/jp/ja/",
      retrieved: RETRIEVED,
    },
    medicine: {
      value: 8.98,
      unit: "USD/pack",
      source: "https://www.expatistan.com/cost-of-living/tokyo",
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
    mealCheap: {
      value: 14.02,
      unit: "USD/meal",
      source: "https://www.numbeo.com/cost-of-living/in/Berlin",
      retrieved: RETRIEVED,
    },
    mealGood: {
      value: 16.19,
      unit: "USD/meal",
      source: "https://www.numbeo.com/cost-of-living/in/Berlin",
      retrieved: RETRIEVED,
    },
    shelter: {
      value: 25,
      unit: "USD/night",
      source: "https://www.budgetyourtrip.com/hotels/germany/berlin",
      retrieved: RETRIEVED,
    },
    coat: {
      value: 86.21,
      unit: "USD/item",
      source: "https://www.uniqlo.com/de/de/",
      retrieved: RETRIEVED,
    },
    blanket: {
      value: 2.16,
      unit: "USD/item",
      source: "https://www.ikea.com/de/de/",
      retrieved: RETRIEVED,
    },
    medicine: {
      value: 9.71,
      unit: "USD/pack",
      source: "https://www.expatistan.com/cost-of-living/berlin",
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
    mealCheap: {
      value: 3.79,
      unit: "USD/meal",
      source: "https://www.numbeo.com/cost-of-living/in/Mumbai",
      retrieved: RETRIEVED,
    },
    mealGood: {
      value: 5.42,
      unit: "USD/meal",
      source: "https://www.numbeo.com/cost-of-living/in/Mumbai",
      retrieved: RETRIEVED,
    },
    shelter: {
      value: 9,
      unit: "USD/night",
      source: "https://www.budgetyourtrip.com/hotels/india/mumbai",
      retrieved: RETRIEVED,
    },
    coat: {
      value: 75.71,
      unit: "USD/item",
      source: "https://www.uniqlo.com/in/en/",
      retrieved: RETRIEVED,
    },
    blanket: {
      value: 2.48,
      unit: "USD/item",
      source: "https://www.ikea.com/in/en/",
      retrieved: RETRIEVED,
    },
    medicine: {
      value: 1.39,
      unit: "USD/pack",
      source: "https://www.expatistan.com/cost-of-living/mumbai",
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
    mealCheap: {
      value: 7.19,
      unit: "USD/meal",
      source: "https://www.numbeo.com/cost-of-living/in/Moscow",
      retrieved: RETRIEVED,
    },
    mealGood: {
      value: 11.98,
      unit: "USD/meal",
      source: "https://www.numbeo.com/cost-of-living/in/Moscow",
      retrieved: RETRIEVED,
    },
    coat: {
      value: 39.53,
      unit: "USD/item",
      source: "https://www.sportmaster.ru/",
      retrieved: RETRIEVED,
    },
    blanket: {
      value: 8.86,
      unit: "USD/item",
      source: "https://hoff.ru/catalog/tovary_dlya_doma/tekstil/pledy/fleece/",
      retrieved: RETRIEVED,
    },
    medicine: {
      value: 8.84,
      unit: "USD/pack",
      source: "https://www.expatistan.com/cost-of-living/moscow",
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
    mealCheap: {
      value: 5.16,
      unit: "USD/meal",
      source: "https://www.numbeo.com/cost-of-living/in/Lagos",
      retrieved: RETRIEVED,
    },
    mealGood: {
      value: 3.82,
      unit: "USD/meal",
      source: "https://www.numbeo.com/cost-of-living/in/Lagos",
      retrieved: RETRIEVED,
    },
    // shelter removed: $15 claim failed verification; Hostelz lists one Lagos hostel at ~$38 (2026-12-20).
    blanket: {
      value: 15.04,
      unit: "USD/item",
      source: "https://www.jumia.com.ng/",
      retrieved: RETRIEVED,
    },
    medicine: {
      value: 8.34,
      unit: "USD/pack",
      source: "https://www.expatistan.com/cost-of-living/lagos",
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
