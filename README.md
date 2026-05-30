# Lync — Professional Networking Platform

A full-featured LinkedIn-style social networking app built with **React 18** and **Firebase 10**.

## Features

- **Auth** — Email/password + Google OAuth sign-in
- **Profiles** — Bio, skills, profile/cover photo upload, education
- **Connections** — Send/accept/decline requests, follow/unfollow
- **News Feed** — Real-time post feed with infinite scroll support
- **Posts** — Create text + image posts, like, comment
- **Messaging** — Real-time private chat between connections
- **Job Board** — Post jobs, apply with resume upload, filter by type
- **Notifications** — Real-time bell with per-type icons
- **Analytics** — Profile views, post reach, engagement charts
- **Search** — Full-text search across people and jobs
- **Settings** — Password change, privacy info, account management

---

## Setup

### 1. Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click **Add project** and follow the steps
3. In **Project Settings → Your Apps**, click the web icon (`</>`) to register a web app
4. Copy the `firebaseConfig` object

### 2. Enable Firebase Services

In your Firebase Console:

- **Authentication** → Sign-in method → Enable **Email/Password** and **Google**
- **Firestore Database** → Create database → Start in **production mode**
- **Storage** → Get started → Start in **production mode**

### 3. Configure the App

Open `src/firebase/config.js` and replace the placeholder values:

```js
const firebaseConfig = {
 VITE_FIREBASE_API_KEY=your_api_key
 VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
 VITE_FIREBASE_PROJECT_ID=your_project_id
 VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
 VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
 VITE_FIREBASE_APP_ID=your_app_id
 VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id
};
```

### 4. Deploy Firestore Rules

Install the Firebase CLI and deploy:

```bash
npm install -g firebase-tools
firebase login
firebase init   # Select Firestore, Storage, Hosting
firebase deploy --only firestore:rules,storage
```

Or paste the contents of `src/firebase/firestore.rules` and `storage.rules` directly into the Firebase Console.

### 5. Create Firestore Indexes

Paste the contents of `firestore.indexes.json` in Firebase Console → Firestore → Indexes, or run:

```bash
firebase deploy --only firestore:indexes
```

### 6. Install & Run

```bash
npm install
npm run dev
```

### 7. Deploy to Firebase Hosting (optional)

```bash
npm run build
firebase deploy --only hosting
```

---

## Project Structure

```
src/
├── firebase/
│   ├── config.js          # Firebase init (edit this first!)
│   ├── services.js        # All Firestore/Storage operations
│   └── firestore.rules    # Security rules
├── contexts/
│   └── AuthContext.jsx    # Auth state + user profile
├── components/
│   ├── layout/            # Navbar, Layout wrapper
│   ├── feed/              # CreatePost, PostCard
│   ├── profile/           # ProfileSidebar, SuggestedPeople
│   ├── messaging/         # ChatWindow
│   ├── notifications/     # NotificationBell
│   └── common/            # Avatar, LoadingSpinner, EmptyState
├── pages/
│   ├── AuthPage.jsx
│   ├── FeedPage.jsx
│   ├── ProfilePage.jsx
│   ├── MessagesPage.jsx
│   ├── JobsPage.jsx
│   ├── PeoplePage.jsx
│   ├── AnalyticsPage.jsx
│   ├── SearchPage.jsx
│   └── SettingsPage.jsx
├── styles/
│   ├── globals.css        # CSS variables, reset, animations
│   └── components.css     # Buttons, cards, inputs, badges
└── App.jsx                # Router with auth guards
```

---

## Data Model

| Collection                         | Key fields                                                                              |
| ---------------------------------- | --------------------------------------------------------------------------------------- |
| `users/{uid}`                      | displayName, bio, skills, connections[], followers[], following[], connectionRequests[] |
| `posts/{id}`                       | authorId, content, imageUrl, likes[], likeCount, commentCount                           |
| `comments/{id}`                    | postId, authorId, content                                                               |
| `connections/{id}`                 | senderId, receiverId, status                                                            |
| `conversations/{id}`               | participants[], lastMessage, unread\_{uid}                                              |
| `conversations/{id}/messages/{id}` | senderId, text                                                                          |
| `jobs/{id}`                        | title, company, type, postedBy, applicantCount                                          |
| `applications/{id}`                | jobId, applicantId, employerId, resumeUrl, status                                       |
| `notifications/{id}`               | userId, type, fromUserId, read                                                          |
| `analytics/{uid}`                  | profileViews, postReach, viewHistory[]                                                  |

---

## Tech Stack

- **React 18** with React Router v6
- **Firebase 10** (Auth, Firestore, Storage)
- **Recharts** for analytics charts
- **date-fns** for time formatting
- **react-hot-toast** for notifications
- **Google Fonts** — Syne (headings) + DM Sans (body)
