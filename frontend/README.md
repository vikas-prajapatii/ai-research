# Noir Ask Frontend

React + Vite single-page application for **Noir Ask**, the AI-powered document research platform.

## Quick start

```sh
npm install
npm run dev
```

Start the Spring Boot backend on port `5000`. Vite proxies `/api` requests to `http://localhost:5000` (see `vite.config.js`). Restart the dev server after changing Vite configuration or installing dependencies. The default frontend address is `http://localhost:5173`.

## Routes & Authentication Flows

- `/`: renders the landing page when signed out, or the protected research `Dashboard` when signed in (redirecting to `/verify-email` if `user.emailVerified === false`).
- `/register`: full name (max 120 chars), email, password (`10–72` chars), and confirmation. Includes `PasswordStrengthMeter` (live Weak / Medium / Strong visual color indicator and rules checklist) and `GoogleAuthButton`. Registration returns an access token, creates the default workspace, and sends a 6-digit verification OTP email.
- `/verify-email`: 6-digit email OTP verification screen (`POST /api/v1/auth/verify-email` and `POST /api/v1/auth/resend-otp`) gated for unverified accounts before entering `/app`.
- `/login`: email/password login and Google Sign-In (`POST /api/v1/auth/login` and `POST /api/v1/auth/google`), with a **Forgot password?** link to `/forgot-password`.
- `/forgot-password`: requests a single-use 15-minute password reset email (`POST /api/v1/auth/forgot-password`).
- `/reset-password`: accepts the email `?token=...` query parameter and sets a new password with `PasswordStrengthMeter` (`POST /api/v1/auth/reset-password`).
- `/app` (and `/app/workspaces/:workspaceId`, `/app/workspaces/:workspaceId/chats/:chatId`): protected research dashboard. `/welcome` redirects to `/app`.
- `/app/profile`: user profile details and password change form.

The JWT access token is saved in `localStorage` and restored into Redux on startup. Before rendering protected routes, `SessionBootstrap` fetches `GET /api/v1/users/me` (with fallback to `/api/v1/auth/me`) to restore the current user and workspace count. Connection failures offer a retry; logout and authenticated `401` responses clear the token and reset Redux state. The backend has no refresh endpoint.

## Configuration

See `.env.example`:

- `VITE_API_BASE_URL` defaults to `/api/v1`. For a separately hosted backend, set its public URL including `/api/v1` and allow the frontend origin through the backend's `CORS_ALLOWED_ORIGINS`. Production hosting must support SPA fallback to `index.html`, and proxy `/api` when using the default relative base URL.
- `VITE_GOOGLE_CLIENT_ID` (optional): Google OAuth Web Client ID (must match the backend `GOOGLE_CLIENT_ID`) to enable **Continue with Google**. Never put secrets in `VITE_` variables.

## Stack

React 19, Vite, React Router, Redux Toolkit and React Redux, Axios, Tailwind CSS, JavaScript shadcn/ui primitives, Lucide React, React Hook Form, Zod, Sonner, `@react-oauth/google`, and `react-markdown`. AI provider, SMTP, and storage credentials remain on the backend.

## Verify

```sh
npm run build
npm run lint
```

## Research Dashboard

The left sidebar lists workspaces and conversations, with validated forms for creating each. Workspace and chat selection are reflected in the URL. The mobile sidebar uses a keyboard-accessible modal drawer. The conversation area supports questions, safely rendered Markdown answers, PDF uploads, attachment selection, processing status, retrying failed ingestion, loading older messages, and cited source excerpts. Answers use the backend's full JSON response (`POST /api/v1/chats/{chatId}/messages`).

PDF upload posts multipart data to `/workspaces/{wsId}/documents`, then attaches the returned document ID to the current chat. If attachment fails, the saved PDF stays available in **Sources**. With no chat attachments, the backend searches the entire workspace. Server-configured size, page, and quota limits are surfaced from backend errors rather than hardcoded.

Chat changes cancel pending client requests. Because the backend saves user questions before generating answers, a timeout or navigation can leave a stored turn; refresh history before resubmitting. Structured citation metadata (`documentId`, `chunkIndex`, `pageNumber`, `charStart`, `charEnd`, `score`) is returned by message creation and retained in Redux state for the signed-in session (cleared on logout). Older loaded messages retain their answer text and `[n]` citation markers.

## State and API Flow

```text
Component dispatches action -> async thunk calls Axios -> slice handles pending/fulfilled/rejected -> component reads Redux state via useSelector
```

- `src/store/index.js` registers `auth`, `workspace`, `chat`, and `document` reducers.
- `src/store/api.js` contains the shared Axios instance (`baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1"`), JWT `Authorization: Bearer` interceptor, and `401` session-expiry handling.
- Each store feature has a `*Thunk.js` file and a `*Slice.js` file.
- Document endpoints use `/workspaces/{wsId}/documents` for upload/listing and `/documents/{docId}` (plus `/content`, `/download`, `/retry`) for individual documents. The source library supports search, status filtering, preview, original PDF links, processing retry, and confirmed permanent deletion.

## Source Organization

```text
src/
├── main.jsx
├── lib/utils.js
├── styles/tailwind.css
├── app/
│   ├── AppRouter.jsx
│   └── SessionBootstrap.jsx
├── components/ui/
│   ├── button.jsx
│   ├── dialog.jsx
│   ├── input.jsx
│   ├── label.jsx
│   └── textarea.jsx
├── pages/
│   ├── auth/
│   │   ├── AuthForm.jsx
│   │   ├── AuthPage.jsx
│   │   ├── AuthStory.jsx
│   │   ├── ForgotPasswordPage.jsx
│   │   ├── GoogleAuthButton.jsx
│   │   ├── PasswordField.jsx
│   │   ├── PasswordStrengthMeter.jsx
│   │   ├── ResetPasswordPage.jsx
│   │   ├── VerifyEmailPage.jsx
│   │   └── authSchema.js
│   ├── home/
│   │   ├── Arrow.jsx
│   │   ├── HomeClosing.jsx
│   │   ├── HomeFeatures.jsx
│   │   ├── HomeHero.jsx
│   │   ├── HomePage.jsx
│   │   ├── Logo.jsx
│   │   ├── ResearchDemo.jsx
│   │   ├── ResearchFaq.jsx
│   │   └── ResearchWorkflow.jsx
│   ├── profile/
│   │   └── ProfilePage.jsx
│   └── research/
│       ├── researchHelpers.js
│       ├── conversation/
│       │   ├── AttachedDocuments.jsx
│       │   ├── ChatMessage.jsx
│       │   ├── Conversation.jsx
│       │   ├── ConversationEmpty.jsx
│       │   ├── ConversationToolbar.jsx
│       │   ├── MessageHistory.jsx
│       │   └── QuestionComposer.jsx
│       ├── dashboard/
│       │   ├── ChatList.jsx
│       │   ├── CreateDialog.jsx
│       │   ├── Dashboard.jsx
│       │   ├── ResearchContent.jsx
│       │   ├── ResearchHeader.jsx
│       │   ├── ResearchOverview.jsx
│       │   ├── ResearchSidebar.jsx
│       │   └── WorkspaceList.jsx
│       ├── documents/
│       │   ├── DeleteDocumentConfirmation.jsx
│       │   ├── DocumentCard.jsx
│       │   ├── DocumentFilters.jsx
│       │   └── DocumentsDialog.jsx
│       └── shared/
│           ├── SourceDialog.jsx
│           └── Status.jsx
└── store/
    ├── api.js
    ├── index.js
    ├── auth/ (authSlice.js, authThunk.js)
    ├── chat/ (chatSlice.js, chatThunk.js)
    ├── document/ (documentSlice.js, documentThunk.js)
    └── workspace/ (workspaceSlice.js, workspaceThunk.js)
```

Keep page-specific components beside their page. Reusable UI primitives stay in `src/components/ui/`, and Redux state and API thunks stay in `src/store/`.

## User Profile

Open `/app/profile` from the account name in the research sidebar. The page reads `GET /api/v1/users/me` (with `/api/v1/auth/me` fallback) and displays account name, email, role, email verification status, creation date, and workspace count.

The password change form sends `currentPassword` and `newPassword` (`10–72` characters) to `POST /api/v1/auth/change-password`. Confirmation stays in the browser.
