Title: Bike Sharing Demand dataset guide
Source: Kaggle competition page, summarised by the project team
URL: https://www.kaggle.com/c/bike-sharing-demand/data

## What the data covers
The dataset describes hourly bicycle rentals from the Capital Bikeshare programme in Washington, D.C. during 2011 and 2012. Each row is one hour. The training file contains the first 19 days of every month. The competition test file covers day 20 to the end of each month and does not include the number of rentals, so it cannot be used to measure our model.

## Column meanings
Season is a number from 1 to 4: 1 is spring, 2 is summer, 3 is fall and 4 is winter. In this dataset the season called spring actually covers January to March, so its rentals are low because those months are cold. Holiday marks public holidays. Working day is 1 when the day is neither a weekend nor a holiday.

Temp is the temperature in Celsius and atemp is the "feels like" temperature in Celsius. Humidity is relative humidity in percent. Windspeed is the wind speed.

## Weather groups
Weather is a number from 1 to 4. Group 1 is clear or partly cloudy. Group 2 is mist or cloud. Group 3 is light rain, light snow or thunderstorm. Group 4 is heavy rain, ice, snow or fog. Only one hour in the training file belongs to group 4.

## Casual and registered riders
Casual is the number of rentals by users without a registration. Registered is the number of rentals by registered users. Count is the total and always equals casual plus registered. Casual and registered are not used as model inputs, because together they reveal the answer.
