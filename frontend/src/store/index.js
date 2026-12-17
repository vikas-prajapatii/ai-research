import { setupApi } from "./api";
import { combineReducers, configureStore } from "@reduxjs/toolkit";
import auth from "./auth/authSlice";
import workspace from "./workspace/workspaceSlice";
import chat from "./chat/chatSlice";
import document from "./document/documentSlice";

const reducers = combineReducers({ auth, workspace, chat, document });


let savedToken = null;
try {
  savedToken = globalThis.localStorage?.getItem("accessToken") || null;
} catch { /* Browser storage may be unavailable. */ }

const clearStoredSession = () => (next) => (action) => {
  if (action.type === "auth/clearCredentials") {
    try {
      globalThis.localStorage?.removeItem("accessToken");
    } catch { /* Browser storage may be unavailable. */ }
  }
  const result = next(action);
  if (["auth/setCredentials", "auth/loginUser/fulfilled", "auth/registerUser/fulfilled"].includes(action.type)) {
    try {
      if (action.payload?.accessToken) globalThis.localStorage?.setItem("accessToken", action.payload.accessToken);
    } catch { /* Keep the current session usable when storage is blocked. */ }
  }
  return result;
};

export const store = configureStore({
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(clearStoredSession),
  preloadedState: {
    auth: { ...auth(undefined, { type: "@@init" }), accessToken: savedToken },
  },
  reducer: (state, action) =>
    reducers(
      action.type === "auth/clearCredentials" ? undefined : state,
      action,
    ),
});
export default store;

setupApi(store);


