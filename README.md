# ShopSmart AI - E-Commerce Platform & AI Customer Support

ShopSmart AI is a full-stack e-commerce solution featuring:
- **Django REST Backend**: Authentication (JWT), Product Catalog, Orders, and Return Management.
- **FastAPI AI Microservice**: LangGraph RAG pipeline over store policies with live order tracking tools powered by Groq LLM.
- **React Frontend**: Modern customer storefront with an integrated floating AI Customer Support assistant.

---

## System Architecture & Default Ports

| Component | Framework / Tech | Default URL |
|---|---|---|
| **Backend** | Django 6 / Django REST Framework / SimpleJWT | `http://localhost:8000` |
| **AI Service** | FastAPI / LangGraph / ChatGroq / psycopg | `http://localhost:8001` |
| **Frontend** | React / Tailwind CSS / Lucide Icons | `http://localhost:3000` |
| **Database** | PostgreSQL with pgvector extension | `localhost:5432` |

---

## Prerequisites

- **Python**: 3.11+
- **Node.js**: 18+ & **npm**
- **PostgreSQL**: 15+ (with `vector` extension support)
- **Groq API Key**: Obtainable from Groq Console

---

## 1. Environment Configuration

Create a `.env` file in the root directory (`/shopsmart AI/.env`):

```env
# PostgreSQL Configuration
DB_NAME=shopsmart_db
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_HOST=127.0.0.1
DB_PORT=5432
DATABASE_URL=postgresql://postgres:your_postgres_password@127.0.0.1:5432/shopsmart_db

# Django Configuration
SECRET_KEY=django-insecure-your-secret-key-here
DEBUG=True

# AI Microservice Configuration
GROQ_API_KEY=gsk_your_groq_api_key_here
GROQ_MODEL=llama-3.3-70b-versatile
DJANGO_URL=http://localhost:8000

# Frontend Configuration
REACT_APP_AI_SERVICE_URL=http://localhost:8001
REACT_APP_BACKEND_URL=http://localhost:8000
```

---

## 2. Backend Setup (Django)

1. Navigate to the backend folder:
   ```bash
   cd backend
   ```

2. Create and activate a Python virtual environment:
   ```bash
   python3 -m venv venv
   source venv/bin/activate   # On Windows: venv\Scripts\activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Apply database migrations:
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   ```

5. Create an administrative superuser:
   ```bash
   python manage.py createsuperuser
   ```

6. Start the Django development server:
   ```bash
   python manage.py runserver 8000
   ```
   *API docs will be available at `http://localhost:8000/api/schema/swagger-ui/`.*

---

## 3. AI Service Setup (FastAPI & LangGraph)

1. Open a new terminal and navigate to the AI service folder:
   ```bash
   cd ai-service
   ```

2. Activate the virtual environment (or create a dedicated one):
   ```bash
   source venv/bin/activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   # Ensure pypdf is installed for policy document ingestion:
   pip install pypdf
   ```

4. Launch the AI service on port **8001**:
   ```bash
   # Run from the ai-service directory:
   uvicorn app.main:app --reload --port 8001
   ```

5. Verify or trigger policy ingestion:
   ```bash
   curl -X POST http://localhost:8001/api/ingest-pdf
   ```

---

## 4. Frontend Setup (React)

1. Open a third terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   # or: cd frontend/shopsmart
   ```

2. Install Node packages:
   ```bash
   npm install
   ```

3. Start the React development server:
   ```bash
   npm start
   ```
   *The app opens automatically at `http://localhost:3000`.*

---

## 5. Testing the AI Support Assistant

1. Click the **Customer Support** floating chat bubble in the bottom right corner of the storefront.
2. **Policy Questions (Guest or Logged In)**:
   - *"What is your return policy?"*
   - *"How many days do I have to return an item?"*
   - *"What is the cancellation policy?"*
3. **Order Tracking (Authentication Required)**:
   - While logged in, ask: *"Track my orders"* or *"Where is order #2?"*
   - The AI will query the Django backend (`/api/orders/`) using your session JWT and return status, items, and total amount.

---

## Troubleshooting

- **`ImportError: attempted relative import with no known parent package`**:
  Make sure you run `uvicorn app.main:app --reload --port 8001` from the `ai-service/` root directory, not from inside `ai-service/app/`.
- **CORS Errors**:
  Confirm `CORS_ALLOWED_ORIGINS` in `backend/backend/settings.py` contains your frontend port (`http://localhost:3000`).
- **`422 Unprocessable Entity` on `/api/chat`**:
  Verify the request payload format matches `{"messages": "Your query", "customer_token": "..."}`.
- **Database Extension**:
  If vector search fails, verify pgvector is enabled in PostgreSQL:
  ```sql
  CREATE EXTENSION IF NOT EXISTS vector;
  ```
