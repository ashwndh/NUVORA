# NUVORA — Luxury Watch E-Commerce Platform

A full-stack luxury watch e-commerce web application built with the **MERN Stack** (MongoDB, Express.js, React.js, Node.js) and deployed on **AWS EC2**.

🌐 **Live Demo:** [novora.world](https://novora.world)

---

## Key Features

### User Storefront
- **Authentication:** JWT-based auth, Google OAuth, OTP verification, and password management
- **Catalog & Navigation:** Real-time search, multi-criteria filtering (category, brand, price), sorting, and URL-synced navigation
- **Cart & Wishlist:** Variant/strap selection, stock validation, persistent wishlist, and one-click buy again
- **Payments & Wallet:** Razorpay online payments, Cash on Delivery (COD), optional partial wallet deduction, retry payment flow, and coupon discounts
- **Orders & Returns:** Order tracking, PDF invoice download, cancellation workflow, 24-hour return requests, automated wallet refunds, and referral rewards

### Admin Portal
- **Dashboard & Analytics:** Real-time revenue, order metrics, and sales charts
- **Management:** Products & variants, categories, brands, coupons, offers, users, orders, and return approvals
- **Sales Reports:** Custom date-range filtering with cancellation/return tracking and **PDF / Excel** export

---

## Tech Stack

- **Frontend:** React.js, Vite, Tailwind CSS, Redux Toolkit
- **Backend:** Node.js, Express.js, MongoDB, Mongoose
- **Payments & Storage:** Razorpay API, AWS S3 (Presigned URLs)
- **Deployment:** AWS EC2, Nginx (Reverse Proxy + SSL), PM2

---

## Local Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/ashwndh/NUVORA.git
   cd NUVORA
   ```

2. **Backend setup**
   ```bash
   cd backend
   npm install
   # Configure your .env file (MONGO_URI, JWT secrets, Razorpay, AWS S3, etc.)
   npm run dev
   ```

3. **Frontend setup**
   ```bash
   cd ../frontend
   npm install
   # Configure your .env file (VITE_API_URL, etc.)
   npm run dev
   ```

---

## Author

**Aswanth M**  
- GitHub: [@ashwndh](https://github.com/ashwndh)  
- LinkedIn: [Aswanth M](https://www.linkedin.com/in/aswanth-m-88b8a0327/)
