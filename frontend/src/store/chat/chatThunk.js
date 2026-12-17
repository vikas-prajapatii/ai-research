import { createAsyncThunk } from "@reduxjs/toolkit";
import api, { errorPayload } from "../api";

export const fetchChats = createAsyncThunk(
  "chat/fetchChats",
  async (workspaceId, { signal, rejectWithValue }) => {
    try {
      const { data } = await api.get(`/workspaces/${workspaceId}/chats`, {
        signal,
      });
      return data.data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);

export const createChat = createAsyncThunk(
  "chat/createChat",
  async ({ workspaceId, ...body }, { signal, rejectWithValue }) => {
    try {
      const { data } = await api.post(
        `/workspaces/${workspaceId}/chats`,
        body,
        { signal },
      );
      return data.data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);

export const fetchMessages = createAsyncThunk(
  "chat/fetchMessages",
  async ({ chatId, beforeSeq = null }, { signal, rejectWithValue }) => {
    try {
      const { data } = await api.get(`/chats/${chatId}/messages`, {
        signal,
        params: { limit: 50, ...(beforeSeq != null ? { beforeSeq } : {}) },
      });
      return data.data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);

export const askQuestion = createAsyncThunk(
  "chat/askQuestion",
  async ({ chatId, content }, { signal, rejectWithValue }) => {
    try {
      const { data } = await api.post(
        `/chats/${chatId}/messages`,
        { content },
        { signal, timeout: 180000 },
      );
      return data.data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);

export const fetchChat = createAsyncThunk(
  "chat/fetchChat",
  async (chatId, { signal, rejectWithValue }) => {
    try {
      const { data } = await api.get(`/chats/${chatId}`, { signal });
      return data.data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);

export const renameChat = createAsyncThunk(
  "chat/renameChat",
  async ({ chatId, title }, { signal, rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/chats/${chatId}`, { title }, { signal });
      return data.data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);

export const deleteChat = createAsyncThunk(
  "chat/deleteChat",
  async (chatId, { signal, rejectWithValue }) => {
    try {
      await api.delete(`/chats/${chatId}`, { signal });
      return chatId;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
);
