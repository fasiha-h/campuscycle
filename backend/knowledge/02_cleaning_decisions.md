Title: Data cleaning decisions
Source: CampusCycle project team, backend/app/data_pipeline.py
URL:

## Quality checks
The training file has 10,886 rows, no missing values and no duplicate timestamps. Some hours are absent from the file, mostly at night, and we did not invent rows for them.

## Humidity faults
Humidity is recorded as zero percent for 22 hours on 10 March 2011. Outdoor air is never completely dry, so these are sensor faults. We replaced them by interpolating between the readings before and after the gap.

## Feels-like temperature fault
On 17 August 2012 the feels-like temperature is stuck at one low value for 24 hours although the real temperature was above 25 degrees at times. We estimated those values from the real temperature using a straight line fitted to the other rows.

## Zero wind speed
Wind speed is zero in 1,313 rows. These may be calm hours or readings too low for the sensor to record. The dataset does not say which, so we kept them and list this as a limitation.

## Outliers
Very high rental counts happen at commuting times and are real demand, not mistakes. We kept them because removing them would hide the peaks an operator most needs to plan for.
