import { createSlice } from "@reduxjs/toolkit";
import { fetchWorkspaces, createWorkspace, fetchWorkspace, updateWorkspace, deleteWorkspace } from "./workspaceThunk";
const slice = createSlice({
  name: "workspace",
  initialState: {
    items: [],
    currentWorkspace: null,
    detailLoading: false,
    detailError: null,
    detailRequestId: null,
    updating: false,
    updateError: null,
    updateRequestId: null,
    deleting: false,
    deleteError: null,
    deleteRequestId: null,
    loading: false,
    loaded: false,
    error: null,
    requestId: null,
    saving: false,
    actionError: null,
    saveRequestId: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchWorkspaces.pending, (s, a) => {
        s.loading = true;
        s.error = null;
        s.requestId = a.meta.requestId;
      })
      .addCase(fetchWorkspaces.fulfilled, (s, a) => {
        if (s.requestId !== a.meta.requestId) return;
        s.loading = false;
        s.loaded = true;
        s.items = a.payload;
      })
      .addCase(fetchWorkspaces.rejected, (s, a) => {
        if (s.requestId !== a.meta.requestId) return;
        s.loading = false;
        s.error = a.meta.aborted ? null : a.payload;
      })
      .addCase(fetchWorkspace.pending, (s, a) => {
        s.detailLoading = true;
        s.detailError = null;
        s.currentWorkspace = null;
        s.detailRequestId = a.meta.requestId;
      })
      .addCase(fetchWorkspace.fulfilled, (s, a) => {
        if (s.detailRequestId !== a.meta.requestId) return;
        s.detailLoading = false;
        s.currentWorkspace = a.payload;
      })
      .addCase(fetchWorkspace.rejected, (s, a) => {
        if (s.detailRequestId !== a.meta.requestId) return;
        s.detailLoading = false;
        s.detailError = a.meta.aborted ? null : a.payload;
      })
      .addCase(updateWorkspace.pending, (s, a) => {
        s.updating = true;
        s.updateError = null;
        s.updateRequestId = a.meta.requestId;
      })
      .addCase(updateWorkspace.fulfilled, (s, a) => {
        if (s.updateRequestId !== a.meta.requestId) return;
        s.updating = false;
        const index = s.items.findIndex((item) => item.id === a.payload.id);
        if (index !== -1) s.items[index] = a.payload;
        if (s.currentWorkspace?.id === a.payload.id) s.currentWorkspace = a.payload;
      })
      .addCase(updateWorkspace.rejected, (s, a) => {
        if (s.updateRequestId !== a.meta.requestId) return;
        s.updating = false;
        s.updateError = a.meta.aborted ? null : a.payload;
      })
      .addCase(deleteWorkspace.pending, (s, a) => {
        s.deleting = true;
        s.deleteError = null;
        s.deleteRequestId = a.meta.requestId;
      })
      .addCase(deleteWorkspace.fulfilled, (s, a) => {
        if (s.deleteRequestId !== a.meta.requestId) return;
        s.deleting = false;
        s.items = s.items.filter((item) => item.id !== a.payload);
        if (s.currentWorkspace?.id === a.payload) s.currentWorkspace = null;
        // Ignore a detail request that was started before this deletion.
        if (s.detailLoading) {
          s.detailRequestId = null;
          s.detailLoading = false;
        }
      })
      .addCase(deleteWorkspace.rejected, (s, a) => {
        if (s.deleteRequestId !== a.meta.requestId) return;
        s.deleting = false;
        s.deleteError = a.meta.aborted ? null : a.payload;
      })
      .addCase(createWorkspace.pending, (s, a) => {
        s.saving = true;
        s.actionError = null;
        s.saveRequestId = a.meta.requestId;
      })
      .addCase(createWorkspace.fulfilled, (s, a) => {
        if (s.saveRequestId !== a.meta.requestId) return;
        s.saving = false;
        s.items.unshift(a.payload);
      })
      .addCase(createWorkspace.rejected, (s, a) => {
        if (s.saveRequestId !== a.meta.requestId) return;
        s.saving = false;
        s.actionError = a.meta.aborted ? null : a.payload;
      });
  },
});
export default slice.reducer;
