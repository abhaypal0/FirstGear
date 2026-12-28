# 🚘 FirstGear — Smart Driving School Management System

### Pehla Gear, Pakka Licence.

FirstGear is a full-stack driving school management platform that
digitizes the complete journey of a driving school — from student
enquiry and admission to driving lessons, payments, skill assessment
and licence tracking.

Built during a hackathon, FirstGear aims to replace fragmented
manual operations with a centralized, intelligent and user-friendly
digital solution.

[![Live Demo](https://img.shields.io/badge/Live-Demo-FFB800?style=for-the-badge)](https://firstgear-cjg0.onrender.com/)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-16181D?style=for-the-badge&logo=github)](https://github.com/abhaypal0/FirstGear)

---

## 🌐 Live Application

**Website:** https://firstgear-cjg0.onrender.com/

**Repository:** https://github.com/abhaypal0/FirstGear

**API Health Check:** https://firstgear-cjg0.onrender.com/api/health

---

## 🎯 Problem Statement

Many driving schools still depend on notebooks, spreadsheets,
phone calls and messaging applications to manage their daily
operations.

This creates several operational challenges:

- Double booking of instructors and vehicles.
- Manual lesson scheduling and rescheduling.
- Difficulty tracking learner progress.
- Delayed payments and outstanding fees.
- Missed licence expiry deadlines.
- Poor vehicle maintenance tracking.
- Complicated instructor payroll calculations.
- Lack of transparency between learners, instructors and owners.
- Difficulty managing traffic challans and training sessions.

These problems increase administrative workload and negatively
impact the learner experience.

---

## 💡 Our Solution

FirstGear brings the entire driving school ecosystem into one
connected digital platform.

It provides dedicated interfaces for school owners, instructors
and learners, allowing everyone to access the information and
tools relevant to their responsibilities.

Instead of simply digitizing existing records, FirstGear helps
prevent operational conflicts, manage disruptions and support
better business decisions.

> We are not just building a dashboard for driving schools.
> We are building an operating system for driving education.

---

## 👥 User Roles

| Role | Capabilities |
|------|-------------|
| Owner / Admin | Manage the entire driving school, admissions, lessons, instructors, vehicles, payments and reports |
| Instructor | View assigned lessons, manage training sessions and assess learner skills |
| Learner | View upcoming lessons, training progress, payments, notifications and licence status |

Each role has a dedicated portal with role-based access control.

---

## ✨ Key Features

### 1. Smart Owner Dashboard

- Centralized overview of driving school operations.
- Today, Week and Month filters.
- Lesson and enrollment statistics.
- Revenue and payment insights.
- Vehicle and instructor availability.
- Operational alerts.
- Dynamic data visualization.

### 2. Enquiry & Admission Management

- Manage prospective learner enquiries.
- Track lead status.
- Convert enquiries into admissions.
- Manage course enrollments.
- Access learner contact information.
- Centralized admission records.

### 3. Course Management

- Create and manage driving courses.
- Configure course pricing.
- Define training duration and lesson requirements.
- Manage course availability.
- Display available courses on the public website.

### 4. Intelligent Timetable

- Interactive timetable for driving lessons.
- Instructor and vehicle assignment.
- Availability-based scheduling.
- Prevention of conflicting bookings.
- Lesson status management.
- Daily schedule visualization.

### 5. Automatic Lesson Rescheduling

When an instructor is unavailable or a vehicle breaks down,
FirstGear supports disruption management and lesson rescheduling.

- Identify affected lessons.
- Check alternative resource availability.
- Manage replacement instructors and vehicles.
- Prevent new scheduling conflicts.
- Notify affected users through the notification system.

This helps reduce manual coordination and operational downtime.

### 6. Learner Management

- Centralized learner profiles.
- Course enrollment details.
- Lesson completion tracking.
- Driving skill progress.
- Payment history.
- Licence status.

### 7. Instructor Skill Assessments

Instructors can evaluate learners across essential driving skills:

- Steering control.
- Reverse parking.
- Hill starts.
- Vehicle control.
- Driving confidence.
- Other practical driving competencies.

This makes learner progress more measurable and transparent.

### 8. Licence & RTO Management

- Document tracking.
- Learner licence management.
- Licence expiry monitoring.
- Waiting period tracking.
- Driving test scheduling records.
- Licence application progress.
- Expiry alerts.

FirstGear helps driving schools organize the licence journey
without replacing official RTO procedures.

### 9. Vehicle & Fleet Management

- Manage cars and two-wheelers.
- Vehicle availability tracking.
- Service and maintenance records.
- Insurance expiry monitoring.
- Vehicle breakdown management.
- Scheduling integration.

### 10. Instructor Management

- Instructor profiles.
- Working schedules.
- Availability management.
- Assigned lesson tracking.
- Leave and disruption management.
- Training session responsibilities.

### 11. Payment Management

- Course fee tracking.
- Payment history.
- Outstanding balance monitoring.
- Payment status management.
- Financial records linked to learner enrollments.

### 12. Instructor Payroll Management

- Instructor compensation records.
- Payroll period management.
- Earnings tracking.
- Payroll status monitoring.
- Centralized payroll administration.

### 13. Traffic Challan Management

- Record and manage traffic violations.
- Associate challans with driving school vehicles.
- Investigate relevant lesson and instructor assignments.
- Track challan status.
- Maintain accountability and violation records.

### 14. Simulator & Theory Training

- Manage driving simulators.
- Schedule simulator training.
- Organize theory classes.
- Manage learner participation.
- Track attendance and training progress.
- Prevent training session scheduling conflicts.

### 15. Notification Centre

- Centralized notifications.
- Lesson-related updates.
- Rescheduling alerts.
- Payment reminders.
- Licence expiry reminders.
- Operational notifications.

### 16. Authentication & Security

- Email and password authentication.
- Learner registration.
- Google OAuth 2.0 support.
- Email verification.
- Forgot password and reset password.
- JWT-based authentication.
- Password hashing.
- Protected routes.
- Role-based access control.

---

## 🔄 Complete Application Workflow

```mermaid
flowchart TD
    A[Public Landing Page] --> B[Course Selection]
    B --> C[Enquiry and Admission Management]
    C --> D[Learner Enrollment]
    D --> E[Lesson Scheduling]
    E --> F[Instructor and Vehicle Assignment]
    F --> G[Practical and Theory Training]
    G --> H[Driving Skill Assessment]
    H --> I[Progress Tracking]
    I --> J[Driving Test and Licence Tracking]

    D --> K[Payment Management]
    E --> L[Conflict Detection]
    F --> M[Disruption Management]
    M --> N[Lesson Rescheduling]
    N --> E
    N --> O[Notifications]
```

---

## 🚀 What Makes FirstGear Different?

FirstGear goes beyond basic record management.

| Traditional Management | FirstGear |
|------------------------|-----------|
| Paper-based records | Centralized digital records |
| Manual booking | Conflict-aware scheduling |
| Phone-based coordination | Integrated lesson management |
| Manual progress reports | Structured skill assessments |
| Forgotten expiry dates | Licence and maintenance alerts |
| Separate financial records | Integrated payment and payroll management |
| Manual breakdown handling | Disruption and rescheduling workflows |
| Limited learner visibility | Dedicated learner portal |
| Fragmented administration | Connected management platform |

Our focus is on improving the operational efficiency of driving
schools while making the learning experience more transparent.

---

## 🛠️ Technology Stack

### Frontend

- React
- JavaScript (JSX)
- Vite
- Tailwind CSS v4
- React Router DOM
- Motion
- GSAP
- Lenis
- Lottie React
- Lucide React

### Backend

- Node.js
- Express.js
- REST APIs
- MongoDB
- Mongoose
- Redis
- Node Cron
- Zod

### Authentication & Security

- JSON Web Tokens (JWT)
- Passport.js
- Google OAuth 2.0
- bcrypt.js
- Helmet
- Express Rate Limit
- Nodemailer

### Deployment

- Render
- Express static frontend hosting
- Environment-based configuration

---

## 🏗️ System Architecture

```mermaid
flowchart TB
    A[Owner / Admin]
    B[Instructor]
    C[Learner]

    A --> D[React Frontend]
    B --> D
    C --> D

    D --> E[Express REST API]

    E --> F[Authentication and Authorization]
    E --> G[Business Logic]
    E --> H[Scheduling and Background Jobs]

    F --> I[Google OAuth]
    F --> J[MongoDB]
    G --> J
    H --> J

    E --> K[Redis]
    H --> K

    E --> L[Email and Notifications]
```

The frontend communicates with the backend through REST APIs.
The backend manages authentication, database operations,
resource scheduling, business rules and background reminders.

---

## 📂 Project Structure

```text
FirstGear/
│
├── Backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── database/
│   │   ├── jobs/
│   │   ├── middlewares/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── utils/
│   │   └── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── dashboard/
│   │   │   ├── landing/
│   │   │   ├── operations/
│   │   │   └── portals/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── public/
│   ├── .env.example
│   ├── vite.config.js
│   └── package.json
│
└── README.md
```

The application follows a modular, feature-based architecture
to improve maintainability and simplify future development.

---

## ⚙️ Local Installation

### Prerequisites

Make sure the following are available:

- Node.js 22.12+ or a compatible newer LTS version
- npm
- Git
- MongoDB with transaction support
- Redis instance
- Google OAuth credentials

### Step 1: Clone the Repository

```bash
git clone https://github.com/abhaypal0/FirstGear.git

cd FirstGear
```

### Step 2: Configure the Backend

```bash
cd Backend

npm ci
```

Create a `.env` file using the provided `.env.example`.

```bash
cp .env.example .env
```

For Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure the backend environment variables.

Essential configuration includes:

```env
PORT=5000
NODE_ENV=development

CLIENT_URL=http://localhost:5173
SERVER_URL=http://localhost:5000

MONGOOSE_URL=your_mongodb_connection_string

JWT_SECRET=your_jwt_secret
JWT_REFRESH_SECRET=your_refresh_secret
JWT_EXPIRES_IN=1d

GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback

REDIS_HOST=your_redis_host
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password

BCRYPT_SALT_ROUNDS=12
```

Configure the additional email variables from `.env.example`
to enable email verification and password recovery.

Never commit real environment variables, credentials or secrets.

### Step 3: Start the Backend

```bash
node server.js
```

Alternatively, for development:

```bash
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

Health check:

```text
http://localhost:5000/api/health
```

### Step 4: Configure the Frontend

Open a new terminal from the repository root.

```bash
cd frontend

npm ci
```

Create a `.env` file.

```env
VITE_API_BASE_URL=/api
VITE_AUTH_MODE=api
VITE_GOOGLE_AUTH_ENABLED=true
VITE_API_PROXY_TARGET=http://localhost:5000
```

Google OAuth requires valid backend credentials and a matching
authorized callback URL.

### Step 5: Start the Frontend

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

The frontend communicates with the local backend through
the Vite API proxy.

### Optional: Seed Course Data

From the `Backend` directory:

```bash
npm run seed:courses
```

Use this command only against the intended development database.

---

## 📡 Backend API Modules

| Module | API Base Route |
|--------|----------------|
| Authentication | `/api/auth` |
| Courses | `/api/courses` |
| Enquiries | `/api/leads` |
| Enrollments | `/api/enrollments` |
| Instructors | `/api/instructors` |
| Vehicles | `/api/vehicles` |
| Lessons | `/api/lessons` |
| Slots | `/api/slots` |
| Scheduling | `/api/scheduling` |
| Rescheduling | `/api/rescheduling` |
| Disruptions | `/api/disruptions` |
| Notifications | `/api/notifications` |
| Skill Assessment | `/api/progress` |
| Licence and RTO | `/api/rto` |
| Traffic Challans | `/api/challans` |
| Payroll | `/api/payroll` |
| Simulator and Theory | `/api/simulators` |
| Dashboard | `/api/dashboard` |
| Health Check | `/api/health` |

Protected API operations require authentication and
the appropriate user role.

---

## 🎨 Design Philosophy

FirstGear uses a modern automotive-inspired visual identity.

| Colour | Hex Code | Purpose |
|--------|----------|---------|
| Charcoal | `#16181D` | Navigation and primary text |
| Signal Amber | `#FFB800` | Buttons and highlights |
| White | `#FFFFFF` | Cards and content |
| Green | `#1FA971` | Success indicators |
| Red | `#E5484D` | Warnings and errors |

Typography:

- **Sora** — Headings
- **Inter** — Body text

The interface includes:

- Responsive layouts.
- Animated page transitions.
- Interactive dashboard elements.
- Collapsible sidebar.
- Smooth landing page scrolling.
- Modern loading and error states.
- Consistent visual feedback.

Motion is used to improve the user experience rather than
interfere with essential operations.

---

## 📦 Production Build

From the frontend directory:

```bash
npm run build
```

This generates the production frontend inside:

```text
frontend/dist/
```

To preview the frontend build:

```bash
npm run preview
```

In production mode, the Express backend serves the compiled
frontend and REST APIs from a single application origin.

The deployed application is available at:

https://firstgear-cjg0.onrender.com/

---

## 📈 Expected Business Impact

FirstGear is designed to help driving schools achieve:

- Reduced administrative workload.
- Fewer instructor and vehicle booking conflicts.
- Better utilization of available resources.
- Faster handling of operational disruptions.
- Improved visibility into learner progress.
- More organized financial records.
- Better maintenance and licence tracking.
- Improved communication between learners and instructors.
- A more professional customer experience.

These are intended benefits of the platform rather than
measured results from a commercial deployment.

---

## 🔮 Future Scope

- Multi-branch driving school management.
- Dedicated Android and iOS applications.
- WhatsApp and SMS integration.
- GPS-based vehicle tracking.
- AI-assisted scheduling recommendations.
- Personalized driving performance insights.
- Digital certificates.
- Integration with authorized government services.
- Advanced business analytics.
- Expanded online payment workflows.
- Public online enquiry submission.

---

## ⚠️ Current Project Status

FirstGear is a functional hackathon prototype with an
integrated frontend and backend.

The platform includes operational management modules,
role-based portals and a deployed web application.

Public enquiry submission currently requires additional
backend support. Staff-managed enquiries and admissions
are available through the management interface.

External services such as Google OAuth, email delivery
and payment integrations depend on their respective
credentials and deployment configuration.

---

## 🤝 Contributing

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Commit your changes.
5. Push the branch.
6. Open a pull request.

```bash
git checkout -b feature/your-feature

git add .

git commit -m "feat: add your feature"

git push origin feature/your-feature
```

---

## 🏆 Hackathon Vision

Driving schools teach people how to move forward.
Their management systems should help them do the same.

FirstGear is our step towards making driving education
more organized, intelligent, transparent and accessible.

Our vision is to empower driving schools with technology
that allows them to focus less on administration and
more on creating confident and responsible drivers.

---

## 👨‍💻 Developed By

**Team FirstGear**

Built with passion, teamwork and a vision to transform
the driving school experience.

**GitHub:** https://github.com/abhaypal0/FirstGear

**Live Application:** https://firstgear-cjg0.onrender.com/

---

<div align="center">

### 🚘 FirstGear

**Pehla Gear, Pakka Licence.**

*From the first enquiry to the final driving test —
one connected platform.*

⭐ Star this repository if you find our solution interesting.

</div>
