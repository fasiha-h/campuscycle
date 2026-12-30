# Model report

**Author:** Fasiha. **Code:** `backend/app/ml/`

## Task
Estimate the number of bicycle rentals in one hour from the date, hour and weather.

## Method
1. **Inputs:** hour joined with day type, season, weather group, temperature, humidity, wind speed, and months since January 2011.
2. **Left out:** `casual` and `registered` add up to the answer, so using them would be data leakage. `atemp` repeats `temp` (correlation 0.99).
3. **Split by date:** the oldest 60% of days train the model, the next 20% choose between two versions, and the last 20% test the final choice. A random split would let the model learn from the future.
4. **Baseline:** the past average for the same hour and day type.

## Choosing the version (validation days)
| Version | MAE | RMSE | R² |
|---|---|---|---|
| Linear Regression (chosen) | 89.3 | 115.7 | 0.713 |
| Linear Regression on log(rentals + 1) | 90.7 | 152.3 | 0.502 |

## Final result (test days: 4 August to 19 December 2012)
| Method | MAE | RMSE | R² |
|---|---|---|---|
| Baseline | 95.4 | 137.9 | 0.597 |
| **Linear Regression** | **74.1** | **99.2** | **0.792** |

RMSE is 28% lower than the baseline.

**An honest note.** After choosing, we also scored the log version on the test days. It did better there: MAE 44.1, RMSE 68.7, R² 0.900. We did not switch, because choosing a model by its test score would make the test score unreliable. The two periods disagree, so the choice between the versions is uncertain. More data, or validation over several time periods, would settle it.

## Where the model fails
- **It underestimates the peaks.** On the test days it predicts lower averages than the real ones at 08:00 and at 17:00 to 18:00.
- **It overestimates quiet hours.** Effects are added together, so good weather adds the same number of rentals at 4 am as at 5 pm.
- **It can go below zero.** These values are replaced with 0.
- **Growth is a straight line.** Predictions are limited to 2011 and 2012 because the trend is not reliable afterwards.

After testing, the saved model is trained again on all rows. The scores above were measured before that step.

## Reproduce it
```bash
cd backend
python -m app.data_pipeline
python -m app.ml.train
```
