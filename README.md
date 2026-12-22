# MediCare — Doctor Appointment Booking

A full-stack appointment booking starter built with React, Vite, Express, MongoDB/Mongoose, JWT, bcrypt, and optional Razorpay Checkout (test mode). It includes patient, doctor, and administrator workflows and a responsive purple-and-white interface.

## Requirements

- Node.js 20.19+ (Vite 8 requirement) and npm
- MongoDB Community Server running locally, or a MongoDB Atlas connection string
- Optional: Razorpay test-mode API keys for online checkout

## Project layout

```text
frontend/  React + Vite client
backend/   Express REST API and Mongoose models
```

## Configure and run

1. Start MongoDB locally, or create a database in MongoDB Atlas.
2. In `backend/`, copy `.env.example` to `.env`. Set `MONGODB_URI` and replace `JWT_SECRET` with a long random value. Set `CLIENT_URL` to the frontend origin if it differs from `http://localhost:5173`.
3. Optionally add Razorpay **test** credentials as `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `backend/.env`. The secret is only read by the backend. Without both values, booking still works but checkout is disabled.
4. In `frontend/`, copy `.env.example` to `.env` if the API is not at `http://localhost:5000/api`.
5. From two terminals, install and start each app:

   ```powershell
   cd backend
   npm install
   npm run dev
   ```

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

   Open the Vite URL (normally `http://localhost:5173`). The backend health check is `http://localhost:5000/api/health`.

   For a production frontend bundle, run `npm run build` from `frontend/`; run the API with `npm start` from `backend/`.

## Demo accounts

With `SEED_SAMPLE_DATA=true` (the local `.env.example` setting), the API creates six sample doctor profiles and accounts. Use any listed email with the sample password to sign in as a doctor:

| Account | Email | Password |
| --- | --- | --- |
| Doctor | `olivia.bennett@medicare.test` | `ChangeMe123!` |
| Doctor | `ethan.cole@medicare.test` | `ChangeMe123!` |
| Doctor | `maya.patel@medicare.test` | `ChangeMe123!` |
| Doctor | `noah.williams@medicare.test` | `ChangeMe123!` |
| Doctor | `sophia.chen@medicare.test` | `ChangeMe123!` |
| Doctor | `lucas.morgan@medicare.test` | `ChangeMe123!` |

The admin account is created from `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` the first time the server starts against that database. The example values are for local testing only; change the email and password before use. Set `SEED_SAMPLE_DATA=false` in production to prevent the demo doctor accounts from being seeded. Patients can register through the site.

## Main API capabilities

- Patient registration/profile and role-checked JWT sign-in
- Doctor directory and profiles, admin doctor CRUD, doctor schedule/profile updates
- Appointment booking with date/day/time validation and a unique database slot lock to prevent duplicate active bookings
- Patient cancellation for unpaid bookings; doctor confirmation/completion; admin appointment and patient views
- Razorpay order creation and HMAC-SHA256 signature verification on the backend
- Admin statistics and verified payment history; doctor appointment statistics and paid earnings

Appointment fees in the sample records are displayed in INR and are sent to Razorpay in paise. Razorpay test mode does not charge real money. Paid appointment cancellation/refunds are not automatic; contact the clinic for support.

## Security and deployment notes

- Keep `backend/.env` private. Never put the Razorpay secret or JWT signing key in a `VITE_` variable.
- Use a unique high-entropy `JWT_SECRET`, HTTPS, a restrictive `CLIENT_URL`, and non-demo credentials in deployments.
- Sample doctor login credentials and the sample admin values are intentionally convenient for local testing. Replace/disable them before exposing an instance publicly.
- The footer email and telephone number are example contact details; update them in `frontend/src/components/SiteLayout.jsx` for your clinic.
- The API validates request payloads and checks user roles and record ownership for protected operations. Payment confirmation only follows a valid Razorpay signature for the appointment's current order.
