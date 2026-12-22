# City prices and climate sources

## Prices in the game (v0.6, 2026-12-22)

**Source:** World Bank, International Comparison Program (ICP) 2021, price level index (World = 100). Licence: [CC BY 4.0](https://datacatalog.worldbank.org/search/dataset/0066092/international-comparison-program-2021). Retrieved 2026-12-22 from the [World Bank API](https://api.worldbank.org/v2/sources/90/country/USA;JPN;DEU;IND;RUT;NGA/series/1111000;1103000;1105000;9080000/classification/PX.WL/time/YR2021?format=json&per_page=1000).

**Formula:** city price = Berlin base price × (country price level ÷ Germany price level). Rounded to whole dollars from $10 up, one decimal below.

| Country (city) | Restaurants and hotels | Clothing and footwear | Furnishings | Health |
| :--- | ---: | ---: | ---: | ---: |
| United States (New York) | 142.00 | 122.80 | 114.44 | 207.91 |
| Japan (Tokyo) | 147.86 | 134.51 | 135.75 | 97.16 |
| Germany (Berlin) | 149.25 | 129.80 | 123.14 | 117.52 |
| India (Mumbai) | 39.13 | 36.94 | 47.41 | 23.03 |
| Russian Federation (Moscow) | 53.58 | 85.42 | 63.02 | 32.10 |
| Nigeria (Lagos) | 50.19 | 40.84 | 42.90 | 32.90 |

Used for: meals and shelter bed = restaurants and hotels; coat = clothing; blanket = furnishings; medicine = health.

| City | Cheap meal | Good meal | Shelter | Coat | Blanket | Medicine | Day labor |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| New York | 7 → 3.8 | 18 → 11 | 25 → 14 | 60 → 38 | 15 → 9.3 | 12 → 11 | 22 → 12 |
| Tokyo | 5 → 4 | 15 → 12 | 20 → 15 | 50 → 41 | 12 → 11 | 8 → 5 | 18 → 14 |
| Berlin | 4 | 12 | 15 | 40 | 10 | 6 | 14 |
| Mumbai | 1.5 → 1 | 5 → 3.1 | 6 → 3.9 | 15 → 11 | 4 → 3.9 | 2 → 1.2 | 5 → 3.3 |
| Moscow | 4 → 1.4 | 14 → 4.3 | 18 → 5.4 | 45 → 26 | 12 → 5.1 | 7 → 1.6 | 14 → 4.3 |
| Lagos | 1 → 1.3 | 4 | 4 → 5 | 10 → 13 | 3 → 3.5 | 2 → 1.7 | 4 → 5 |

**Still estimates (no source):**
- The six Berlin base prices. They set the money scale.
- `labor`. It is a balance value. It was rescaled so one day of pay buys the same share of a cheap meal plus a bed as before.
- `charity`, `difficulty`, and the money amounts in events (they follow the cheap meal price).

**Limits:**
- The figures are country averages for 2021. They are not city prices, and big cities usually cost more.
- "Health" covers all health care, not only medicine. "Restaurants and hotels" is not the same as a shelter bed.

**Balance check:** 400 bot runs per city and play style, same seeds before and after. Survival, random play: New York 16.8% → 14.8%, Tokyo 20.0% → 21.5%, Berlin 19.3% → 19.3%, Mumbai 67.3% → 69.3%, Moscow 7.3% → 14.0%, Lagos 61.0% → 63.5%. Keep-job play stays at 99.8% or more everywhere (Moscow was 96.8%, now 100%).

---

# Older audit (T17, 2026-12-20): not used for prices

The owner ruled out Numbeo-type data on 2026-12-21. The price rows below (Numbeo, BudgetYourTrip, Expatistan, shop pages) are history only. Do not put them in the game.

Audit of the `CITIES` table in [`src/versions/v0.5/Game.tsx`](../src/versions/v0.5/Game.tsx) (lines 18–27) against publicly citable real-world data.

Retrieved date: **2026-12-20**

## Exchange Rates Used (FX → USD)

| Currency | Rate Used | FX Date | Source |
| :--- | :--- | :--- | :--- |
| USD | 1.0000 USD | — | Base currency |
| JPY → USD | 161.33 JPY = 1 USD | 2026-12-11 (Dec 14, 2026 release) | [Federal Reserve H.10](https://www.federalreserve.gov/releases/h10/current/) |
| EUR → USD | 1 EUR = 1.0790 USD | 2026-12-11 (Dec 14, 2026 release) | [Federal Reserve H.10](https://www.federalreserve.gov/releases/h10/current/) |
| INR → USD | 92.33 INR = 1 USD | 2026-12-11 (Dec 14, 2026 release) | [Federal Reserve H.10](https://www.federalreserve.gov/releases/h10/current/) |
| RUB → USD | 83.4458 RUB = 1 USD | 2026-12-19 / 2026-12-20 | [Bank of Russia Daily FX](https://www.cbr.ru/eng/currency_base/daily/) |
| NGN → USD | 1,396.49 NGN = 1 USD | 2026-12-18 (NFEM midpoint: 1,395.99 buy / 1,396.99 sell) | [Central Bank of Nigeria FX Rates](https://www.cbn.gov.ng/rates/ExchRateByCurrency.html) |

## Benchmark Definitions

- **labor**: Statutory minimum wage converted to one full working day (8 hours for hourly-wage jurisdictions; daily statutory schedule for Mumbai; monthly ÷ 21 working days for Moscow; monthly ÷ 22 working days for Lagos). Gross pay before taxes; informal cash day-labor may differ.
- **mealCheap**: Numbeo `Combo Meal at McDonald's (or Equivalent Fast-Food Meal)`.
- **mealGood**: Numbeo `Meal, Inexpensive Restaurant` (one hot sit-down meal).
- **shelter**: Average price for one night in a shared hostel dorm bed (BudgetYourTrip / Hostelz). Public emergency shelters may be free ($0) for eligible residents.
- **coat**: Standardized retail insulated winter jacket (Uniqlo Ultra Light Down Jacket MRP across US/JP/DE/IN; Sportmaster entry insulated jacket in Moscow).
- **blanket**: Entry-level retail fleece throw blanket (IKEA `THORGUN` / `VITMOSSA` in US/JP/DE/IN; Hoff fleece throw in Moscow; Jumia entry fleece throw in Lagos).
- **medicine**: Expatistan `Cold medicine for 6 days (Tylenol, Frenadol, Coldrex, or equivalent)`.
- **winter**: Official national weather service 1991–2020 coldest-month mean temperature (°C). The game's `0–5` index is a design scale compared qualitatively against the sourced temperature normal.
- **blizzard**: Daily blizzard probability where published by a national meteorological service (exact `0` for snow-free tropical cities; Moscow WMO 27612 January blizzard days ÷ 31). Marked `NO SOURCE` where agencies do not publish a daily blizzard probability.
- **Status tags**: `OK` (current game value within ~20% of sourced value, or consistent qualitative rank for `winter`), `CHANGE` (outside ~20% or misaligned), `NO SOURCE` (no single citable real-world value), `design, not real data` (pure game-design parameter).

---

## New York (`new_york`)

| field | current game value | sourced value | unit | source URL | retrieved date | note |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| labor | 22 | 136.00 | USD/day (8h min wage) | https://dol.ny.gov/minimum-wage-0 | 2026-12-20 | **CHANGE** (-83.8%) — NYC statutory min wage $17.00/hr eff. Jan 1, 2026 ($136/8h day gross). |
| mealCheap | 7 | 15.00 | USD/meal | https://www.numbeo.com/cost-of-living/in/New-York | 2026-12-20 | **CHANGE** (-53.3%) — Numbeo McMeal / fast-food combo average. |
| mealGood | 18 | 26.50 | USD/meal | https://www.numbeo.com/cost-of-living/in/New-York | 2026-12-20 | **CHANGE** (-32.1%) — Numbeo inexpensive restaurant meal average. |
| shelter | 25 | 47.00 | USD/night | https://www.budgetyourtrip.com/hotels/united-states-of-america/new-york-city | 2026-12-20 | **CHANGE** (-46.8%) — BudgetYourTrip NYC hostel dorm average (Hostelz higher at ~$77; municipal shelters free). |
| coat | 60 | 89.90 | USD/item | https://www.uniqlo.com/us/en/ | 2026-12-20 | **CHANGE** (-33.3%) — Uniqlo US Ultra Light Down Jacket regular MRP (PUFFTECH jacket is $59.90). |
| blanket | 15 | 4.99 | USD/item | https://www.ikea.com/us/en/ | 2026-12-20 | **CHANGE** (+200.6%) — IKEA US THORGUN fleece throw (120×160 cm) regular price. |
| medicine | 12 | 20.00 | USD/pack | https://www.expatistan.com/cost-of-living/new-york | 2026-12-20 | **CHANGE** (-40.0%) — Expatistan 6-day OTC cold medicine average. |
| winter | 4 | 1.0 | °C (Jan mean, 1991–2020) | https://www.weather.gov/okx/climate | 2026-12-20 | **OK** — NOAA/NCEI Central Park Jan mean 1.0 °C (33.7 °F), mean daily low -2.3 °C (27.9 °F); matches cold winter rank (game 0–5 is a design scale). |
| blizzard | 0.12 | — | probability/day | https://www.weather.gov/okx/climate | 2026-12-20 | **NO SOURCE** — NOAA/NWS does not publish daily blizzard probabilities. Central Park averages 3.7 snow days in Jan (0.119/day) and ~1 major ≥12" storm every 4–5 years. |
| difficulty | 7 | — | — | — | — | design, not real data |
| charity | 0.8 | — | — | — | — | design, not real data |
| flavor | "High prices and freezing winter nights." | — | — | — | — | design, not real data |
| sky | ["#0c1929", "#1a2a40", "#2c3e50"] | — | — | — | — | design, not real data |

---

## Tokyo (`tokyo`)

| field | current game value | sourced value | unit | source URL | retrieved date | note |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| labor | 18 | 63.47 | USD/day (8h min wage) | https://saiteichingin.mhlw.go.jp/ | 2026-12-20 | **CHANGE** (-71.6%) — MHLW Tokyo min wage ¥1,280/hr eff. Oct 1, 2026 (¥10,240/8h day ÷ 161.33). |
| mealCheap | 5 | 4.96 | USD/meal | https://www.numbeo.com/cost-of-living/in/Tokyo | 2026-12-20 | **OK** (+0.8%) — Numbeo McMeal ¥800 ÷ 161.33. |
| mealGood | 15 | 7.44 | USD/meal | https://www.numbeo.com/cost-of-living/in/Tokyo | 2026-12-20 | **CHANGE** (+101.6%) — Numbeo inexpensive restaurant meal ¥1,200 ÷ 161.33. |
| shelter | 20 | 31.00 | USD/night | https://www.budgetyourtrip.com/hotels/japan/tokyo | 2026-12-20 | **CHANGE** (-35.5%) — BudgetYourTrip Tokyo hostel dorm average. |
| coat | 50 | 49.53 | USD/item | https://www.uniqlo.com/jp/ja/ | 2026-12-20 | **OK** (+0.9%) — Uniqlo JP Ultra Light Down Jacket ¥7,990 ÷ 161.33. |
| blanket | 12 | 3.09 | USD/item | https://www.ikea.com/jp/ja/ | 2026-12-20 | **CHANGE** (+288.3%) — IKEA JP VITMOSSA fleece throw (120×160 cm) ¥499 ÷ 161.33. |
| medicine | 8 | 8.98 | USD/pack | https://www.expatistan.com/cost-of-living/tokyo | 2026-12-20 | **OK** (-10.9%) — Expatistan 6-day OTC cold medicine ¥1,449 ÷ 161.33. |
| winter | 3 | 5.4 | °C (Jan mean, 1991–2020) | https://www.data.jma.go.jp/ | 2026-12-20 | **CHANGE** — JMA WMO 47662 Jan mean 5.4 °C, mean daily low 1.2 °C (rarely below freezing); game's 3 ("Harsh") overstates Tokyo winter relative to NYC/Berlin (4). |
| blizzard | 0.04 | — | probability/day | https://www.data.jma.go.jp/ | 2026-12-20 | **NO SOURCE** — JMA does not publish a daily blizzard probability. Tokyo averages 2.8 snow-observed days in Jan (1.4 days with ≥1 cm snow depth). |
| difficulty | 6 | — | — | — | — | design, not real data |
| charity | 0.6 | — | — | — | — | design, not real data |
| flavor | "Bright streets, quiet crowds. Nobody notices you." | — | — | — | — | design, not real data |
| sky | ["#1a0a2e", "#2d1b4e", "#1a1a3e"] | — | — | — | — | design, not real data |

---

## Berlin (`berlin`)

| field | current game value | sourced value | unit | source URL | retrieved date | note |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| labor | 14 | 119.98 | USD/day (8h min wage) | https://www.mindestlohn-kommission.de/ | 2026-12-20 | **CHANGE** (-88.3%) — German statutory Mindestlohn €13.90/hr eff. Jan 1, 2026 (€111.20/8h day × 1.0790). |
| mealCheap | 4 | 14.02 | USD/meal | https://www.numbeo.com/cost-of-living/in/Berlin | 2026-12-20 | **CHANGE** (-71.5%) — Numbeo McMeal €12.99 × 1.0790. |
| mealGood | 12 | 16.19 | USD/meal | https://www.numbeo.com/cost-of-living/in/Berlin | 2026-12-20 | **CHANGE** (-25.9%) — Numbeo inexpensive restaurant meal €15.00 × 1.0790. |
| shelter | 15 | 25.00 | USD/night | https://www.budgetyourtrip.com/hotels/germany/berlin | 2026-12-20 | **CHANGE** (-40.0%) — BudgetYourTrip Berlin hostel dorm average. |
| coat | 40 | 86.21 | USD/item | https://www.uniqlo.com/de/de/ | 2026-12-20 | **CHANGE** (-53.6%) — Uniqlo DE Ultra Light Down Jacket €79.90 × 1.0790. |
| blanket | 10 | 2.16 | USD/item | https://www.ikea.com/de/de/ | 2026-12-20 | **CHANGE** (+363.0%) — IKEA DE VITMOSSA fleece throw (120×160 cm) €2.00 × 1.0790. |
| medicine | 6 | 9.71 | USD/pack | https://www.expatistan.com/cost-of-living/berlin | 2026-12-20 | **CHANGE** (-38.2%) — Expatistan 6-day OTC cold medicine €9.00 × 1.0790. |
| winter | 4 | 1.2 | °C (Jan mean, 1991–2020) | https://www.dwd.de/ | 2026-12-20 | **OK** — DWD Berlin-Tempelhof Jan mean 1.2 °C, mean daily low -1.4 °C (~17 frost days/Jan); matches NYC's rank (4). |
| blizzard | 0.1 | — | probability/day | https://www.dwd.de/ | 2026-12-20 | **NO SOURCE** — DWD does not publish a daily blizzard probability. Berlin-Tempelhof averages ~23 snow-cover days per winter season (Nov–Mar). |
| difficulty | 5 | — | — | — | — | design, not real data |
| charity | 0.85 | — | — | — | — | design, not real data |
| flavor | "Cold wind, fair prices, and strong local charity." | — | — | — | — | design, not real data |
| sky | ["#1c1c24", "#2a2a38", "#3a3a48"] | — | — | — | — | design, not real data |

---

## Mumbai (`mumbai`)

| field | current game value | sourced value | unit | source URL | retrieved date | note |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| labor | 5 | 5.90 | USD/day (min wage) | https://mahakamgar.maharashtra.gov.in/ | 2026-12-20 | **OK** (-15.3%) — Maharashtra Zone I (Mumbai) unskilled Shops & Establishments daily min wage ₹544.42 (Jul–Dec 2026) ÷ 92.33. |
| mealCheap | 1.5 | 3.79 | USD/meal | https://www.numbeo.com/cost-of-living/in/Mumbai | 2026-12-20 | **CHANGE** (-60.4%) — Numbeo McMeal ₹350 ÷ 92.33 (local street snacks cost less, but lack standardized index). |
| mealGood | 5 | 5.42 | USD/meal | https://www.numbeo.com/cost-of-living/in/Mumbai | 2026-12-20 | **OK** (-7.7%) — Numbeo inexpensive restaurant meal ₹500 ÷ 92.33. |
| shelter | 6 | 9.00 | USD/night | https://www.budgetyourtrip.com/hotels/india/mumbai | 2026-12-20 | **CHANGE** (-33.3%) — BudgetYourTrip Mumbai hostel dorm average. |
| coat | 15 | 75.71 | USD/item | https://www.uniqlo.com/in/en/ | 2026-12-20 | **CHANGE** (-80.2%) — Uniqlo IN Ultra Light Down Jacket ₹6,990 ÷ 92.33 (note: entry Decathlon India synthetic puffer starts at ₹1,999 = $21.65). |
| blanket | 4 | 2.48 | USD/item | https://www.ikea.com/in/en/ | 2026-12-20 | **CHANGE** (+61.3%) — IKEA IN VITMOSSA fleece throw (120×160 cm) ₹229 ÷ 92.33. |
| medicine | 2 | 1.39 | USD/pack | https://www.expatistan.com/cost-of-living/mumbai | 2026-12-20 | **CHANGE** (+43.9%) — Expatistan 6-day OTC cold medicine ₹128 ÷ 92.33. |
| winter | 1 | 24.9 | °C (Jan mean, 1991–2020) | https://mausam.imd.gov.in/ | 2026-12-20 | **CHANGE** — IMD Mumbai (Colaba) Jan mean 24.9 °C, mean daily min 19.4 °C (Santacruz 16.9 °C); tropical warm like Lagos (24.9 °C, rated 0). |
| blizzard | 0 | 0 | probability/day | https://mausam.imd.gov.in/ | 2026-12-20 | **OK** — Tropical coastal climate; snow/blizzards never occur (all-time record low 7.4 °C). |
| difficulty | 4 | — | — | — | — | design, not real data |
| charity | 0.8 | — | — | — | — | design, not real data |
| flavor | "Mild nights, low pay, and tough streets." | — | — | — | — | design, not real data |
| sky | ["#2e1a0a", "#4a2a10", "#3a2a1a"] | — | — | — | — | design, not real data |

---

## Moscow (`moscow`)

| field | current game value | sourced value | unit | source URL | retrieved date | note |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| labor | 14 | 22.67 | USD/day (min wage) | https://www.consultant.ru/ | 2026-12-20 | **CHANGE** (-38.2%) — Moscow regional min wage ₽39,730/mo eff. Jan 1, 2026 (Tripartite Agreement No. 77-1783); ₽39,730 ÷ 21 working days = ₽1,891.90/day ÷ 83.4458. |
| mealCheap | 4 | 7.19 | USD/meal | https://www.numbeo.com/cost-of-living/in/Moscow | 2026-12-20 | **CHANGE** (-44.4%) — Numbeo McMeal ₽600 ÷ 83.4458. |
| mealGood | 14 | 11.98 | USD/meal | https://www.numbeo.com/cost-of-living/in/Moscow | 2026-12-20 | **OK** (+16.9%) — Numbeo inexpensive restaurant meal ₽1,000 ÷ 83.4458. |
| shelter | 18 | — | USD/night | https://sutochno.ru/ | 2026-12-20 | **NO SOURCE** — No single published dorm-bed average; Sutochno.ru / Trip.com budget dorms range ₽900–₽1,500/night ($10.79–$17.98), while BudgetYourTrip's $45 (₽3,718) combines hotels and hostels. |
| coat | 45 | 39.53 | USD/item | https://www.sportmaster.ru/ | 2026-12-20 | **OK** (+13.8%) — Sportmaster entry men's insulated winter jacket (Demix) ₽3,299 ÷ 83.4458 (mid-market Outventure from ₽7,999 = $95.86). |
| blanket | 12 | 8.86 | USD/item | https://hoff.ru/catalog/tovary_dlya_doma/tekstil/pledy/fleece/ | 2026-12-20 | **CHANGE** (+35.4%) — Hoff fleece throw F450204 (130×170 cm) ₽739 ÷ 83.4458. |
| medicine | 7 | 8.84 | USD/pack | https://www.expatistan.com/cost-of-living/moscow | 2026-12-20 | **CHANGE** (-20.8%) — Expatistan 6-day OTC cold medicine ₽738 ÷ 83.4458 (borderline just outside 20%). |
| winter | 5 | -6.2 | °C (Jan mean, 1991–2020) | http://www.pogodaiklimat.ru/climate/27612.htm | 2026-12-20 | **OK** — WMO 27612 (VDNH) Jan mean -6.2 °C, mean daily low -8.7 °C; coldest city in table (5/5). |
| blizzard | 0.22 | 0.097 | probability/day (Jan) | http://www.pogodaiklimat.ru/climate/27612.htm | 2026-12-20 | **CHANGE** (+126.8%) — WMO 27612 climate table lists 3 average blizzard (*метель*) days in January (3 ÷ 31 = 0.097/day). |
| difficulty | 8 | — | — | — | — | design, not real data |
| charity | 0.5 | — | — | — | — | design, not real data |
| flavor | "Deadly cold. Find warmth or shelter fast." | — | — | — | — | design, not real data |
| sky | ["#0a1220", "#152238", "#1a2a44"] | — | — | — | — | design, not real data |

---

## Lagos (`lagos`)

| field | current game value | sourced value | unit | source URL | retrieved date | note |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| labor | 4 | 2.28 | USD/day (min wage) | https://placng.org/ | 2026-12-20 | **CHANGE** (+75.4%) — Nigeria National Minimum Wage (Amendment) Act 2024 ₦70,000/mo ÷ 22 working days = ₦3,181.82/day ÷ 1,396.49 (firms <25 staff & casual labor exempt; informal day labor ~₦3,000–₦7,000/day). |
| mealCheap | 1 | 5.16 | USD/meal | https://www.numbeo.com/cost-of-living/in/Lagos | 2026-12-20 | **CHANGE** (-80.6%) — Numbeo McMeal ₦7,199.40 ÷ 1,396.49 (in Lagos, branded fast-food combos cost more than local inexpensive restaurants). |
| mealGood | 4 | 3.82 | USD/meal | https://www.numbeo.com/cost-of-living/in/Lagos | 2026-12-20 | **OK** (+4.7%) — Numbeo inexpensive restaurant meal ₦5,337.03 ÷ 1,396.49. |
| shelter | 4 | 15.00 | USD/night | https://www.hostelz.com/ | 2026-12-20 | **CHANGE** (-73.3%) — Hostelz Nigeria/Lagos hostel dorm average (range $13–$38; sparse backpacker hostel supply). |
| coat | 10 | — | USD/item | — | 2026-12-20 | **NO SOURCE** — Winter coats are not a standard local retail category in tropical Lagos (coldest mean min 21.7 °C); basic hoodies on Jumia Nigeria start around ₦11,200 ($8.02). |
| blanket | 3 | 15.04 | USD/item | https://www.jumia.com.ng/ | 2026-12-20 | **CHANGE** (-80.1%) — Jumia Nigeria entry soft microfiber/fleece bed throw blanket ₦21,000 ÷ 1,396.49. |
| medicine | 2 | 8.34 | USD/pack | https://www.expatistan.com/cost-of-living/lagos | 2026-12-20 | **CHANGE** (-76.0%) — Expatistan 6-day OTC cold medicine ₦11,647 ÷ 1,396.49. |
| winter | 0 | 24.9 | °C (Aug mean, coldest mo) | https://worldweather.wmo.int/ | 2026-12-20 | **OK** — WMO/NiMet Lagos coldest month (August) mean daily min 21.7 °C, max 28.1 °C (mean 24.9 °C); no winter cold (0). |
| blizzard | 0 | 0 | probability/day | https://worldweather.wmo.int/ | 2026-12-20 | **OK** — Tropical coastal climate; snow/blizzards climatologically impossible. |
| difficulty | 3 | — | — | — | — | design, not real data |
| charity | 0.6 | — | — | — | — | design, not real data |
| flavor | "No winter cold, but cash is tight." | — | — | — | — | design, not real data |
| sky | ["#1a2e0a", "#2a4a1a", "#2a3a1a"] | — | — | — | — | design, not real data |

---

## Verification (2026-12-20, cross-checked by Claude Sonnet)

**Status: draft. Do not wire into the game until the user approves.**

Confirmed against live sources: all 5 FX rates; NY, Berlin labor (primary); Tokyo, Mumbai, Moscow labor (secondary sources); NY mealCheap; Tokyo mealGood; Mumbai mealCheap; Moscow Jan mean temp.

Failed and fixed in `src/data/cities.js`:
- NY blanket (IKEA THORGUN $4.99): not found on IKEA US. Nearest item was VITMOSSA at $2.99. **Removed.**
- Moscow blizzard: the source shows 4 January blizzard days, not 3. **Corrected to 4/31 = 0.129.**
- Lagos shelter ($15): Hostelz lists one hostel at ~$38. **Removed.**

Weak:
- Berlin shelter: the cited URL returns a 404. BudgetYourTrip's trip-cost page shows $26.
- Lagos labor: the small-employer exemption threshold is disputed (25 vs 10 staff).
- Some citations are homepages and can't be reproduced.

Unchecked, so treat as unverified: coat, medicine, the other shelter and blanket rows, mealGood (except Tokyo), and winter labels.

Methodology warning: `labor` is benchmarked against the statutory minimum wage. That is not what a homeless newcomer with no papers earns in casual day labor, especially in Lagos, Mumbai and Moscow. The CHANGE flags on `labor` should not drive automatic rewrites. Also, the working-day divisors are inconsistent: 21 days for Moscow and 22 for Lagos.

## Decision (2026-12-20): pay stays a game balance value

The user decided that `labor` (daily pay) is a **game balance value, not real-world data**. Treat it like `difficulty` and `charity` (design). The statutory-wage rows above are kept only for reference and must not be applied to the game. The Terms page already says money figures are simplified game values.
