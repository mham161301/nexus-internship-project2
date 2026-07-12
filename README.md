# Nexus – Investor & Entrepreneur Collaboration Platform

Full-stack build covering **Week 1** (Setup & Core Backend) and **Week 2**
(Collaboration & Document Handling) of the internship task. Week 3
(Payments, extra security hardening, deployment polish) is intentionally
not included per scope.

Stack: **React (Vite) + Node.js/Express + MongoDB + Socket.IO (WebRTC signaling)**.
The frontend here is a fresh build (not the forked repo) but keeps the same
navy branding and page structure the task describes.

---

## Project structure

```
nexus-platform/
├── backend/
│   ├── server.js                  Express app entry + Socket.IO server
│   ├── src/
│   │   ├── config/db.js           MongoDB connection
│   │   ├── config/upload.js       Multer disk storage config
│   │   ├── models/                User, Meeting, Document schemas
│   │   ├── middleware/auth.js     JWT protect() + role authorize()
│   │   ├── controllers/           Route logic (auth, users, meetings, documents)
│   │   ├── routes/                Express routers
│   │   └── sockets/signalingServer.js   WebRTC offer/answer/ICE relay
│   └── uploads/                   Uploaded documents & signature images
└── frontend/
    └── src/
        ├── context/AuthContext.jsx    JWT session state
        ├── services/api.js            Axios instance w/ auth header
        ├── services/socket.js         Socket.IO client
        ├── components/                Navbar, ProtectedRoute
        └── pages/                     Login, Register, Dashboard,
                                        Meetings, Documents, VideoCall
```

---

## Running it locally

### 1. Backend

```bash
cd backend
cp .env.example .env      # edit MONGO_URI / JWT_SECRET if needed
npm install
npm run dev                # nodemon, http://localhost:5000
```

Requires a MongoDB instance — either local (`mongod`) or a free
[MongoDB Atlas](https://www.mongodb.com/atlas) cluster (paste its
connection string into `MONGO_URI`).

### 2. Frontend

```bash
cd frontend
cp .env.example .env       # VITE_API_URL=http://localhost:5000
npm install
npm run dev                 # http://localhost:5173
```

Open two browser windows (or one normal + one incognito), register one
account as **investor** and one as **entrepreneur**, and you can schedule a
meeting between them, accept it, and join the video call room together.

---

## Weekly documentation of work done

### Week 1 – Setup & Core Backend Foundations

**Milestone 1: Environment setup**
- Backend scaffolded with Node.js + Express + Mongoose (MongoDB).
- CORS configured against the frontend origin; JSON body parsing enabled.
- `/api/health` route added for quick connectivity checks.
- Frontend scaffolded with React + Vite, React Router, Axios; Vite dev
  proxy forwards `/api` and `/uploads` to the backend so no CORS issues
  during local dev.

**Milestone 2: Authentication & Profiles**
- `User` model with bcrypt password hashing (`pre('save')` hook) and role
  enum (`investor` / `entrepreneur`).
- JWT-based auth: `POST /api/auth/register`, `POST /api/auth/login`,
  `GET /api/auth/me`.
- `protect` middleware verifies the token and loads `req.user`; `authorize`
  middleware restricts routes by role.
- Profile fields split by role: investors get `investmentHistory` /
  `investmentPreferences`, entrepreneurs get `startupHistory` /
  `currentStartup`. Shared fields: `bio`, `avatarUrl`.
- `PUT /api/users/me` lets a user update their own profile;
  `GET /api/users/:id` and `GET /api/users?role=` support viewing others
  and listing by role (used to populate the "who can I meet" dropdown).
- Frontend: `AuthContext` holds the session, persists the JWT in
  `localStorage`, and auto-attaches it to every Axios request. Login,
  Register, and a Dashboard with an editable bio field are wired end-to-end.

### Week 2 – Collaboration & Document Handling

**Milestone 3: Meeting Scheduling (backend + frontend)**
- `Meeting` model stores organizer, participant, time range, status
  (`pending/accepted/rejected/cancelled`), and a `roomId` generated once a
  meeting is accepted.
- **Conflict detection**: `hasConflict()` in `meetingController.js` checks
  for any existing pending/accepted meeting (for either party) whose time
  range overlaps the requested one, both at creation time and again at
  accept time (in case something else got booked in between).
- Routes: create, list mine, accept/reject (`PATCH /:id/respond`), cancel.
- Frontend `Meetings` page: a form to schedule against the opposite role,
  a list of meetings with accept/reject/cancel actions, and a "Join call"
  link once accepted.
- **Calendar view**: added `react-big-calendar` (with `date-fns` as the
  localizer) as `components/MeetingCalendar.jsx`. A List/Calendar toggle
  on the Meetings page switches between the plain list and a week/month/
  day calendar with color-coded events by status; clicking an event opens
  a detail panel with the same accept/reject/join actions as the list.

**Milestone 4: Video Calling (WebRTC signaling)**
- Socket.IO server (`signalingServer.js`) authenticates each socket with
  the same JWT, then relays `join-room`, `signal` (SDP offers/answers +
  ICE candidates), `toggle-media`, and `leave-room` events scoped to a
  meeting's `roomId`. It does not touch media itself — pure signaling relay.
- Frontend `VideoCall` page implements the peer connection: grabs local
  camera/mic via `getUserMedia`, creates an `RTCPeerConnection` with a
  public STUN server, exchanges offer/answer/ICE through the socket, and
  renders local + remote video tiles. Mic/camera toggle buttons and a
  leave-call button are included.
- Known limitation (documented, not silently skipped): this is a 1:1 mesh
  connection with a STUN-only ICE config — fine on most networks, but a
  TURN server would be needed for reliable connectivity behind strict
  NATs/firewalls. Flagging this as a Week 3+/production concern.

**Milestone 5: Document Processing Chamber**
- `Document` model tracks uploader, sharing list, version, status
  (`draft/pending_signature/signed/archived`), and an embedded `signature`
  object (signer, signature image path, timestamp).
- Multer disk storage (`config/upload.js`) restricts to
  pdf/doc/docx/png/jpg/jpeg, 10MB limit, random filenames to avoid
  collisions; files served statically from `/uploads`.
- Routes: upload, list mine/shared, get one (with an access check), sign
  (uploads a signature image and flips status to `signed`), delete
  (uploader-only, also removes the file from disk).
- Frontend `Documents` page: upload form with a multi-select "share with"
  list, a document list showing status/uploader/version, inline sign flow
  (pick a signature image, confirm), and a view/download link that opens
  the stored file directly.
- **Inline PDF preview**: added `react-pdf` as `components/PdfPreview.jsx`.
  Any document with `fileType === 'application/pdf'` gets a "Preview PDF"
  toggle that renders the first page inline (with next/prev page controls
  for multi-page files) instead of forcing a full download to view it.

---

## What's deliberately left for Week 3 (not built here, per scope)

(Both the calendar-view and PDF-preview gaps noted in earlier drafts of
this README are now closed — see the Milestone 3 and Milestone 5 notes
above.)

- Payment section (Stripe/PayPal sandbox, transaction history).
- Extra security hardening: input sanitization middleware, 2FA mockup.
- Production deployment (Vercel + Render/Heroku/AWS) and Swagger/Postman
  API docs.

## Notes on what would need attention before treating this as production-ready

- Rate limiting / brute-force protection on `/api/auth/login`.
- Input validation library (e.g. `express-validator`, already listed as a
  dependency but not yet wired into every route) for stricter request
  validation beyond the manual checks in each controller.
- A TURN server for the video call to work reliably across all networks.
- Refresh tokens (current JWT is a single long-lived token).
