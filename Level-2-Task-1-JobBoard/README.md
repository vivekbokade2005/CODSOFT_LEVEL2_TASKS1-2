# CareerConnect — CodSoft Level 2 Job Board

A beginner-friendly full-stack job board built with React, Vite, Express, MongoDB, JWT authentication and Multer resume uploads.

## Features
- Home page with featured jobs and latest listings
- Job listings with keyword, location and job-type filters
- Individual job detail page
- Candidate and employer registration/login
- Employer dashboard: profile, create/edit/delete own jobs, view applicants
- Candidate dashboard: profile management and application history
- Job application form with PDF/DOC/DOCX resume upload
- Application status updates (Applied, Reviewing, Shortlisted, Rejected)
- In-app notifications and optional email notifications through SMTP
- Responsive layout

## Requirements
- Node.js 18+ (20 LTS recommended)
- MongoDB Atlas account (free tier) or local MongoDB
- VS Code

## 1. Start MongoDB
Create a free MongoDB Atlas cluster, create a database user, allow your IP in Network Access, and copy the Node.js connection string.
Replace `<password>` and use a database name such as `careerconnect`.

## 2. Configure backend
Open a terminal in the `server` folder:
```bash
npm install
```
Copy `.env.example` to `.env` and set:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_URL=http://localhost:5173
```
Email is optional. To enable email notifications, fill SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and EMAIL_FROM. Without SMTP, in-app notifications still work.

Start backend:
```bash
npm run dev
```
Expected: `Server running on port 5000` and `MongoDB connected`.

## 3. Start frontend
Open a SECOND terminal in the `client` folder:
```bash
npm install
npm run dev
```
Open the URL Vite prints (normally http://localhost:5173).

## 4. First-time demo
1. Register one account with role **Employer** and post a job.
2. Register another account with role **Candidate**.
3. Open the job, submit an application and upload a resume.
4. Sign in as employer and update the candidate's application status.
5. Sign in as candidate and check Dashboard / Notifications.

## 5. Important notes
- This is a portfolio/internship demo. Use test accounts and non-sensitive sample resumes.
- Do not publish `.env`, passwords, JWT secrets or real applicant data to GitHub.
- Resume files are stored in `server/uploads` locally. For production, use cloud object storage.
- Email delivery needs SMTP credentials; application and in-app notifications work without them.
- A real payment system is not needed for this job board task.

## 6. GitHub and deployment
Push the source code to your separate CodSoft task repository. Do not commit `server/.env`, `node_modules`, or uploaded resumes.
For deployment, deploy the Express server to a Node hosting provider and the React client to Netlify/Vercel. Set the frontend `VITE_API_URL` to your deployed API URL and set backend environment variables on the hosting provider. Configure `CLIENT_URL` to the deployed frontend URL. Configure persistent file storage or cloud storage before accepting real resumes.
