
# 🍕 PizzaHub – Food Ordering Platform

PizzaHub is a full-stack food ordering platform where customers can explore pizza items, place orders, and manage their accounts. Vendors can manage their menu items and orders, while admins can manage the overall platform.

## 🌐 Live Demo

**Live Website:** https://pizzahub-client-teal-nine.vercel.app

## 📂 Project Repositories

- **Frontend:** https://github.com/rabbicodes/pizzahub-client
- **Backend:** https://github.com/rabbicodes/pizzahub-server

## 🚀 Technologies Used

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- Better Auth
- Stripe
- MongoDB
- Lucide React

### Backend
- Node.js
- Express.js
- MongoDB
- Stripe
- JSON Web Token (JWT)
- ImgBB API

## ✨ Features

- User authentication and Google login
- Browse pizza menu items
- Customer order management
- Vendor dashboard
- Vendor menu item management
- Admin dashboard
- User management
- Order management
- Premium vendor subscription with Stripe
- Image upload using ImgBB
- Responsive user interface

## 🛠️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/rabbicodes/pizzahub-client.git
```

### 2. Navigate to the Project

```bash
cd pizzahub-client
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env.local` file in the frontend project and add:

```env
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=your_better_auth_secret

NEXT_PUBLIC_SERVER_URL=http://localhost:5000
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000

MONGODB_URI=your_mongodb_connection_string
MONGODB_DATABASE=PizzaHub

GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
```

### 5. Run the Development Server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

### 6. Build for Production

```bash
npm run build
```

## 🔐 Authentication

PizzaHub uses Better Auth for authentication.

- Email and password authentication
- Google authentication
- JWT-based API authentication
- Backend JWT verification using JWKS

Make sure the backend `AUTH_ISSUER` matches the frontend `BETTER_AUTH_URL`.

## 💳 Payment Integration

Stripe is integrated for the Premium Vendor subscription system.

- Stripe Checkout
- Premium vendor subscription
- Backend payment verification
- Subscription status management

Customer pizza orders do not use Stripe payment.

## ☁️ Deployment

The frontend is deployed on Vercel.

**Live URL:** https://pizzahub-client-teal-nine.vercel.app

For production deployment, configure all required environment variables in the Vercel project settings.

## 🔒 Security

- Keep secret keys in environment variables.
- Never expose MongoDB credentials.
- Never expose Stripe secret keys.
- Keep Google Client Secret private.
- Use backend authentication and authorization for protected APIs.

---

**Developed for Assignment 9 – PizzaHub**
