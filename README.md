# Business Starter

AI-powered business research application that generates comprehensive research reports for business ideas.

## Project Structure

```
business-starter/
├── backend/           # FastAPI backend
│   ├── api/          # API routes
│   ├── services/    # Business logic (auth, research, web search)
│   ├── schemas/     # Pydantic models
│   ├── main.py      # FastAPI application
│   └── requirements.txt
└── frontend/         # Vite React frontend
    ├── src/
    │   ├── components/  # React components
    │   ├── App.tsx
    │   └── main.tsx
    └── package.json
```

## Setup

### Backend Setup

1. Navigate to the backend directory:
```bash
cd business-starter/backend
```

2. Create a `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

3. Configure the environment variables:
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_PUBLISHABLE_KEY`: Your Supabase publishable key
- `GROQ_API_KEY`: Your Groq API key
- `GROQ_MODEL`: Model to use (default: llama-3.3-70b-versatile)

4. Install dependencies and run:
```bash
pip install -r requirements.txt
uvicorn main:app --reload
```

The backend will run on http://localhost:8000

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd business-starter/frontend
```

2. Create a `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

3. Configure the environment variables:
- `VITE_SUPABASE_URL`: Your Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY`: Your Supabase publishable key

4. Install dependencies and run:
```bash
npm install
npm run dev
```

The frontend will run on http://localhost:5173

## Features

- **Supabase Authentication**: Sign up/sign in with email and password
- **Market Size Research**: AI-powered market size analysis
- **Requirements Research**: Business requirements and cost analysis
- **TAM/SAM/SOM Analysis**: Detailed market segmentation
- **Full Research Report**: Comprehensive business research

## How It Works

1. User enters a business idea
2. Backend makes 3 separate AI calls (using Groq SDK):
   - Market size research
   - Requirements and prices research
   - TAM data research
3. Results are displayed on the frontend

## API Endpoints

- `GET /health` - Health check
- `POST /api/research` - Start research
- `GET /api/research/status` - Research service status
