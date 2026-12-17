# Noir Research frontend

React + Vite single-page application. Requires a current Node.js release supported by Vite and npm.

## Run locally

```sh
npm install
npm run dev
```

Start the Spring Boot backend on port 8080. Vite forwards `/api` requests to it. Restart the dev server after changing Vite configuration or installing dependencies. The normal frontend address is http://localhost:5173.

## Authentication

- `/`: landing page, with **Get started** linking to `/register` and header **Login** linking to `/login` (including mobile).
- `/register`: full name, email, password, and confirmation. Passwords must contain 10â€“72 characters; names allow up to 120 characters. Confirmation is validated locally and is not sent to the server.
- `/login`: email and password, with backend rejection and connection error handling.
- `/app`: protected research dashboard; successful login and registration open this page. `/welcome` redirects here for older links.

Requests use the existing backend `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, and `GET /api/v1/auth/me` contracts. Registration returns an access token and automatically creates the initial workspace. No email-verification or password-reset flow is available in the current backend.

The JWT access token is saved in localStorage and restored into Redux on startup. Before rendering protected routes, the app fetches /auth/me to restore the current user. Connection failures offer a retry; logout and authenticated 401 responses remove the token and reset session state. Passwords and profile data are not persisted. The backend has no refresh endpoint.

## Configuration

See `.env.example`. `VITE_API_BASE_URL` defaults to `/api/v1`. For a separately hosted backend, set its public URL including `/api/v1` and allow the frontend origin through the backend's `CORS_ALLOWED_ORIGINS`. Production hosting must support SPA fallback to `index.html`, and proxy `/api` when using the default relative base URL. Never put secrets in `VITE_` variables.

## Stack

React Router, Redux Toolkit and React Redux, Axios, Tailwind CSS, JavaScript shadcn/ui primitives, Lucide, React Hook Form, Zod, and Sonner. The existing landing page retains its original styling. Authentication uses the dark theme specified by the parent `AGENTS.md`. AI provider and storage credentials remain on the backend.

## Verify

```sh
npm run build
npm run lint
```


## Research dashboard

The left sidebar lists workspaces and conversations, with validated forms for creating each. Workspace and chat selection are reflected in the URL. The mobile sidebar uses a keyboard-accessible modal drawer. The conversation area supports questions, safely rendered Markdown answers, PDF uploads, attachment selection, processing status, retrying failed ingestion, loading older messages, and cited source excerpts. Answers use the backend''s full JSON response; no streaming endpoint is available.

PDF upload posts multipart data to the workspace, then attaches the returned document ID to the current chat. If attachment fails, the saved PDF stays available in Sources. With no chat attachments, the backend searches the workspace. Server-configured size, page, and quota limits are surfaced from backend errors rather than hardcoded. Uploads show an indeterminate status while the request completes.

Chat changes cancel pending client requests. Because the backend saves questions before generating answers, a timeout or navigation can leave a stored turn; refresh history before resubmitting. Structured citation metadata is returned by message creation but is absent from saved message history. New citation details are retained in memory for the signed-in session and cleared on logout. Older messages retain their answer text and citation markers.



## State and API flow

This project follows the Job Portal frontend pattern:

Component dispatches an action â†’ async thunk calls Axios â†’ slice handles pending, fulfilled, or rejected â†’ component reads Redux state with useSelector.

- src/store/index.js registers auth, workspace, chat, and document reducers.
- src/store/api.js contains the shared Axios instance, JWT header, and session-expiry handling.
- Each store feature has a Thunk.js file for API requests and a Slice.js file for data, loading, and error state.
- Components use standard useEffect, useDispatch, and useSelector. Local state holds form text, dialog visibility, and other temporary UI details.
- There are no query libraries, custom fetching hooks, generic resource wrappers, or separate API service layers.
- Auth tokens persist in localStorage; the backend has no refresh endpoint. Logging out removes the token and resets all feature state.

For example, the dashboard dispatches fetchWorkspaces() in useEffect and reads state.workspace.items, state.workspace.loading, and state.workspace.error. Creating a workspace dispatches createWorkspace(values); its fulfilled reducer adds the returned workspace to the sidebar.

Document integration targets the running backend in `P:/Youtube Project/course/ai-research`: upload and list use `/workspace/{wsId}/documents` (singular). The selected backend checkout uses `/workspaces/{wsId}/documents` instead; align these two routes if switching backend copies. Document actions use `/documents/{docId}` plus `/content`, `/download`, and `/retry`. The source library supports search, status filtering, preview, original PDF links, processing retry, and confirmed permanent deletion. Upload through the chat paperclip attaches the resulting document to that chat.

## Source organization

`src/pages/` contains page entry points and their related components:

- `auth/`: AuthPage, AuthForm, AuthStory, PasswordField, validation schema.
- `home/`: HomePage, hero, feature list, interactive demo, workflow and FAQ sections.
- `research/conversation/`: Conversation, MessageHistory, ChatMessage, QuestionComposer, AttachedDocuments, ConversationToolbar and ConversationEmpty.
- `research/dashboard/`: Dashboard, ResearchSidebar, WorkspaceList, ChatList, ResearchHeader, ResearchContent, ResearchOverview and CreateDialog.
- `research/documents/`: DocumentsDialog, DocumentCard, DocumentFilters and DeleteDocumentConfirmation.
- `research/shared/`: source preview dialog and loading/error notices shared by research pages.

Keep page-specific components beside their page. Reusable UI primitives stay in `src/components/ui/`, and Redux state and API thunks stay in `src/store/`. Router imports point directly at the page entry files.

## User profile

Open `/app/profile` from the account name in the research sidebar. The page reads `GET /api/v1/auth/me` and its `{ user, workspaceCount }` response, displaying the account name, email, role, verification status, creation date, and workspace count. Account details are read-only because the backend has no profile-edit endpoint.

The password form sends only `currentPassword` and `newPassword` to `POST /api/v1/auth/change-password`. Confirmation stays in the browser. The new password must contain 10–72 characters. Incorrect-current-password responses stay in the form; expired or invalid sessions still sign out. All profile styling uses inline Tailwind utilities.
