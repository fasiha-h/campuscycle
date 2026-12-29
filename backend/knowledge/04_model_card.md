Title: Demand model card
Source: CampusCycle project team, backend/app/ml/train.py
URL: https://scikit-learn.org/stable/modules/linear_model.html

## Purpose
The model estimates bicycle rentals for one hour from the date, hour and weather. It is a Linear Regression, chosen because every effect can be explained. It supports learning and planning discussions and is not a live operational forecast.

## Inputs
The inputs are the hour combined with the day type, season, weather group, temperature, humidity, wind speed and months since the start of the data. Feels-like temperature is left out because it carries almost the same information as temperature.

## Avoiding data leakage
Casual and registered rentals are never used as inputs. They add up to the answer, so using them would make the model look perfect while being useless in practice.

## Evaluation method
The data is split by date. The model learns from earlier days and is tested on later days it has never seen. A random split would mix future hours into training and give scores that are too good. The baseline is the past average for the same hour and day type.

## Error scores: MAE, RMSE and R squared
MAE is the average size of the errors, measured in rentals. RMSE is similar but gives large errors more weight, so it is never smaller than MAE. R squared (R2) compares the model with always guessing the average: 1 is perfect and 0 is no better than that guess.

## Limitations
A linear model adds effects together, so it underfits when conditions interact, such as rain during the evening rush. It tends to underestimate the highest peaks. It can calculate values below zero, which we replace with zero. It has no information about events, station capacity, prices or broken bikes. It learned from one city in 2011 and 2012, so it should not be applied to another place without new data.
