# San Diego Today

A phone-friendly page that answers three questions for any day this week: Is it a beach-chair day? What is there to do? Where can I eat?

It combines a Hillcrest neighborhood guide and a San Diego live jazz guide with live beach weather.

## Put it on your phone

Open the site's link, then:

- **iPhone (Safari):** Share, then Add to Home Screen.
- **Android (Chrome):** Menu, then Add to Home screen.

## Change what it shows

Edit these files on GitHub with the pencil button. The site updates a minute or two after you commit.

| File | What is in it |
| --- | --- |
| `data/places.json` | Places to eat. Set `"favorite": true` to start a place with a heart. |
| `data/events.json` | Events with a date. |
| `data/weekly.json` | Regular nights. `day` 0 is Sunday. `weeks: [2, 4]` means the 2nd and 4th of the month. |
| `data/venues.json` | Map positions, as latitude and longitude. |
| `data/beaches.json` | Beaches to choose from. |

Opening hours use a 24-hour clock, keyed by day, with 0 as Sunday. `"5": [[17, 25]]` is Friday, 5 pm to 1 am. Closing times after midnight go past 24. An empty list means closed. `null` means the hours are not confirmed.

Events do not add themselves. After an update, change `CHECKED` at the top of `app.js` to the date you checked the listings.

## How the beach answer works

Each daylight hour from 9 am starts at 100 points and loses points when it:

- feels colder than your "warm enough" setting (68° to start)
- feels hotter than 88°
- has wind over 10 mph
- has more than 50% cloud
- has a 20% or higher chance of rain

Two good hours in a row (75 or more) is a yes. Two OK hours (50 or more) is a maybe. Some weather warnings force a no. The rules are in `logic.js`.

The page does not track water closures. Check [sdbeachinfo.com](https://www.sdbeachinfo.com) before swimming.

## How "Help me choose" works

It starts with everything still on or open that day, plus the beach, sunset and daytime low tides from the live feeds. Each question is picked to split what is left, and an answer that fits nothing is never shown. Kids' events and public meetings are left out.

"Did you know?" cards come from items marked `"know": true` in `data/weekly.json` or `data/events.json`, free jazz, sunsets and low tides. It can only suggest what is in the data files or the live feeds. The questions are in `logic.js`.

## Data sources

- Forecast and waves: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0, free for non-commercial use)
- Tides and water temperature: NOAA station 9410230, La Jolla
- Weather alerts: National Weather Service
- Map: U.S. Census Bureau, drawn with [Leaflet](https://leafletjs.com/)

## Run it on a computer

    python3 -m http.server
    node test.mjs

The first command serves the page at `http://localhost:8000`. The second checks the data files and the rules.

## Dog mode, location and dog spots

- **Dog mode** (Today, or the first question in Help me choose) shows only places with `"dogs": true` in `data/places.json` and the spots in `data/spots.json`. Event listings are hidden because they rarely state a dog policy. Set `"dogs": true` only when a source says dogs are welcome.
- **Beaches:** `dogs` in `data/beaches.json` is `any` (dog beach), `city` (City of San Diego rules) or `other`. City beaches ban dogs 9 am to 4 pm, or to 6 pm from April through October ([city rules](https://www.sandiego.gov/lifeguards/safety/bchreg)).
- **Location** is read only after you tap "Use my location". The coordinates stay in memory on the phone and are never saved or sent. Only an on/off setting is stored. Distances are straight lines.
- **Dog spot sources:** [City leash-free areas](https://www.sandiego.gov/park-and-recreation/parks/dogs/leashfree), [Fiesta Island](https://sandiego.gov/park-and-recreation/parks/regional/missionbay/fiestaisland), [Coronado](https://coronadovisitorcenter.com/the-place-to-be-outdoors/coronado-dog-beach/).
