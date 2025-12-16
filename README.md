# Promteplat - Prompt Platform

A Next.js-based platform for creating, browsing, and managing AI prompts.

## Project Structure

```
promptplat/
│
├── app/                            # Next.js App Router directory
│   ├── api/                        # API Routes
│   │   ├── categories/             # Category endpoints
│   │   ├── prompts/                # Prompt management endpoints
│   │   ├── upload/                 # File upload endpoints
│   │   └── user/                   # User & Auth endpoints
│   │
│   ├── create-prompt/              # Create prompt page
│   ├── legal/                      # Legal pages
│   ├── myprompt/                   # User's prompts pages
│   ├── public-prompts/             # Public prompts listing
│   ├── user/                       # User profile/auth pages
│   ├── layout.jsx                  # Root layout
│   ├── loading.jsx                 # Loading state
│   └── page.jsx                    # Home page
│
├── components/                     # React components
│   ├── shared/                     # Shared components (Navbar, Footer, Provider)
│   ├── ui/                         # UI components (Hero, Features, Trending)
│   ├── DataState.jsx               # Data state handler
│   ├── LikeButton.jsx              # Like button component
│   ├── PromptCard.jsx              # Prompt display card
│   ├── PromptDetailModel.jsx       # Prompt detail modal
│   ├── PromptGrid.jsx              # Grid layout for prompts
│   ├── ShareMenu.jsx               # Share menu
│   └── Toolbar.jsx                 # Action toolbar
│
├── lib/                            # Libraries and utilities
│   ├── apiHelpers.js               # API helper functions
│   ├── authHelper.js               # Auth helpers
│   ├── cloudinary.js               # Cloudinary configuration
│   ├── env-validation.js           # Environment variable validation
│   ├── error-handler.js            # Error handling utilities
│   ├── prisma.js                   # Prisma client instance
│   ├── promptApi.js                # Prompt API utilities
│   ├── sendotp.js                  # OTP sending utility
│   └── validation.js               # Input validation helpers
│
├── prisma/                         # Database ORM
│   └── schema.prisma               # Prisma schema definition
│
├── public/                         # Static assets
│
├── services/                       # Business logic services
│   ├── likeService.js              # Like functionality logic
│   ├── otpService.js               # OTP logic
│   ├── promptService.js            # Prompt logic
│   └── userService.js              # User logic
│
├── styles/                         # Global styles
│
├── .env                            # Environment variables
├── .gitignore                      # Git ignore file
├── eslint.config.mjs               # ESLint config
├── jsconfig.json                   # JS Config
├── next.config.mjs                 # Next.js config
├── package.json                    # Dependencies and scripts
├── postcss.config.mjs              # PostCSS config
└── README.md                       # Documentation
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
