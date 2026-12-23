# MediCare — Doctor Appointment Booking

A full-stack appointment booking starter built with React, Vite, Express, MongoDB/Mongoose, JWT, and bcrypt. It includes patient, doctor, and administrator workflows and a responsive purple-and-white interface.

## Requirements

- Node.js 20.19+ (Vite 8 requirement) and npm
- MongoDB Community Server running locally, or a MongoDB Atlas connection string

## Project layout

```text
frontend/  React + Vite client
backend/   Express REST API and Mongoose models
```

## Configure and run

1. Start MongoDB locally, or create a database in MongoDB Atlas.
2. In `backend/`, copy `.env.example` to `.env`. Set `MONGODB_URI` and replace `JWT_SECRET` with a long random value. Set `CLIENT_URL` to the frontend origin if it differs from `http://localhost:5173`.
3. In `frontend/`, copy `.env.example` to `.env` if the API is not at `http://localhost:5000/api`.
4. From two terminals, install and start each app:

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
- Patient-owned demo payment processing with UPI, card, and net banking options
- Admin statistics and demo payment history; doctor appointment statistics and demo payment totals

## Demo payments

The payment screen is clearly labeled **DEMO PAYMENT MODE**. It offers UPI, credit/debit card, and net banking selections, but does not connect to a financial institution and does not transfer real money. No Razorpay account or API credentials are required.

From a patient account, book an appointment and select **Pay now** in the Patient Dashboard. Choose a method and select **Confirm Payment**. Use **Simulate a declined payment** to view the failure flow; uncheck it to record a successful demo payment. Both results are written to the appointment in MongoDB. A paid appointment cannot be paid a second time; failed demo payments can be retried.

## Security and deployment notes

- Keep `backend/.env` private and never put `JWT_SECRET` in a `VITE_` variable.
- Use a unique high-entropy `JWT_SECRET`, HTTPS, a restrictive `CLIENT_URL`, and non-demo credentials in deployments.
- Sample doctor login credentials and the sample admin values are intentionally convenient for local testing. Replace/disable them before exposing an instance publicly.
- The footer email and telephone number are example contact details; update them in `frontend/src/components/SiteLayout.jsx` for your clinic.
- Demo payment results are for local/educational use only; they are not proof of funds received and must not be used in production.
- The API validates payment requests, checks patient ownership, uses the appointment amount from MongoDB, and prevents duplicate paid status.
