# API guide

**Live API:** not deployed yet

Interactive documentation is at `/docs`, for example http://localhost:8000/docs.

## Filters
All endpoints in the first table accept these optional filters: `start` and `end` (dates such as `2012-06-01`), `season` (1 to 4), `weather` (1 to 4) and `workingday` (0 or 1).

| Method and path | Returns |
|---|---|
| GET `/kpis` | Totals, averages, peak hour, date coverage |
| GET `/trends/hourly` | Average rentals by hour and day type |
| GET `/trends/weekday` | Average rentals by weekday and rider type |
| GET `/trends/monthly` | Average rentals by month |
| GET `/trends/heatmap` | Average rentals by weekday and hour |
| GET `/weather/conditions`, `/seasons`, `/temperature`, `/humidity`, `/wind` | Average rentals for each group. The paths after the first also begin with `/weather` |
| GET `/weather/correlation` | Correlation of each reading with rentals |
| GET `/records` | Table rows. Also accepts `search`, `sort`, `descending`, `page`, `size` |

## Other endpoints
| Method and path | Returns |
|---|---|
| GET `/health` | Status and number of records |
| GET `/model/metrics` | Test scores and baseline |
| POST `/predict` | Estimate for one hour |
| POST `/simulate` | Two scenarios compared over 24 hours |
| POST `/ask` | Assistant answer with sources |

## Ride desk (demo fleet, not Kaggle data)
| Method and path | Returns |
|---|---|
| GET `/stations` | Bikes and docks at each station |
| POST `/rides` | Reserves a bike. Body: `{"station": "gate"}` |
| GET `/rides/{id}` | Current state of a ride |
| POST `/rides/{id}/start` or `/cancel` | Starts or cancels a reservation |
| POST `/rides/{id}/return` | Ends the ride. Body: `{"station": "library"}` |

## Examples
```bash
curl "http://localhost:8000/kpis?season=3&workingday=1"

curl -X POST http://localhost:8000/predict -H "Content-Type: application/json" \
  -d '{"day":"2012-06-13","hour":17,"weather":1,"temp":26,"humidity":50,"windspeed":10,"holiday":false}'

curl -X POST http://localhost:8000/ask -H "Content-Type: application/json" \
  -d '{"question":"What is rebalancing?"}'
```
