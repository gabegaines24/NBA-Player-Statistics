# NBA Player Statistics ML Pipeline

Machine learning pipeline for predicting NBA player performance with a React frontend and FastAPI backend.

## Features

- **Data Collection**: Automatic NBA API data collection
- **Data Preprocessing**: Cleaning, outlier detection, feature engineering
- **Machine Learning**: Multiple model types (Random Forest, Gradient Boosting, Linear, Ridge)
- **Hyperparameter Tuning**: Automatic optimization with GridSearchCV/RandomizedSearchCV
- **REST API**: FastAPI endpoints for training and predictions
- **Modern Frontend**: React + TypeScript + shadcn/ui for visualization
- **User-Friendly**: Clean UI designed for non-technical users

## Project Structure

```
NBA-Player-Statistics/
├── backend/                    # Python FastAPI backend
│   ├── api.py                  # FastAPI application
│   ├── main.py                 # Command-line pipeline
│   ├── requirements.txt        # Python dependencies
│   ├── src/
│   │   ├── data_collection/    # NBA API data collection
│   │   ├── preprocessing/      # Data cleaning & feature engineering
│   │   ├── models/             # ML models with hyperparameter tuning
│   │   └── schemas/            # Pydantic validation schemas
│   ├── data/                   # Data storage
│   └── models/                 # Trained model storage
├── frontend/                   # React TypeScript frontend
│   ├── src/
│   │   ├── components/         # UI components
│   │   ├── lib/                # API client and utilities
│   │   ├── hooks/              # React hooks
│   │   └── types/              # TypeScript types
│   └── package.json
└── README.md
```

## Quick Start

### Backend

```bash
cd backend
pip install -r requirements.txt
python3 api.py
```

The API will be available at `http://localhost:8000`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at `http://localhost:5173`

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/train` | POST | Train a model |
| `/train/tuning` | POST | Train with hyperparameter tuning |
| `/predict` | POST | Make predictions |
| `/models` | GET | List saved models |
| `/health` | GET | Health check |

## Model Types

- **Random Forest**: Best all-around, good accuracy and speed
- **Gradient Boosting**: Highest accuracy, slower training
- **Linear Regression**: Fast, simple relationships
- **Ridge Regression**: Linear with regularization

## Documentation

- [API Documentation](backend/API_DOCUMENTATION.md) - Complete API reference
- [Interactive API Docs](http://localhost:8000/docs) - Swagger UI (when server is running)

## Requirements

### Backend
- Python 3.8+
- pandas, numpy, scikit-learn
- nba-api
- fastapi, uvicorn
- pydantic

### Frontend
- Node.js 18+
- React 18
- TypeScript

## License

MIT
