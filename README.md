# ExamPro: Online Examination Portal

Full-stack MERN exam platform with a public landing page and separate Admin, Teacher and Student dashboards.

**Stack:** React + Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide, react-hot-toast | Node.js, Express, JWT, bcrypt (bcryptjs), express-validator, helmet, rate limiting, PDFKit | MongoDB Atlas + Mongoose

## Run locally

Requirements: Node.js 18+, a free MongoDB Atlas cluster.

```bash
# 1. Backend
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env  (then fill in MONGO_URI and JWT_SECRET)
npm run seed:admin          # creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD in .env
npm run dev                 # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm run dev                 # http://localhost:5173
```

## First-run walkthrough (test every feature)

1. Open `http://localhost:5173`. The landing page loads first.
2. Log in as the seeded admin. Go to **User management > Add user** and create a **Teacher**.
3. Log out, log in as the teacher. **My exams > New exam** (set the window so it is open now), then **Questions > Add question** a few times, then **Publish**.
4. Log out. **Get Started** to register a student, then open **Exams > Start exam**. Answer, mark for review, submit.
5. See the result and answer review, download the PDF. Log in as teacher/admin to see submissions and charts.

## Security design

- Public registration only creates **students**. Admins are created by `npm run seed:admin` (server-side, env credentials); teachers/admins are created by an admin.
- `correctIndex` is `select: false` in the Question model and is never sent to students before submission. Review data is returned only after a result exists.
- Question and option order are shuffled **on the server** per attempt and stored on the attempt. The browser only sends the position it picked.
- The timer is enforced on the server: `expiresAt` is set when the attempt starts, answer saves after it are rejected, a 60 s background job auto-submits abandoned attempts, and the client syncs to the server clock.
- Duplicate submissions are blocked by a unique `(exam, student)` index and an atomic `findOneAndUpdate` status flip.
- JWT auth, role middleware, helmet, CORS allow-list, rate limits, NoSQL-operator sanitizing, input validation, hashed passwords (bcrypt cost 12).
- Questions and scoring settings lock once any student has attempted the exam.

## API summary

Auth: `POST /api/auth/register|login|logout|forgot-password`, `POST /api/auth/reset-password/:token`, `GET /api/auth/me`
Public: `GET /api/public/stats`, `GET /api/public/exams`, `POST /api/public/contact`
Admin: `GET/POST /api/admin/users`, `PUT/DELETE /api/admin/users/:id`, `GET /api/admin/analytics`, `GET /api/admin/results`, `POST /api/admin/exams` (+ all teacher exam/question routes below)
Teacher: `GET/POST /api/teacher/exams`, `PUT/DELETE /api/teacher/exams/:id`, `GET /api/teacher/exams/:id/questions`, `POST /api/teacher/questions`, `PUT/DELETE /api/teacher/questions/:id`, `GET /api/teacher/submissions`, `GET /api/teacher/stats`
Student: `GET /api/student/dashboard|exams|history|results`, `GET /api/student/exams/:id`, `POST /api/student/exams/:id/start`, `POST /api/student/attempts/:id/answers`, `POST /api/student/attempts/:id/submit`, `GET /api/student/results/:id[/pdf]`

## Deployment

**Database:** MongoDB Atlas > Network Access: allow `0.0.0.0/0` (or Render's IPs) > copy the connection string.

**Backend on Render** (New > Web Service, root directory `backend`)
- Build command: `npm install`  |  Start command: `npm start`
- Env vars: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `CLIENT_URL=https://your-frontend.vercel.app` (comma-separate multiple origins, no trailing slash)
- Create the admin once from the Render **Shell**: set `ADMIN_EMAIL`/`ADMIN_PASSWORD`, run `npm run seed:admin`, then remove the password variable.

**Frontend on Vercel** (root directory `frontend`, framework Vite)
- Build command: `npm run build`  |  Output: `dist`
- Env var: `VITE_API_URL=https://your-backend.onrender.com/api`
- `vercel.json` (and `public/_redirects` for Render static sites) handle SPA routing.

## Notes

- `bcryptjs` is used (same bcrypt algorithm, pure JS) so installs work on Windows without native build tools.
- Forgot-password logs the reset link on the server (and returns it in development). Plug Nodemailer/SendGrid into `authController.forgotPassword` to email it.
- Footer contact details, social links, testimonials and landing statistics fallback are clearly marked placeholders/samples. Replace them with real content.
- Total marks are calculated from per-question marks rather than typed in separately, so they can never disagree with the questions.
- Updated for deploymen
- Deployment update
