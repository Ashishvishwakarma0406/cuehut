# Promteplat - Prompt Platform

A Next.js-based platform for creating, browsing, and managing AI prompts.

## Project Structure

```
promptplat/
│
├── app/                                  # Next.js App Router directory
│   ├── api/                              # API route handlers (server-only)
│   │   ├── auth/                         # Authentication routes (NextAuth-style)
│   │   │   ├── route.js                  # Main auth handler (sign-in, sign-out, etc.)
│   │   │   └── callback/route.js         # Auth callback route
│   │   │
│   │   ├── categories/route.js           # Category listing endpoint
│   │   │
│   │   ├── prompts/                      # Prompt management endpoints
│   │   │   ├── [id]/                     # Dynamic prompt routes
│   │   │   │   ├── route.js              # Get single prompt (details)
│   │   │   │   └── like/route.js         # Like/Unlike a specific prompt
│   │   │   ├── liked/route.js            # Get prompts liked by current user
│   │   │   ├── mine/route.js             # Get prompts created by current user
│   │   │   ├── new/route.js              # Create a new prompt
│   │   │   ├── privateprompt/route.js    # Get private prompts of current user
│   │   │   ├── publicprompt/route.js     # Get public prompts
│   │   │   └── route.js                  # Base route / fallback for prompts
│   │   │
│   │   ├── upload/route.js               # Media/file upload endpoint (Cloudinary)
│   │   │
│   │   └── user/                         # User & account management endpoints
│   │       ├── forgot/                   # Password reset flow
│   │       │   ├── reset_password/route.js   # Reset password using verified OTP
│   │       │   ├── send_otp/route.js         # Send OTP for password reset
│   │       │   └── verify_otp/route.js       # Verify OTP for password reset
│   │       ├── login/route.js            # Email/password login endpoint
│   │       ├── logout/route.js           # Logout endpoint (session cleanup)
│   │       ├── me/route.js               # Get current logged-in user profile
│   │       ├── send_register_otp/route.js# Send OTP for registration
│   │       ├── update-profile/route.js   # Update user profile details
│   │       └── verify_register_otp/route.js # Verify registration OTP
│   │
│   ├── create-prompt/                    # Prompt creation flow (protected)
│   │   ├── page.jsx                      # Entry page explaining creation flow
│   │   └── submitprompt/page.jsx         # Actual prompt creation form
│   │
│   ├── legal/page.jsx                    # Legal / terms / privacy pages
│   │
│   ├── myprompt/                         # Pages for managing user's own prompts
│   │   ├── page.jsx                      # All prompts created by the user
│   │   ├── likeprompt/page.jsx           # Prompts liked by the user
│   │   ├── privateprompt/page.jsx        # User's private prompts only
│   │   └── publicprompt/page.jsx         # User's public prompts only
│   │
│   ├── public-prompts/page.jsx           # Public prompts discovery page
│   │
│   ├── user/                             # Auth & profile related pages
│   │   ├── forgot-password/page.jsx      # Request password reset (OTP flow)
│   │   ├── login/page.jsx                # Login UI
│   │   ├── profile/page.jsx              # User profile & settings UI
│   │   └── register/page.jsx             # Registration UI (OTP-based)
│   │
│   ├── layout.jsx                        # Root layout (providers, shared UI)
│   ├── loading.jsx                       # Global loading / suspense fallback
│   └── page.jsx                          # Home page (landing / feed)
│
├── components/                           # Reusable React components
│   ├── shared/                           # Layout and app-wide shared components
│   │   ├── Footer.jsx                    # Global footer (links, branding)
│   │   ├── Navbar.jsx                    # Top navigation bar (auth, search, links)
│   │   └── Provider.jsx                  # Global context providers (session, theme, etc.)
│   │
│   ├── ui/                               # Home / marketing UI components
│   │   ├── FeaturedCarousel.jsx          # Carousel of featured or trending prompts
│   │   └── Herosection.jsx              # Hero section for landing page
│   │
│   ├── DataState.jsx                     # Handles loading/error/empty data states
│   ├── LikeButton.jsx                    # Like/unlike button with optimistic UI
│   ├── PromptCard.jsx                    # Card for displaying a single prompt summary
│   ├── PromptDetailModel.jsx             # Modal for full prompt details & actions
│   ├── PromptGrid.jsx                    # Responsive grid layout for prompt lists
│   ├── ShareMenu.jsx                     # Share dropdown/menu for prompts
│   └── Toolbar.jsx                       # Action toolbar (filters, sorting, etc.)
│
├── data/                                # Static JSON and seed-style data
│   └── categories.json                  # Category definitions used across the app
│
├── lib/                                 # Server/client-side utilities & configs
│   ├── apiHelpers.js                    # Client helpers for calling API routes
│   ├── authHelper.js                    # Auth utilities (JWT, session helpers)
│   ├── cloudinary.js                    # Cloudinary SDK config & upload helpers
│   ├── env-validation.js                # Environment variable validation (runtime)
│   ├── error-handler.js                 # Centralized error handling helpers
│   ├── prisma.js                        # Prisma client instance (singleton)
│   ├── promptApi.js                     # Higher-level prompt API helpers
│   ├── sendotp.js                       # Nodemailer-based OTP sender
│   └── validation.js                    # Input validation schemas & utilities
│
├── prisma/                              # Prisma ORM configuration
│   └── schema.prisma                    # Database schema (models, relations)
│
├── public/                              # Static public assets served by Next.js
│   └── ...                              # Logos, images, icons, etc.
│
├── services/                            # Business/domain logic (used by routes)
│   ├── likeService.js                   # Like/unlike logic, constraints, counts
│   ├── otpService.js                    # OTP generation, storage, and validation
│   ├── promptService.js                 # Core prompt CRUD and querying logic
│   └── userService.js                   # User profile and account logic
│
├── styles/                              # Global styling
│   └── globals.css                      # Global Tailwind / base styles
│
├── .env                                 # Environment variables (local/dev)
├── .gitignore                           # Git ignore rules
├── Dockerfile                           # Containerization config for deployment
├── eslint.config.mjs                    # ESLint configuration
├── jsconfig.json                        # JS/TS path aliases and compiler options
├── next.config.mjs                      # Next.js configuration
├── package.json                         # Dependencies and npm scripts
├── package-lock.json                    # Locked dependency tree
├── postcss.config.mjs                   # PostCSS configuration
├── prisma.config.ts                     # Prisma CLI / tooling configuration
└── README.md                            # Project documentation (this file)
```

## API Endpoints
### Authentication
- `POST /api/auth` - (Auth route)
- `GET /api/auth/callback` - (Auth callback)
- `POST /api/user/login` - User login
- `POST /api/user/logout` - User logout
- `GET /api/user/me` - Get current user details
- `POST /api/user/send_register_otp` - Send OTP for registration
- `POST /api/user/verify_register_otp` - Verify registration OTP
- `POST /api/user/forgot/send_otp` - Send OTP for password reset
- `POST /api/user/forgot/verify_otp` - Verify password reset OTP
- `POST /api/user/forgot/reset_password` - Reset password
### Prompts
- `GET /api/prompts` - Get all prompts (or generic prompt route)
- `POST /api/prompts/new` - Create a new prompt
- `GET /api/prompts/[id]` - Get prompt details
- `POST /api/prompts/[id]/like` - Like/Unlike a prompt
- `GET /api/prompts/liked` - Get liked prompts
- `GET /api/prompts/mine` - Get user's prompts
- `GET /api/prompts/publicprompt` - Get public prompts
- `GET /api/prompts/privateprompt` - Get private prompts
### Categories
- `GET /api/categories` - Get all categories
### Upload
- `POST /api/upload` - Upload media
### User Profile
- `PUT /api/user/update-profile` - Update user profile



## Technology Stack

- **Framework**: Next.js 15.5.2 (App Router)
- **Runtime**: React 19.1.0
- **Database**: PostgreSQL
- **Authentication**: NextAuth.js, JWT, bcryptjs
- **File Upload**: Cloudinary
- **Email**: Nodemailer
- **Styling**: Tailwind CSS 4
- **Icons**: Lucide React, React Icons

## Key Features

- **User Authentication**
  - Login/Logout with JWT tokens
  - Registration with OTP email verification
  - User profile management

- **Prompt Management**
  - Create prompts with title, category, content, and media
  - Public/Private visibility control
  - Edit and delete prompts (with soft delete support)
  - Media uploads (images/videos) via Cloudinary
  - Category-based organization

- **Prompt Discovery**
  - Browse public prompts with search and filtering
  - Sort by recent or most liked
  - Category filtering
  - Pagination support

- **Like System**
  - Toggle like/unlike functionality
  - One like per user per prompt (enforced)
  - Real-time like count updates
  - Visual feedback for liked prompts

- **User Features**
  - View own prompts (all/public/private)
  - View liked prompts
  - Collections support
  - Share prompts via ShareMenu

- **Media Handling**
  - Cloudinary integration for image/video uploads
  - Multiple media files per prompt
  - Automatic media cleanup on prompt deletion




## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Set up environment variables (create `.env.local`):
   ```env
   # Database
   DATABASE_URL=your_postgresql_connection_string
   
   # Authentication
   JWT_SECRET=your_jwt_secret_key
   # Cloudinary (for media uploads)
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   
   # Email (for OTP)
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASS=your_app_password

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Build for production:
   ```bash
   npm run build
   npm start
   ```
