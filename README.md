# SafeGuard 🛡️
> **"If I stop responding, SafeGuard responds for me."**

SafeGuard is an end-to-end, functional personal safety companion built for solo travelers, hostel students, night-shift workers, and anyone commuting alone. Unlike passive panic buttons that require users to reach for their phone during an incident, SafeGuard actively watches for missed check-ins and automatically escalates to emergency contacts when the user becomes unresponsive.

---

## 🌟 The Core Problem & Solution

* **The Problem:** If a solo traveler becomes incapacitated, loses consciousness, or is prevented from reaching their phone, trusted contacts will never know that something is wrong.
* **The Solution:** A scheduled safety check-in loop. If the user confirms "I'M SAFE", tracking continues. If the user misses a check-in and fails to respond during the grace period, **SafeGuard automatically escalates to SOS, generates cryptographically secure emergency tracking tokens, and notifies trusted contacts with live GPS coordinates and Leaflet maps.**

```text
START JOURNEY
      ↓
MONITOR LOCATION (Leaflet / Browser GPS)
      ↓
CHECK-IN DUE ("ARE YOU SAFE?")
      ↓
Did user respond?
   ↙          ↘
 YES          NO (Grace Period Timer)
  ↓            ↓
Continue    Warning & Chime
               ↓
        Still no response?
            ↙       ↘
          YES       NO
           ↓         ↓
     "I'M SAFE"   AUTO SOS ESCALATION
           ↓         ↓
       Continue   Alert trusted contacts (Email / Token)
                     ↓
                  Secure Emergency Page (/emergency/:token)
                     ↓
                  User confirms safety & resolves emergency
```

---

## 🚀 Key Features

1. **Authentication & Session Persistence:**
   - Secure sign-up, login, and JWT session handling.
   - Built-in 1-click **Judge Demo Login** for instant evaluation.

2. **Trusted Contacts Manager (Max 5):**
   - Add, edit, remove, and toggle contacts.
   - Assign priority order and relationship tags (Family, Partner, Friend, Roommate).

3. **Safety Journey State Machine:**
   - States: `ACTIVE` → `CHECK_IN_REQUIRED` → `SOS_TRIGGERED` → `RESOLVED` / `CANCELLED`.
   - Dynamic destination and arrival time tracking.

4. **Real Browser Geolocation & Leaflet Maps:**
   - Real-time `navigator.geolocation.watchPosition` with GPS accuracy radius circle and coordinate breadcrumbs.
   - 1-click external navigation to Google Maps / Apple Maps.

5. **Accidental-Proof 3-Second Hold SOS:**
   - Radial SVG progress fill requiring a continuous 3-second hold to trigger emergency mode.

6. **Automated Server-Side Escalation Watcher:**
   - Background engine polling active sessions every 5s. If a grace period expires without user confirmation, it automatically escalates to `SOS_TRIGGERED`.

7. **Token-Secured Emergency Contact Portal (`/emergency/:token`):**
   - Publicly accessible strictly via 256-bit random security tokens sent to contacts.
   - Zero credential leaks (only shows user name, trigger reason, live Leaflet map, and call button).

8. **Safety History & Audit Timeline:**
   - Granular chronological logging of every event (Journey started → GPS updated → Check-in requested → Response received → Auto-escalated → Emergency resolved).

9. **Hackathon Judge Demo Suite:**
   - Instant simulation controls: Fast-forward check-in, simulate missed check-in auto-escalation, live GPS walking movement, and notification inspection logs.

---

## 🛠️ Tech Stack

- **Backend:** Node.js, Express 5, Better-SQLite3 (Relational SQLite schema with WAL mode & foreign keys), JWT, BcryptJS, Resend / Nodemailer.
- **Frontend:** React 19, Vite, Leaflet, Lucide Icons, Custom Vanilla CSS Safety Design System.
- **Security:** Strict authorization, password hashing, token-based emergency access, sanitized public payloads.

---

## 🏃 Quick Start & Running Locally

### 1. Install Dependencies
```bash
npm install
```

### 2. Build Frontend Bundle
```bash
npm run build
```

### 3. Start Full-Stack Server
```bash
npm start
```
The application will be live at **`http://localhost:3000`**.

### 4. Run Automated Backend & E2E Verification Tests
```bash
node test/api-test.js
node test/e2e-http-test.js
```

---

## 🎬 Hackathon 60-Second Demo Script for Judges

1. **Open `http://localhost:3000`**: Click **"Instant Judge Demo Account"** to immediately sign in.
2. **Review Contacts**: Click **"Contacts"** tab to see your trusted contact (*Mom*).
3. **Start Journey**: Return to Dashboard, click **"START SAFETY SESSION"**, enter `College → Home`, choose `Lightning Demo Mode: Every 30 seconds`, and start.
4. **Inspect Live Map**: View real-time GPS coordinates and Leaflet map tracking.
5. **Simulate Missed Check-In**:
   - Click floating **"Judge Demo Mode"** → **"Open Controls"**.
   - Click **"2. Simulate Missed Check-In Escalation"**.
   - The UI immediately flips to 🔴 **SOS ACTIVE**.
6. **Open Contact Emergency Link**: Switch to **"Dispatched Emails & Tokens"** tab in the demo modal and click **"Open as Mom"**.
7. **Inspect Trusted Contact Page**: See live emergency status, exact GPS coordinates on Leaflet map, and direct phone link.
8. **Resolve Emergency**: Return to Dashboard, click **"I'M SAFE — RESOLVE EMERGENCY"**, check confirmation, and resolve.
9. **Inspect History**: Click **"History"** tab and open the session timeline to view all database audit records.

---

## ⚖️ Ethical Responsibility Disclaimer

SafeGuard is a personal safety assistance tool and does not replace emergency dispatch services (e.g. 911 / 112 / police / ambulance).