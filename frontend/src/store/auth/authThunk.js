import { createAsyncThunk } from "@reduxjs/toolkit";
import api, { errorPayload } from "../api";

export const registerUser = createAsyncThunk(
  "auth/registerUser",
  async (body, { signal, rejectWithValue }) => {
    try {
      const { data } = await api.post("/auth/register", body, { signal });
      if (!signal.aborted && data.data?.accessToken) {
        try {
          localStorage.setItem("accessToken", data.data.accessToken);
        } catch { /* Keep login usable when browser storage is blocked. */ }
      }
      return data.data;
    } catch (error) {
      console.log("register error", error);
      return rejectWithValue(errorPayload(error));
    }
  },
);

export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async (body, { signal, rejectWithValue }) => {
    try {
      const { data } = await api.post("/auth/login", body, { signal });
      if (!signal.aborted && data.data?.accessToken) {
        try {
          localStorage.setItem("accessToken", data.data.accessToken);
        } catch { /* Keep login usable when browser storage is blocked. */ }
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);

export const googleAuth = createAsyncThunk(
  "auth/googleAuth",
  async (body, { signal, rejectWithValue }) => {
    try {
      const { data } = await api.post("/auth/google", body, { signal });
      if (!signal.aborted && data.data?.accessToken) {
        try {
          localStorage.setItem("accessToken", data.data.accessToken);
        } catch { /* Keep login usable when browser storage is blocked. */ }
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);

export const fetchCurrentUser = createAsyncThunk(
  "auth/fetchCurrentUser",
  async (_, { signal, rejectWithValue, dispatch, getState }) => {
    const restoringToken = getState().auth.accessToken;
    let lastFailure;
    let sessionRejected = false;
    // Support the inspected backend and the existing deployed user endpoint.
    for (const endpoint of ["/users/me", "/auth/me"]) {
      try {
        const { data } = await api.get(endpoint, { signal, deferSessionExpiry: true });
        const profile = data.data;
        const user = profile?.user || profile;
        if (!user?.id) {
          return rejectWithValue({ message: "The server returned an invalid user profile." });
        }
        return { user, workspaceCount: profile.workspaceCount ?? null };
      } catch (error) {
        if (signal.aborted) throw error;
        lastFailure = error;
        const status = error.response?.status;
        if (status === 401) sessionRejected = true;
        // A connection failure is recoverable and must not delete the saved login.
        if (status !== 401 && status !== 404) return rejectWithValue(errorPayload(error));
      }
    }
    if (sessionRejected && restoringToken === getState().auth.accessToken) {
      dispatch({ type: "auth/clearCredentials" });
    }
    return rejectWithValue(errorPayload(lastFailure));
  },
);

export const changePassword = createAsyncThunk(
  "auth/changePassword",
  async (body, { signal, rejectWithValue }) => {
    try {
      await api.post("/auth/change-password", body, { signal });
      return null;
    } catch (error) {
      const failure = errorPayload(error);
      if (failure.data?.error?.code === "INVALID_CREDENTIALS") failure.message = "Your current password is incorrect.";
      return rejectWithValue(failure);
    }
  },
);

export const verifyEmailOtp = createAsyncThunk(
  "auth/verifyEmailOtp",
  async (body, { signal, rejectWithValue }) => {
    try {
      const { data } = await api.post("/auth/verify-email", body, { signal });
      if (!signal.aborted && data.data?.accessToken) {
        try {
          localStorage.setItem("accessToken", data.data.accessToken);
        } catch { /* Keep login usable when browser storage is blocked. */ }
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);

export const resendVerificationOtp = createAsyncThunk(
  "auth/resendVerificationOtp",
  async (body, { signal, rejectWithValue }) => {
    try {
      const { data } = await api.post("/auth/resend-otp", body, { signal });
      return data.data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);

export const forgotPassword = createAsyncThunk(
  "auth/forgotPassword",
  async (body, { signal, rejectWithValue }) => {
    try {
      const { data } = await api.post("/auth/forgot-password", body, { signal });
      return data.data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);

export const resetPassword = createAsyncThunk(
  "auth/resetPassword",
  async (body, { signal, rejectWithValue }) => {
    try {
      const { data } = await api.post("/auth/reset-password", body, { signal });
      return data.data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);
