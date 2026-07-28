# AI CRM - Intelligent Customer Relationship Management

A modern, production-ready AI-powered CRM web application built with React, TypeScript, Express, PostgreSQL, and Google Gemini AI.

## ✨ Features

### 🔐 Authentication
- User registration and login with JWT authentication
- Protected routes
- User profile management
- Password change functionality

### 📊 Dashboard
- Total customers, active opportunities, revenue pipeline stats
- Tasks due today with quick access
- Recent conversations timeline
- AI insights panel
- **Charts**: Monthly revenue (area chart), Customer growth (bar chart), Deal status (pie chart), Sentiment distribution (donut chart + progress bars)

### 👥 Customer Management
- Create, edit, delete customers with full CRUD
- Search and filter with pagination
- Detailed customer profile page
- Company information, contact details, notes, and tags
- Quick stats overview per customer

### 💬 Conversation Management
- Add email, call, meeting, or chat conversations
- Beautiful timeline view
- Filter by conversation type
- Expand/collapse to view full content
- Quick AI action buttons on each conversation

### 🤖 AI Features (Powered by Google Gemini 2.5 Flash)

1. **AI Conversation Summary** - Generate concise summaries with key topics and action items
2. **AI Follow-up Email** - Professional, editable follow-up email drafts
3. **Customer Sentiment Analysis** - Positive/Neutral/Negative with confidence score + explanation
4. **Sales Opportunity Prediction** - Deal closing probability with reasoning, risks, strengths
5. **AI Next Best Action** - Smart next-step suggestions with priority levels
6. **Customer Profile Summary** - Comprehensive customer overview with health score & tier classification
7. **Run All AI Analysis** - One-click comprehensive customer analysis

### 📈 Opportunity Pipeline (Kanban)
- Drag-and-drop Kanban board with 6 stages:
  - Lead → Qualified → Proposal → Negotiation → Won / Lost
- Deal value, probability, expected close date
- Stage totals with value counter
- AI deal prediction per opportunity

### ✅ Tasks
- Create follow-up tasks with priorities (Low/Medium/High)
- Assign due dates
- Mark complete with one click
- Filter by status (All/Pending/In Progress/Completed)
- Dashboard reminders for today's tasks

---

## 🛠️ Tech Stack

| Layer | Technologies |
|-------|-------------|
| **Frontend** | React 18 + TypeScript + Vite |
| **Styling** | Tailwind CSS 3 (custom theme) |
| **State / Data** | TanStack React Query + Zustand |
| **Routing** | React Router v6 |
| **Forms** | React Hook Form + Zod validation |
| **Charts** | Recharts (Area, Bar, Pie charts) |
| **UI Components** | Custom components + Sonner toasts + Lucide icons |
| **Backend** | Node.js + Express.js (TypeScript) |
| **Database** | PostgreSQL via Prisma ORM |
| **Auth** | JWT (JSON Web Tokens) + bcryptjs |
| **Validation** | Zod (frontend & backend) |
| **AI** | Google Gemini API (@google/generative-ai) |
| **Security** | Helmet, CORS, input validation, error handling |
| **Logging** | Morgan (HTTP logs) |
| **Code Quality** | ESLint + Prettier (frontend & backend) |

---

## 📁 Project Structure

```
ai-crm/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # Database models
│   │   └── seed.ts              # Sample data seeder
│   ├── src/
│   │   ├── config/
│   │   │   └── prisma.ts        # Prisma client init
│   │   ├── controllers/         # Route handlers
│   │   │   ├── authController.ts
│   │   │   ├── customerController.ts
│   │   │   ├── conversationController.ts
│   │   │   ├── opportunityController.ts
│   │   │   ├── taskController.ts
│   │   │   ├── aiController.ts
│   │   │   └── dashboardController.ts
│   │   ├── middleware/
│   │   │   ├── authMiddleware.ts  # JWT protect + authorize
│   │   │   └── errorMiddleware.ts # AppError + global error handler
│   │   ├── routes/              # API route definitions
│   │   ├── services/
│   │   │   └── aiService.ts     # Gemini AI service (all 6 functions)
│   │   └── server.ts            # Express app entrypoint
│   ├── .env
│   ├── package.json
│   └── tsconfig.json
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   └── ui/              # Reusable components
    │   │       ├── Layout.tsx   # Sidebar + Header + AppLayout
    │   │       ├── Avatar.tsx
    │   │       ├── Badge.tsx    # Stage/Sentiment/Priority/Status badges
    │   │       ├── Modal.tsx    # Modal + ConfirmDialog
    │   │       └── index.tsx    # LoadingScreen, StatCard, EmptyState, etc.
    │   ├── hooks/
    │   │   └── useApi.ts        # React Query hooks (all CRUD + AI)
    │   ├── lib/
    │   │   ├── api.ts           # Axios instance (JWT interceptor)
    │   │   └── utils.ts         # cn(), formatCurrency, dates, etc.
    │   ├── pages/
    │   │   ├── LoginPage.tsx
    │   │   ├── RegisterPage.tsx
    │   │   ├── DashboardPage.tsx
    │   │   ├── CustomersPage.tsx
    │   │   ├── CustomerDetailPage.tsx
    │   │   ├── PipelinePage.tsx
    │   │   ├── TasksPage.tsx
    │   │   └── ConversationsPage.tsx
    │   ├── store/
    │   │   └── authStore.ts     # Zustand auth store
    │   ├── types/
    │   │   └── index.ts         # All TypeScript types
    │   ├── index.css            # Tailwind + custom utilities
    │   ├── App.tsx              # Routes + ProtectedRoute
    │   └── main.tsx             # React entry
    ├── index.html
    ├── tailwind.config.js       # Custom theme colors/shadows/animations
    ├── postcss.config.js
    ├── vite.config.ts
    ├── tsconfig.json
    ├── package.json
    └── .env
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18 (LTS recommended)
- **PostgreSQL** ≥ 14 (local or Docker)
- **Google Gemini API Key** (free tier available: https://makersuite.google.com/app/apikey)

---

### 1. Database Setup

Install and run PostgreSQL locally, or use Docker:

```bash
docker run -d \
  --name ai-crm-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=ai_crm \
  -p 5432:5432 \
  postgres:16
```

---

### 2. Backend Setup

```bash
# Navigate to backend
cd backend

# Install dependencies
npm install

# Configure environment
# Edit .env and set:
#   DATABASE_URL (PostgreSQL connection)
#   JWT_SECRET (random secure string)
#   GEMINI_API_KEY (your Google Gemini key)

# Generate Prisma client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# Seed the database with sample data (optional but recommended)
npm run prisma:seed

# Start dev server (runs on http://localhost:5000)
npm run dev
```

#### Backend .env Reference

```env
# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ai_crm?schema=public"

# JWT
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
JWT_EXPIRES_IN="7d"

# Server
PORT=5000
NODE_ENV="development"
CORS_ORIGIN="http://localhost:5173"

# Google Gemini
GEMINI_API_KEY="your-gemini-api-key-here"
GEMINI_MODEL="gemini-2.5-flash"
```

---

### 3. Frontend Setup

```bash
# Navigate to frontend (new terminal)
cd frontend

# Install dependencies
npm install

# Verify .env points to backend API
# VITE_API_BASE_URL=http://localhost:5000/api

# Start dev server (runs on http://localhost:5173)
npm run dev
```

---

### 4. Demo Credentials (after seeding)

```
Email:    demo@aicrm.com
Password: password123
```

Seed data includes:
- 6 customers with various companies (TechCorp, RetailCo, StartupXYZ, etc.)
- 8 opportunities across all pipeline stages (including $200K won deal)
- 6 tasks (3 due today!)
- 6 conversations with summaries & sentiment already analyzed

---

## 📡 REST API Reference

All API endpoints are under `/api` prefix. Protected endpoints require `Authorization: Bearer <token>`.

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user (name, email, password) |
| POST | `/api/auth/login` | Login & get JWT token |
| GET  | `/api/auth/me` | Get current user profile |
| PUT  | `/api/auth/profile` | Update profile |
| PUT  | `/api/auth/change-password` | Change password |

### Customers
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/customers` | List customers (pagination, search, tags) |
| GET    | `/api/customers/:id` | Customer details + related data |
| POST   | `/api/customers` | Create customer |
| PUT    | `/api/customers/:id` | Update customer |
| DELETE | `/api/customers/:id` | Delete customer (cascade) |

### Conversations
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/conversations` | List (filter by customerId) |
| GET    | `/api/conversations/:id` | Get by ID |
| POST   | `/api/conversations` | Create (type: EMAIL/CALL/MEETING/CHAT) |
| PUT    | `/api/conversations/:id` | Update |
| DELETE | `/api/conversations/:id` | Delete |

### Opportunities
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/opportunities` | List (filter by stage/customerId) |
| GET    | `/api/opportunities/:id` | Get by ID |
| POST   | `/api/opportunities` | Create deal |
| PUT    | `/api/opportunities/:id` | Update (moves stage, auto-sets closedAt) |
| DELETE | `/api/opportunities/:id` | Delete |

### Tasks
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/tasks` | List (status, dueToday, customerId) |
| GET    | `/api/tasks/:id` | Get by ID |
| POST   | `/api/tasks` | Create task |
| PUT    | `/api/tasks/:id` | Update (auto-sets completedAt) |
| DELETE | `/api/tasks/:id` | Delete |

### AI Endpoints (all require JSON body with relevant ID)
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/api/ai/summarize-conversation` | `{ conversationId }` | AI conversation summary |
| POST | `/api/ai/generate-followup-email` | `{ conversationId }` | AI follow-up email draft |
| POST | `/api/ai/analyze-sentiment` | `{ conversationId }` | Sentiment analysis |
| POST | `/api/ai/predict-opportunity` | `{ opportunityId }` | Deal close prediction |
| POST | `/api/ai/suggest-next-action` | `{ customerId }` | Next best action |
| POST | `/api/ai/summarize-customer` | `{ customerId }` | Customer profile summary |
| POST | `/api/ai/run-all` | `{ customerId }` | Run ALL above analyses |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/stats` | KPIs + tasks due today + recent convos |
| GET | `/api/dashboard/pipeline` | Deal count/value by stage |
| GET | `/api/dashboard/monthly-revenue` | Last 12 months revenue (won deals) |
| GET | `/api/dashboard/customer-growth` | 12 month customer acquisition |
| GET | `/api/dashboard/sentiment` | Sentiment distribution (positive/neutral/negative) |
| GET | `/api/dashboard/deal-status` | Full deal status breakdown |

---

## 🏗️ Build for Production

### Backend
```bash
cd backend
npm run build   # TypeScript compilation → dist/
npm start       # Run dist/server.js
```

### Frontend
```bash
cd frontend
npm run build   # Vite build → dist/
npm run preview # Preview built assets
```

---

## 🔑 Environment Variables Summary

### Backend (backend/.env)
| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | ✅ | - | PostgreSQL connection string |
| `JWT_SECRET` | ✅ | - | Secret for signing JWT tokens |
| `JWT_EXPIRES_IN` | ❌ | `7d` | JWT token lifetime |
| `PORT` | ❌ | `5000` | Backend port |
| `NODE_ENV` | ❌ | `development` | Node environment |
| `CORS_ORIGIN` | ❌ | `http://localhost:5173` | Frontend URL (CORS) |
| `GEMINI_API_KEY` | ✅ (for AI) | - | Google Gemini API key |
| `GEMINI_MODEL` | ❌ | `gemini-2.5-flash` | Gemini model |

### Frontend (frontend/.env)
| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_BASE_URL` | `/api` | Backend API base URL (use full URL in prod with absolute origin) |

---

## 🎨 Design Highlights

### Modern UI Patterns
- **Sidebar navigation** with collapsible toggle, tooltips, mobile drawer
- **Responsive design** (mobile-first, breakpoints at sm/md/lg)
- **Beautiful cards** with gradients, shadows, hover effects
- **Smooth animations**: fadeIn, slideUp, scaleIn
- **Consistent color system**: brand (blue), success (green), warning (amber), danger (red)

### UX Polishes
- Loading screens / skeleton states
- Empty states with contextual CTAs
- Toast notifications (success, error)
- Confirm dialogs for destructive actions
- Form validation (client + server)
- Hover effects, focus rings, disabled states
- Scrollbar styling, line-clamp utilities

---

## 🧪 Scripts

### Backend
| Script | Description |
|--------|-------------|
| `npm run dev` | Start dev server with hot reload |
| `npm run build` | TypeScript compile → dist |
| `npm start` | Run compiled dist/server.js |
| `npm run prisma:generate` | Generate Prisma client |
| `npm run prisma:migrate` | Run migrations |
| `npm run prisma:seed` | Seed sample data |
| `npm run prisma:studio` | Open Prisma Studio (DB UI) |
| `npm run lint` | ESLint check |
| `npm run format` | Prettier format all files |

### Frontend
| Script | Description |
|--------|-------------|
| `npm run dev` | Vite dev server (HMR) |
| `npm run build` | TypeScript check + Vite build |
| `npm run preview` | Preview production build |
| `npm run lint` | ESLint check |
| `npm run format` | Prettier format all files |

---

## 🔒 Security

- Passwords hashed with **bcryptjs** (12 rounds)
- JWT authentication (Bearer tokens)
- CORS whitelist (configurable via `CORS_ORIGIN`)
- Helmet.js HTTP security headers
- **Zod input validation** on ALL endpoints (frontend + backend)
- Global error handler → never expose stack traces in production
- User ownership enforced (every query includes `userId` filter)
- Cascade deletes only through relationships

---

## 📝 License

MIT

---

## 🤝 Notes

- For AI features to work fully, you must provide a valid **Google Gemini API key** in `backend/.env`
- The free tier of Gemini is sufficient for development/low-traffic usage
- For production deployment:
  - Use a secure, randomly generated `JWT_SECRET`
  - Set `NODE_ENV=production`
  - Serve the frontend via a reverse proxy (Nginx, Vercel, Netlify)
  - Use a managed PostgreSQL service (Supabase, Neon, AWS RDS, etc.)
  - Configure proper CORS origin for your domain

---

That's it! You now have a full-featured, production-ready AI CRM. Enjoy! 🎉
