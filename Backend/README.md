# To-Do List Backend

Backend foundation for the offline-first To-Do List application.

## Stack

- Node.js 20 or newer
- Express
- PostgreSQL (pg)
- JWT authentication
- bcrypt password hashing
- Zod request validation
- Helmet and express-rate-limit

## Setup

1. Install Node.js 20 or newer.
2. Run npm install from this directory.
3. Copy .env.example to .env.
4. Configure the PostgreSQL connection string and strong authentication secrets.
5. Start the development server with npm run dev after the server entry point is implemented.

## Architecture

The browser continues to work offline using the existing IndexedDB storage. When connected, the frontend sync manager communicates with this API. PostgreSQL stores account-owned cloud data.

Never commit the real .env file or production credentials.
