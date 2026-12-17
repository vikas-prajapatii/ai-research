import { createSlice } from "@reduxjs/toolkit";
import {
  fetchChat,
  renameChat,
  deleteChat,
  fetchChats,
  createChat,
  fetchMessages,
  askQuestion,
} from "./chatThunk";
const initialState = {
  currentChat: null,
  detailLoading: false,
  detailError: null,
  detailRequestId: null,
  renaming: false,
  renameError: null,
  renameRequestId: null,
  deleting: false,
  deleteError: null,
  deleteRequestId: null,
  workspaceId: null,
  items: [],
  loading: false,
  error: null,
  requestId: null,
  saving: false,
  saveRequestId: null,
  actionError: null,
  chatId: null,
  messages: [],
  messagesLoading: false,
  messagesLoaded: false,
  messagesError: null,
  messagesRequestId: null,
  loadingOlder: false,
  nextCursor: null,
  hasMore: false,
  sending: false,
  sendRequestId: null,
  sendError: null,
  answers: {},
};
const slice = createSlice({
  name: "chat",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchChat.pending, (s, a) => {
        s.detailLoading = true;
        s.detailError = null;
        s.detailRequestId = a.meta.requestId;
        s.currentChat = null;
      })
      .addCase(fetchChat.fulfilled, (s, a) => {
        if (s.detailRequestId !== a.meta.requestId) return;
        s.detailLoading = false;
        s.currentChat = a.payload;
      })
      .addCase(fetchChat.rejected, (s, a) => {
        if (s.detailRequestId !== a.meta.requestId) return;
        s.detailLoading = false;
        s.detailError = a.meta.aborted ? null : a.payload;
      })
      .addCase(renameChat.pending, (s, a) => {
        s.renaming = true;
        s.renameError = null;
        s.renameRequestId = a.meta.requestId;
      })
      .addCase(renameChat.fulfilled, (s, a) => {
        if (s.renameRequestId !== a.meta.requestId) return;
        s.renaming = false;
        const index = s.items.findIndex((item) => item.id === a.payload.id);
        if (index !== -1) s.items[index] = a.payload;
        if (s.currentChat?.id === a.payload.id) s.currentChat = a.payload;
      })
      .addCase(renameChat.rejected, (s, a) => {
        if (s.renameRequestId !== a.meta.requestId) return;
        s.renaming = false;
        s.renameError = a.meta.aborted ? null : a.payload;
      })
      .addCase(deleteChat.pending, (s, a) => {
        s.deleting = true;
        s.deleteError = null;
        s.deleteRequestId = a.meta.requestId;
      })
      .addCase(deleteChat.fulfilled, (s, a) => {
        if (s.deleteRequestId !== a.meta.requestId) return;
        s.deleting = false;
        s.items = s.items.filter((item) => item.id !== a.payload);
        if (s.currentChat?.id === a.payload) s.currentChat = null;
        if (s.chatId === a.payload) {
          s.chatId = null;
          s.messages = [];
          s.answers = {};
          s.messagesRequestId = null;
          s.messagesLoading = false;
          s.messagesLoaded = false;
          s.messagesError = null;
          s.loadingOlder = false;
          s.nextCursor = null;
          s.hasMore = false;
          s.sendRequestId = null;
          s.sending = false;
          s.sendError = null;
        }
      })
      .addCase(deleteChat.rejected, (s, a) => {
        if (s.deleteRequestId !== a.meta.requestId) return;
        s.deleting = false;
        s.deleteError = a.meta.aborted ? null : a.payload;
      })
      .addCase(fetchChats.pending, (s, a) => {
        if (s.workspaceId !== a.meta.arg) {
          s.items = [];
          s.workspaceId = a.meta.arg;
        }
        s.loading = true;
        s.error = null;
        s.requestId = a.meta.requestId;
      })
      .addCase(fetchChats.fulfilled, (s, a) => {
        if (s.requestId !== a.meta.requestId) return;
        s.loading = false;
        s.items = a.payload;
      })
      .addCase(fetchChats.rejected, (s, a) => {
        if (s.requestId !== a.meta.requestId) return;
        s.loading = false;
        s.error = a.meta.aborted ? null : a.payload;
      })
      .addCase(createChat.pending, (s, a) => {
        s.saving = true;
        s.actionError = null;
        s.saveRequestId = a.meta.requestId;
      })
      .addCase(createChat.fulfilled, (s, a) => {
        if (s.saveRequestId !== a.meta.requestId) return;
        s.saving = false;
        if (s.workspaceId === a.meta.arg.workspaceId)
          s.items.unshift(a.payload);
      })
      .addCase(createChat.rejected, (s, a) => {
        if (s.saveRequestId !== a.meta.requestId) return;
        s.saving = false;
        s.actionError = a.meta.aborted ? null : a.payload;
      })
      .addCase(fetchMessages.pending, (s, a) => {
        if (s.chatId !== a.meta.arg.chatId) {
          s.chatId = a.meta.arg.chatId;
          s.messages = [];
          s.messagesLoaded = false;
          s.nextCursor = null;
          s.hasMore = false;
          s.sending = false;
          s.sendRequestId = null;
          s.sendError = null;
        }
        s.messagesRequestId = a.meta.requestId;
        s.messagesLoading = true;
        s.loadingOlder = a.meta.arg.beforeSeq != null;
        s.messagesError = null;
      })
      .addCase(fetchMessages.fulfilled, (s, a) => {
        if (s.messagesRequestId !== a.meta.requestId) return;
        const initial = !s.messagesLoaded;
        s.messagesLoading = false;
        s.messagesLoaded = true;
        s.loadingOlder = false;
        s.messages = [
          ...new Map(
            [...s.messages, ...a.payload.items].map((m) => [m.id, m]),
          ).values(),
        ].sort((a, b) => a.seq - b.seq);
        if (a.meta.arg.beforeSeq != null || initial) {
          s.nextCursor = a.payload.nextCursor;
          s.hasMore = a.payload.hasMore;
        }
      })
      .addCase(fetchMessages.rejected, (s, a) => {
        if (s.messagesRequestId !== a.meta.requestId) return;
        s.messagesLoading = false;
        s.loadingOlder = false;
        s.messagesError = a.meta.aborted ? null : a.payload;
      })
      .addCase(askQuestion.pending, (s, a) => {
        s.sending = true;
        s.sendError = null;
        s.sendRequestId = a.meta.requestId;
      })
      .addCase(askQuestion.fulfilled, (s, a) => {
        if (s.sendRequestId !== a.meta.requestId) return;
        s.sending = false;
        const answer = a.payload;
        s.answers[answer.assistantMessage.id] = {
          citations: answer.citations,
          grounded: answer.grounded,
          truncated: answer.truncated,
        };
        if (s.chatId === a.meta.arg.chatId)
          s.messages = [
            ...new Map(
              [...s.messages, answer.userMessage, answer.assistantMessage].map(
                (m) => [m.id, m],
              ),
            ).values(),
          ].sort((a, b) => a.seq - b.seq);
      })
      .addCase(askQuestion.rejected, (s, a) => {
        if (s.sendRequestId !== a.meta.requestId) return;
        s.sending = false;
        s.sendError = a.meta.aborted ? null : a.payload;
      });
  },
});
export default slice.reducer;
