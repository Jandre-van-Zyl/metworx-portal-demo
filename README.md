# Metworx Portal

> **A comprehensive organizational resource management and planning system** — proof of concept demonstrating multi-site operations, role-based access control, and integrated planning tools.

---

## 📋 Overview

The **Metworx Portal** is a full-stack web application designed for organizations managing distributed operations across multiple sites. This project serves as a demonstration of modern web architecture, combining React frontend with Express backend and MongoDB persistence, delivering a complete solution for resource tracking, staff planning, and organizational operations.

### Key Features

- 🏢 **Multi-site Operations** — Manage resources and users across multiple organizational sites
- 👥 **Role-Based Access Control** — Admin, Site Admin, and User roles with granular permissions
- 📚 **Document Management** — Toolkit module for file storage with versioning
- 📔 **Library System** — Checkout/return tracking for books and media
- 🏷️ **Asset Tracking** — Complete lifecycle management of physical assets
- 👤 **Interviewee Profiles** — Detailed staff/interviewee records with photos and history
- 📊 **Monthly Planning** — Integrated fuel, allowance, and expense tracking
- 📈 **Reporting** — Multi-format reports (CSV, PDF) with role-scoped data
- 🔐 **Authentication** — JWT-based secure login with configurable session duration
- 🎨 **Responsive UI** — Modern, accessible interface built with React and TypeScript

---

## 🏗️ Architecture

### Technology Stack

**Frontend:**
- React 18 + TypeScript + Vite
- TanStack Query (React Query) for server state
- Axios for API communication
- Modern CSS with CSS variables for theming

**Backend:**
- Express.js with middleware for auth/RBAC/error handling
- MongoDB + Mongoose for persistence
- JWT authentication with bcrypt hashing
- Multer for file uploads with role-specific strategies

**DevOps:**
- Concurrent process management (`concurrently`)
- Local MongoDB support (Docker or native)
- Development-friendly seeding and reset
- Type-safe across the stack

### Module Structure

| Module | Purpose | Key Models |
|--------|---------|-----------|
| **Toolkit** | Document library with versioning | ToolkitModule, ToolkitFile |
| **Library** | Media checkout system | LibraryItem, Checkout |
| **Assets** | Physical asset lifecycle | AssetItem, CheckoutRecord |
| **Focus** | Staff/interviewee profiles | Interviewee, AuditLog |
| **Planning** | Financial & resource planning | TransactionFuel, TransactionAllowance, TransactionOther |
| **Admin** | System administration | User, Site, Category |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v20 or later ([Download](https://nodejs.org/))
- **MongoDB** v7+ — either:
  - Local installation ([Community Edition](https://www.mongodb.com/try/download/community))
  - Docker: `docker run -d --name metworx-mongo -p 27017:27017 --restart unless-stopped mongo:7`
  - MongoDB Atlas cloud instance

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-username/metworx-portal.git
cd metworx-portal

# 2. Install all dependencies
npm install
npm run install:all

# 3. Configure environment variables
cp server/.env.example server/.env
cp frontend/.env.example frontend/.env

# 4. Edit server/.env with your MongoDB connection and secrets
nano server/.env
# Required: MONGO_URI, JWT_SECRET

# 5. Start the application
npm run dev
```

### Environment Variables

**Server (`server/.env`):**
```env
PORT=5001
# MongoDB connection (DO NOT commit real URI here)
MONGO_URI=your_mongodb_connection_string_here
# JWT secret (DO NOT commit real secret here)
JWT_SECRET=your_very_long_random_secret_string_here
JWT_EXPIRES=7d
CORS_ORIGIN=http://localhost:5173
UPLOAD_DIR=public/uploads
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_admin_password
NODE_ENV=development
```

**Frontend (`frontend/.env`):**
```env
VITE_API_URL=http://localhost:5001/api
VITE_DEMO=true  # Set to false to require login
```

### Running the Application

```bash
# Start both frontend and backend concurrently
npm run dev

# Or run them separately
npm run server   # Backend on http://localhost:5001
npm run client   # Frontend on http://localhost:5173
```

On first run, the database will be seeded with demo data automatically.

---

## 🔐 Default Demo Credentials

For demo/development purposes, the following credentials are available:

| Role | Email | Password |
|------|-------|----------|
| **Admin** | admin@example.com | *(Set in `ADMIN_PASSWORD` env var)* |
| **Site Admin** | siteadmin@example.com | *(Set during seeding)* |
| **User** | user@example.com | *(Set during seeding)* |

> **Demo Mode**: Set `VITE_DEMO=true` in `frontend/.env` to auto-login without credentials.

---

## 📁 Project Structure

```
metworx-portal/
├── frontend/                    React + TypeScript + Vite
│   ├── src/
│   │   ├── api/                API client services layer
│   │   ├── components/         Reusable React components
│   │   ├── hooks/              Custom React hooks
│   │   ├── pages/              Route page components
│   │   ├── providers/          Context providers (Auth, Query, Toast)
│   │   ├── types/              TypeScript type definitions
│   │   ├── utils/              Utility functions (RBAC, formatting, etc.)
│   │   ├── styles/             Global CSS
│   │   ├── App.tsx             App root component
│   │   └── main.tsx            Entry point
│   ├── index.html
│   ├── tsconfig.json
│   └── package.json
│
├── server/                      Express.js + MongoDB
│   ├── src/
│   │   ├── api/                API routes
│   │   ├── controllers/        Route handlers
│   │   ├── middleware/         Auth, RBAC, error handling, uploads
│   │   ├── models/             Mongoose schemas
│   │   ├── routes/             Express route definitions
│   │   ├── services/           Business logic
│   │   ├── seeds/              Seeding scripts for demo data
│   │   ├── utils/              Helper functions
│   │   ├── app.js              Express app configuration
│   │   └── config/             Configuration modules
│   ├── public/                 Static files and upload storage
│   ├── index.js                Server entry point
│   └── package.json
│
├── .gitignore
├── package.json                Root package (uses concurrently)
└── README.md                   This file
```

---

## 🔄 API Overview

All endpoints require authentication (JWT token) except `/auth/login`.

### Authentication

```
POST   /api/auth/login           Login with email/password
GET    /api/auth/me              Get current user profile
POST   /api/auth/logout          Logout (invalidates session)
```

### Administration

```
GET    /api/users                List users (admin only)
POST   /api/users                Create user (admin only)
PUT    /api/users/:id            Update user (admin/site_admin only)

GET    /api/sites                List sites
POST   /api/sites                Create site (admin only)
PUT    /api/sites/:id            Update site (admin only)

GET    /api/categories           List categories
POST   /api/categories           Create category (admin only)
```

### Toolkit (Documents)

```
GET    /api/toolkit              List modules (site-scoped)
POST   /api/toolkit/modules      Create module (admin/site_admin)
GET    /api/toolkit/uploads      List uploaded files
POST   /api/toolkit/:id/files    Upload files to module
GET    /api/toolkit/files/:fileId/download  Download file
```

### Focus (Interviewees)

```
GET    /api/focus                List interviewees (site-scoped)
POST   /api/focus                Create interviewee
GET    /api/focus/:id            Get interviewee details
PUT    /api/focus/:id            Update interviewee
GET    /api/focus/reports/*      Generate various reports
```

### Library & Assets

```
GET    /api/library              List library items
POST   /api/library              Create library item
GET    /api/assets               List assets
POST   /api/assets/:id/checkout  Checkout an asset
POST   /api/assets/:id/return    Return an asset
```

### Planning

```
GET    /api/planning/fuel        List fuel transactions
POST   /api/planning/fuel        Create fuel entry
GET    /api/planning/allowance   List allowance transactions
GET    /api/planning/reports     Generate planning reports
```

See the source code for complete endpoint documentation with parameters and responses.

---

## 🛡️ Role-Based Access Control

Three roles govern access and permissions:

### Admin
- System-wide access to all modules
- Manage users, sites, and categories
- View unrestricted reports and data
- Upload and manage documents across all sites

### Site Admin
- Manage users assigned to their sites
- Create and manage resources within their sites
- Access reports scoped to their sites
- Limited admin functionality within organizational boundaries

### User
- Access resources assigned to their sites
- Create and manage personal records
- Limited to site-scoped data
- No administrative capabilities

---

## 💾 Database Schema Highlights

### User Model

```typescript
{
  name: string;
  email: string;          // Unique, indexed
  passwordHash: string;   // Bcrypted
  role: "admin" | "site_admin" | "user";
  sites: ObjectId[];      // Referenced Sites
  active: boolean;
  timestamps: true;
}
```

### Multi-Site Scoping

All resource models include site references for multi-tenant isolation:

```typescript
{
  site: ObjectId;         // Reference to Site
  // ... other fields
}
```

Queries automatically scope by `req.user.sites` for non-admin users via middleware.

---

## 🧪 Development

### TypeScript Type Checking

```bash
cd frontend
npx tsc --noEmit
```

### Running Tests

Currently, the project includes integrated demo data and manual testing. Automated test suites can be added using Jest + React Testing Library.

### Seeding Demo Data

Demo data is seeded automatically on first run. To reseed:

```bash
npm run server:seed
```

This creates:
- Default admin user
- Sample sites
- Categories for each module type
- Planning months and user access records
- Optional test interviewee records

---

## 🐛 Troubleshooting

### MongoDB Connection Error

```
MongooseServerSelectionError: connect ECONNREFUSED 127.0.0.1:27017
```

**Solution**: Ensure MongoDB is running locally or update `MONGO_URI` in `server/.env` to your MongoDB Atlas cluster.

### Port Already in Use

If `5001` or `5173` are in use:

```bash
# Kill process using port 5001 (backend)
lsof -ti:5001 | xargs kill -9     # macOS/Linux
netstat -ano | findstr :5001      # Windows (find PID, then taskkill /PID)

# Vite will automatically try the next port (5174, 5175, etc.)
```

### Missing Dependencies

```bash
npm run install:all
# Or manually:
npm install && npm --prefix server install && npm --prefix frontend install
```

---

## 📦 Building for Production

```bash
# Frontend build
npm --prefix frontend run build

# Output: frontend/dist/ (artifacts for serving)
```

The server can be deployed as-is; ensure environment variables are set appropriately for production.

---

## 📄 License

This project is provided as a demonstration and proof of concept. 

---

## 📝 Notes

- This is a **demonstration project** showcasing modern web development practices
- Intended for learning, evaluation, and client presentations
- Production deployment would require additional security hardening, monitoring, and test coverage
- All demo credentials should be changed before any public deployment
- File uploads are stored locally in `server/public/uploads`; consider cloud storage (S3, Azure Blob) for production

---

## 🤝 Contributing

Contributions are welcome! Please feel free to:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📧 Contact & Support

For questions, feedback, or issues related to this demo, please open a GitHub issue.

---

**Built with modern web technologies for professional resource management.**
        ├── controllers/
        ├── middleware/ Auth, RBAC, file uploads
        ├── models/    Mongoose schemas
        ├── routes/
        ├── seeds/     Database seed scripts
        └── services/
```

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, React Query, React Hook Form, Zod, Axios
- **Backend:** Express.js, MongoDB/Mongoose, JWT, Multer
- **Auth:** JWT (7-day tokens), bcrypt, RBAC (admin / site_admin / user)
