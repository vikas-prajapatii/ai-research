import { createAsyncThunk } from "@reduxjs/toolkit";
import api, { errorPayload } from "../api";

export const fetchWorkspaces = createAsyncThunk(
  "workspace/fetchWorkspaces",
  async (_, { signal, rejectWithValue }) => {
    try {
      const { data } = await api.get("/workspaces", { signal });
      return data.data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);

export const createWorkspace = createAsyncThunk(
  "workspace/createWorkspace",
  async (body, { signal, rejectWithValue }) => {
    try {
      const { data } = await api.post("/workspaces", body, { signal });
      return data.data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);

export const fetchWorkspace = createAsyncThunk(
  "workspace/fetchWorkspace",
  async (workspaceId, { signal, rejectWithValue }) => {
    try {
      const { data } = await api.get(`/workspaces/${workspaceId}`, { signal });
      return data.data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);

export const updateWorkspace = createAsyncThunk(
  "workspace/updateWorkspace",
  async ({ workspaceId, ...body }, { signal, rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/workspaces/${workspaceId}`, body, { signal });
      return data.data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);

export const deleteWorkspace = createAsyncThunk(
  "workspace/deleteWorkspace",
  async (workspaceId, { signal, rejectWithValue }) => {
    try {
      await api.delete(`/workspaces/${workspaceId}`, { signal });
      return workspaceId;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);
