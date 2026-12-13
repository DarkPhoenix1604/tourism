# Sierra — Travel Booking Platform

[![CI](https://github.com/DarkPhoenix1604/tourism/actions/workflows/ci.yml/badge.svg)](https://github.com/DarkPhoenix1604/tourism/actions/workflows/ci.yml)

**Live demo:** https://sierra-coi7.onrender.com/ *(hosted on Render's free tier and kept warm by a 10-minute uptime ping, so it should usually load promptly — if it has gone to sleep, the first load may still take a little while to wake up)*

**Stack:** Next.js + TypeScript · Express REST API · MongoDB · Clerk auth · Razorpay payments · Svix-verified webhooks

**Run locally:** `npm install --prefix backend && npm install --prefix sierra`, set the env vars listed under [Installation](#installation), then `npm run dev --prefix backend` and `npm run dev --prefix sierra` → http://localhost:3000


Sierra is a Next.js-based web application designed to simplify the process of booking travel packages. It features a modern UI, user authentication, and integration with a backend API for managing bookings, wishlists, and travel packages.

## Screenshots

<!--
  TODO: Add screenshots of the Explore, Payment, and Bookings pages.
  1. Capture each page from the live demo (https://sierra-coi7.onrender.com/) at desktop width.
  2. Save the PNGs to docs/screenshots/ as explore.png, payment.png, and bookings.png.
  3. Uncomment the <img> lines below (and remove the "Screenshot coming soon" placeholders).
  The <img> tags are commented out for now so the README doesn't show broken images until the files exist.
-->

- **Explore** — _Screenshot coming soon._
  <!-- <img src="docs/screenshots/explore.png" alt="Sierra Explore page" width="100%"> -->
- **Payment** — _Screenshot coming soon._
  <!-- <img src="docs/screenshots/payment.png" alt="Sierra Payment page" width="100%"> -->
- **Bookings** — _Screenshot coming soon._
  <!-- <img src="docs/screenshots/bookings.png" alt="Sierra Bookings page" width="100%"> -->

## Features

- **Explore Packages**: Browse through a variety of travel packages with detailed descriptions and images.
- **Wishlist**: Save your favorite destinations and plan your trips.
- **Bookings**: View and manage your upcoming trips and invoices.
- **Payment Integration**: Book packages and pay online via Razorpay.
- **Authentication**: Secure user login and session management using Clerk, with sign-ups synced to MongoDB through a Svix-verified webhook.
- **Responsive Design**: Optimized for both desktop and mobile devices.

## Tech Stack

- **Frontend**: Next.js, React, Tailwind CSS
- **Backend**: Express.js, MongoDB
- **Authentication**: Clerk (Svix-verified webhook syncs users to MongoDB)
- **Payments**: Razorpay
- **Database**: MongoDB
- **Deployment**: Render (Express serves the API and the Next.js frontend)

## Folder Structure

### Frontend (`sierra/`)
- `app/`: Contains Next.js pages and layouts.
- `components/`: Reusable UI components.
- `lib/`: Utility functions.
- `types/`: TypeScript type definitions.
- `next.config.ts`: Next.js configuration file.
- `tsconfig.json`: TypeScript configuration file.

### Backend (`backend/`)
- `src/models/`: MongoDB schemas for bookings, explore, and wishlist.
- `src/routes/`: API routes for bookings, explore, and wishlist.
- `src/lib/`: Database connection logic.
- `src/index.js`: Entry point for the Express.js server.

## Installation

### Prerequisites
- Node.js
- MongoDB
- Environment variables for Clerk (including `CLERK_WEBHOOK_SECRET` for the Svix-verified webhook) and Razorpay.

### Steps
1. Clone the repository:
   ```bash
   git clone https://github.com/DarkPhoenix1604/tourism.git
   cd tourism
   ```

2. Install dependencies:
   ```bash
   npm install --prefix backend
   npm install --prefix sierra
   ```

3. Set up environment variables:
   - Create `.env` files in `backend/` and `sierra/` directories.
   - Add necessary keys for MongoDB, Clerk, and Razorpay.

4. Seed the database:
   ```bash
   npm run seed --prefix backend
   ```

5. Start the development server:
   ```bash
   npm run dev --prefix sierra
   npm run dev --prefix backend
   ```

6. Open the application:
   Visit [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

### Frontend (`sierra/`)
- `npm run dev`: Start the Next.js development server.
- `npm run build`: Build the Next.js application for production.
- `npm run start`: Start the Next.js production server.
- `npm run lint`: Run ESLint checks.

### Backend (`backend/`)
- `npm run dev`: Start the Express.js development server.
- `npm run seed`: Seed the database with sample data.
- `npm run start`: Start the Express.js production server.

## Development

Run the backend tests with:

```bash
npm test --prefix backend
```