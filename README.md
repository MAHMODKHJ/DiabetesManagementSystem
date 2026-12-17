# DiabetesManager — Smart Diabetes Management System

A full-stack web application for diabetes patients to track blood glucose, medications, meals, and physical activity, with analytics, alerts, and role-based access.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 · TypeScript · Tailwind CSS · Recharts |
| Backend | Node.js · Express · REST API · JWT Auth |
| Database | MongoDB · Mongoose |
| Infrastructure | Docker · Docker Compose |

---

## Features

- **Blood Glucose Tracking** — Log readings with context, view trends and status distribution
- **Medication Management** — Track prescriptions, mark taken, adherence statistics
- **Meal Logging** — Food items with carbs/calories/sugar, nutrition analytics
- **Activity Tracking** — Log workouts with duration, intensity, heart rate, steps
- **Reports & Analytics** — Weekly/monthly/custom reports, PDF export
- **Smart Alerts** — Automatic critical/warning notifications for abnormal readings
- **Role-based Access** — Patient, Doctor, Family member roles
- **Dark Mode** — Full dark theme support
- **Responsive Design** — Mobile-first layout with sidebar navigation

---

## Prerequisites

- Node.js 18+
- MongoDB 6+ (or Docker)
- npm or yarn

---

## Local Development Setup

### 1. Clone and install dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure environment variables

```bash
# Backend
cp backend/.env.example backend/.env
# Edit backend/.env with your values:
# MONGODB_URI=mongodb://localhost:27017/diabetes_management
# JWT_SECRET=your_long_random_secret
```

### 3. Start MongoDB (if not using Docker)

```bash
mongod --dbpath /data/db
```

### 4. Run development servers

```bash
# Terminal 1 — Backend (port 5000)
cd backend
npm run dev

# Terminal 2 — Frontend (port 3000)
cd frontend
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Backend quality checks

```bash
npm ci --prefix backend
npm run build --prefix backend
npm run lint --prefix backend
npm test --prefix backend
```

The backend audit, requirement matrix, verified results, known conflicts, and environment blockers are documented in [`backend/BACKEND_COMPLIANCE.md`](backend/BACKEND_COMPLIANCE.md).

---

## Docker Setup

```bash
# Build and start all services
docker compose up --build

# Run in background
docker compose up --build -d

# Stop services
docker compose down

# Stop and remove volumes (resets database)
docker compose down -v
```

Services:
- Frontend: [http://localhost:3000](http://localhost:3000)
- Backend API: [http://localhost:5000/api](http://localhost:5000/api)
- MongoDB: `localhost:27017`

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `5000` | Server port |
| `MONGODB_URI` | — | MongoDB connection string |
| `JWT_SECRET` | — | JWT signing secret (min 32 chars) |
| `JWT_EXPIRE` | `7d` | JWT token expiry |
| `FRONTEND_URL` | `http://localhost:3000` | CORS allowed origin |
| `LOG_LEVEL` | `info` | Winston log level |
| `EMAIL_HOST` | — | SMTP host (optional) |
| `EMAIL_PORT` | — | SMTP port (optional) |
| `EMAIL_USER` | — | SMTP user (optional) |
| `EMAIL_PASS` | — | SMTP password (optional) |

---

## API Endpoints

### Auth — `/api/auth`
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/register` | — | Register new user |
| POST | `/login` | — | Login |
| GET | `/me` | ✓ | Get current user |
| PUT | `/profile` | ✓ | Update profile |
| PUT | `/settings` | ✓ | Update settings |
| PUT | `/change-password` | ✓ | Change password |
| POST | `/share` | ✓ | Share data with user |

### Glucose — `/api/glucose`
| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List readings (paginated, filterable) |
| POST | `/` | Add new reading |
| GET | `/:id` | Get single reading |
| PUT | `/:id` | Update reading |
| DELETE | `/:id` | Delete reading |
| GET | `/analytics` | Get analytics (period: 7d/30d/90d) |

### Medications — `/api/medications`
| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List medications |
| POST | `/` | Add medication |
| GET | `/:id` | Get medication |
| PUT | `/:id` | Update medication |
| DELETE | `/:id` | Delete medication |
| POST | `/:id/taken` | Mark as taken |
| GET | `/adherence` | Adherence stats |

### Meals — `/api/meals`
| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List meals |
| POST | `/` | Log meal |
| GET | `/:id` | Get meal |
| PUT | `/:id` | Update meal |
| DELETE | `/:id` | Delete meal |
| GET | `/analytics` | Nutrition analytics |

### Activities — `/api/activities`
| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List activities |
| POST | `/` | Log activity |
| PUT | `/:id` | Update activity |
| DELETE | `/:id` | Delete activity |
| GET | `/analytics` | Activity analytics |

### Reports — `/api/reports`
| Method | Path | Description |
|--------|------|-------------|
| GET | `/dashboard` | Dashboard summary |
| GET | `/generate` | Generate report (type, startDate, endDate) |

### Notifications — `/api/notifications`
| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List notifications |
| PUT | `/:id/read` | Mark as read |
| PUT | `/read-all` | Mark all as read |
| DELETE | `/:id` | Delete notification |

---

## Project Structure

```
DiabetesManagementSystem/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── database.ts
│   │   ├── controllers/
│   │   │   ├── authController.ts
│   │   │   ├── glucoseController.ts
│   │   │   ├── medicationController.ts
│   │   │   ├── mealController.ts
│   │   │   ├── activityController.ts
│   │   │   ├── notificationController.ts
│   │   │   └── reportController.ts
│   │   ├── middleware/
│   │   │   ├── auth.ts
│   │   │   └── errorHandler.ts
│   │   ├── models/
│   │   │   ├── User.ts
│   │   │   ├── GlucoseReading.ts
│   │   │   ├── Medication.ts
│   │   │   ├── Meal.ts
│   │   │   ├── Activity.ts
│   │   │   └── Notification.ts
│   │   ├── routes/
│   │   │   ├── auth.ts
│   │   │   ├── glucose.ts
│   │   │   ├── medications.ts
│   │   │   ├── meals.ts
│   │   │   ├── activities.ts
│   │   │   ├── notifications.ts
│   │   │   └── reports.ts
│   │   ├── utils/
│   │   │   └── logger.ts
│   │   └── server.ts
│   ├── .env.example
│   ├── Dockerfile
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── public/
│   │   ├── index.html
│   │   └── manifest.json
│   ├── src/
│   │   ├── components/
│   │   │   ├── charts/
│   │   │   │   ├── GlucoseChart.tsx
│   │   │   │   ├── ActivityChart.tsx
│   │   │   │   └── MealChart.tsx
│   │   │   ├── common/
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── Card.tsx
│   │   │   │   ├── Input.tsx
│   │   │   │   ├── LoadingSpinner.tsx
│   │   │   │   ├── Modal.tsx
│   │   │   │   └── StatusBadge.tsx
│   │   │   └── layout/
│   │   │       ├── Layout.tsx
│   │   │       ├── Navbar.tsx
│   │   │       └── Sidebar.tsx
│   │   ├── context/
│   │   │   ├── AuthContext.tsx
│   │   │   └── ThemeContext.tsx
│   │   ├── pages/
│   │   │   ├── auth/
│   │   │   │   ├── Login.tsx
│   │   │   │   └── Register.tsx
│   │   │   ├── Activities.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── GlucoseTracker.tsx
│   │   │   ├── Meals.tsx
│   │   │   ├── Medications.tsx
│   │   │   ├── Notifications.tsx
│   │   │   ├── Profile.tsx
│   │   │   ├── Reports.tsx
│   │   │   └── Settings.tsx
│   │   ├── services/
│   │   │   ├── api.ts
│   │   │   ├── activityService.ts
│   │   │   ├── authService.ts
│   │   │   ├── glucoseService.ts
│   │   │   ├── mealService.ts
│   │   │   ├── medicationService.ts
│   │   │   └── reportService.ts
│   │   ├── types/
│   │   │   └── index.ts
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── index.tsx
│   ├── Dockerfile
│   ├── package.json
│   ├── tailwind.config.js
│   └── tsconfig.json
│
├── docker-compose.yml
└── README.md
```

---

## Security

- Passwords hashed with bcrypt (salt rounds: 12)
- JWT tokens with configurable expiry
- Rate limiting: 100 req/15min general, 20 req/15min on auth routes
- Helmet.js for HTTP security headers
- CORS restricted to frontend URL
- MongoDB injection protection via Mongoose schema validation
- Input validation with express-validator

---

## License

MIT

---

## Demo patient data (development only)

From the workspace root, seed realistic synthetic records for the existing `demo@example.com` account:

```bash
npm run seed:demo
```

The seed only affects records marked as synthetic demonstration data for that account, is safe to rerun, and refuses to run when `NODE_ENV=production` or when the MongoDB URI is not the `diabetes_management` development database.
