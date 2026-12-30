# CampusCycle: smart bicycle demand intelligence

CampusCycle shows how time, weather, holidays and season relate to bicycle rentals. It also estimates demand for a chosen date and answers questions with sources. It uses hourly data from Washington, D.C. for 2011 and 2012.

**Live dashboard:** not deployed yet
**Live API:** not deployed yet

## The problem
Bike-share operators must put enough bicycles in the right place before people need them. Daily averages hide the real pattern: working days and weekends have almost the same average demand, but their busy hours are completely different.

## Features
- KPIs and charts with filters for date, season, weather and day type
- A searchable and sortable table of 10,886 hourly records
- Demand estimates and a simulator that compares two scenarios
- A ride desk where visitors reserve, start and return bikes. It uses a small demo fleet, clearly separated from the Kaggle data
- An assistant that quotes project documents for concepts and calculates exact figures from the data

## Technologies
| Part | Tools |
|---|---|
| Analysis | Python, Pandas, NumPy, Matplotlib, Seaborn |
| Model | Scikit-learn (Linear Regression) |
| Assistant | LangChain, LSA embeddings, FAISS, optional language model through Groq |
| Backend | FastAPI |
| Frontend | React, Recharts, Vite. New files can be JavaScript or TypeScript |
| Delivery | Docker, GitHub, Render |

## How it fits together
```text
Kaggle train.csv -> data_pipeline.py -> bikes_clean.csv -> FastAPI -> React dashboard
                                              |               ^
                                              +-> train.py ---+
knowledge/*.md -> chunks -> embeddings -> FAISS -> /ask ------+
```

## Main findings
1. Working days peak at 08:00 and at 17:00 to 18:00. Days off are busiest from about 12:00 to 16:00.
2. Light rain or snow has 42% fewer rentals per hour than clear weather.
3. Average hourly rentals grew by about 65% from 2011 to 2012.
4. Registered riders make 81% of all rentals.

## Model results
| Method | MAE | RMSE | R² |
|---|---|---|---|
| Baseline (past average) | 95.4 | 137.9 | 0.597 |
| Linear Regression | 74.1 | 99.2 | 0.792 |

Scores are from later dates that the model had not seen. See the [model report](docs/MODEL_REPORT.md).

## Run it on your computer
You need Python 3.12 to 3.14 (we used 3.14.6) and Node.js 22 or newer.

**Backend**
```bash
py -3.14 -m venv venv           # Mac or Linux: python3.14 -m venv venv
source venv/Scripts/activate      # Windows Git Bash. On Mac or Linux: source venv/bin/activate
pip install -r backend/requirements.txt -r backend/requirements-rag.txt -r backend/requirements-dev.txt
cd backend
uvicorn app.main:app --reload
```

**Frontend**, in a second terminal
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. The API documentation is at http://localhost:8000/docs.

**Or use Docker:** `docker compose up --build`

**Tests:** `cd backend && python -m pytest`

To repeat the cleaning step, download `train.csv` from Kaggle into `backend/data/raw/` and run `python -m app.data_pipeline` in `backend`.

## Settings
| Variable | Where | Purpose |
|---|---|---|
| `FRONTEND_URLS` | Backend | Websites allowed to call the API |
| `GROQ_API_KEY` | Backend, optional | Lets a language model write the assistant's answers. Without it, passages are quoted |
| `LLM_MODEL` | Backend, optional | Name of the language model |
| `VITE_API_URL` | Frontend | Address of the API |

## Limitations
- Ride desk stations and bikes are examples. They are kept in memory and reset when the server restarts.
- The data covers days 1 to 19 of each month, in one city, in 2011 and 2012.
- The model underestimates the highest peaks and does not know about events, prices or station capacity.
- Links between weather and demand do not prove cause and effect.

## Data
[Bike Sharing Demand](https://www.kaggle.com/c/bike-sharing-demand) on Kaggle. The competition's rules apply to the data.

## Team
| Member | Work |
|---|---|
| Fasiha | Data cleaning, time analysis, model, prediction, trend and ride APIs, Overview, Time patterns and Predictions pages |
| Ayesha | Weather analysis, RAG assistant, weather and records APIs, frontend shell, Ride desk, Explore, Weather, Assistant and About pages |
