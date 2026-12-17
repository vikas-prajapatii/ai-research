import { createSlice } from "@reduxjs/toolkit";
import { loginUser, registerUser, googleAuth, fetchCurrentUser, changePassword, verifyEmailOtp } from "./authThunk";
const initialState = {
  accessToken: null,
  user: null,
  isLoading: false,
  error: null,
  requestId: null,
  profileLoading: false,
  profileError: null,
  profileRequestId: null,
  workspaceCount: 0,
  passwordChanging: false,
  passwordError: null,
  passwordRequestId: null,
};
const slice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (state, { payload }) => {
      state.accessToken = payload.accessToken;
      state.user = payload.user;
    },
    clearCredentials: () => initialState,
    clearPasswordError: (state) => {
      state.passwordError = null;
    },
    clearAuthError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(changePassword.pending, (state, action) => {
        state.passwordChanging = true;
        state.passwordError = null;
        state.passwordRequestId = action.meta.requestId;
      })
      .addCase(changePassword.fulfilled, (state, action) => {
        if (state.passwordRequestId !== action.meta.requestId) return;
        state.passwordChanging = false;
      })
      .addCase(changePassword.rejected, (state, action) => {
        if (state.passwordRequestId !== action.meta.requestId) return;
        state.passwordChanging = false;
        state.passwordError = action.meta.aborted ? null : action.payload;
      });
    builder
      .addCase(loginUser.pending, (state, action) => {
        state.isLoading = true;
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.isLoading = false;
        state.accessToken = action.payload.accessToken;
        state.user = action.payload.user;
      })
      .addCase(loginUser.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.isLoading = false;
        state.error = action.meta.aborted ? null : action.payload;
      });
    builder
      .addCase(registerUser.pending, (state, action) => {
        state.isLoading = true;
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.isLoading = false;
        state.accessToken = action.payload.accessToken;
        state.user = action.payload.user;
      })
      .addCase(registerUser.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.isLoading = false;
        state.error = action.meta.aborted ? null : action.payload;
      });
    builder
      .addCase(googleAuth.pending, (state, action) => {
        state.isLoading = true;
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(googleAuth.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.isLoading = false;
        state.accessToken = action.payload.accessToken;
        state.user = action.payload.user;
      })
      .addCase(googleAuth.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.isLoading = false;
        state.error = action.meta.aborted ? null : action.payload;
      });
    builder
      .addCase(fetchCurrentUser.pending, (state, action) => {
        state.profileLoading = true;
        state.profileError = null;
        state.profileRequestId = action.meta.requestId;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        if (state.profileRequestId !== action.meta.requestId) return;
        state.profileLoading = false;
        state.user = action.payload.user;
        state.workspaceCount = action.payload.workspaceCount;
      })
      .addCase(fetchCurrentUser.rejected, (state, action) => {
        if (state.profileRequestId !== action.meta.requestId) return;
        state.profileLoading = false;
        state.profileError = action.meta.aborted ? null : action.payload;
      });
    builder.addCase(verifyEmailOtp.fulfilled, (state, action) => {
      if (action.payload?.accessToken) state.accessToken = action.payload.accessToken;
      if (action.payload?.user) state.user = action.payload.user;
    });
  },
});
export const { setCredentials, clearCredentials, clearAuthError, clearPasswordError } =
  slice.actions;
export const authReducer = slice.reducer;
export default slice.reducer;
