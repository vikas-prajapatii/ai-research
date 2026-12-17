import { createSlice } from "@reduxjs/toolkit";
import {
  deleteDocument,
  fetchDocuments,
  fetchAttachedDocuments,
  uploadDocument,
  attachDocuments,
  detachDocument,
  retryDocument,
  fetchDocument,
  fetchDocumentContent,
  fetchDocumentDownload,
} from "./documentThunk";
const initialState = {
  deleting: false,
  deleteError: null,
  deleteRequestId: null,
  workspaceId: null,
  items: [],
  page: 0,
  totalPages: 0,
  loading: false,
  loaded: false,
  error: null,
  listRequestId: null,
  chatId: null,
  attached: [],
  attachmentsLoading: false,
  attachmentsLoaded: false,
  attachmentError: null,
  attachmentRequestId: null,
  uploading: false,
  uploadError: null,
  uploadRequestId: null,
  changing: false,
  actionError: null,
  changeRequestId: null,
  document: null,
  documentLoading: false,
  documentError: null,
  documentRequestId: null,
  content: null,
  contentLoading: false,
  contentError: null,
  contentRequestId: null,
  download: null,
  downloadLoading: false,
  downloadError: null,
  downloadRequestId: null,
};
const slice = createSlice({
  name: "document",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(deleteDocument.pending, (s, a) => {
        s.deleting = true;
        s.deleteError = null;
        s.deleteRequestId = a.meta.requestId;
      })
      .addCase(deleteDocument.fulfilled, (s, a) => {
        if (s.deleteRequestId !== a.meta.requestId) return;
        s.deleting = false;
        s.items = s.items.filter((doc) => doc.id !== a.payload);
        s.attached = s.attached.filter((doc) => doc.id !== a.payload);
        if (s.document?.id === a.payload) {
          s.document = null;
          s.content = null;
          s.download = null;
        }
      })
      .addCase(deleteDocument.rejected, (s, a) => {
        if (s.deleteRequestId !== a.meta.requestId) return;
        s.deleting = false;
        s.deleteError = a.meta.aborted ? null : a.payload;
      })
      .addCase(fetchDocuments.pending, (s, a) => {
        if (s.workspaceId !== a.meta.arg.workspaceId) {
          s.workspaceId = a.meta.arg.workspaceId;
          s.items = [];
          s.loaded = false;
          s.page = 0;
          s.totalPages = 0;
        }
        s.loading = true;
        s.error = null;
        s.listRequestId = a.meta.requestId;
      })
      .addCase(fetchDocuments.fulfilled, (s, a) => {
        if (s.listRequestId !== a.meta.requestId) return;
        s.loading = false;
        s.loaded = true;
        s.page = a.payload.page;
        s.totalPages = a.payload.totalPages;
        s.items =
          a.payload.page === 0
            ? a.payload.items
            : [
                ...new Map(
                  [...s.items, ...a.payload.items].map((d) => [d.id, d]),
                ).values(),
              ];
      })
      .addCase(fetchDocuments.rejected, (s, a) => {
        if (s.listRequestId !== a.meta.requestId) return;
        s.loading = false;
        s.error = a.meta.aborted ? null : a.payload;
      });
    builder
      .addCase(fetchAttachedDocuments.pending, (s, a) => {
        if (s.chatId !== a.meta.arg) {
          s.chatId = a.meta.arg;
          s.attached = [];
          s.attachmentsLoaded = false;
        }
        s.attachmentsLoading = true;
        s.attachmentError = null;
        s.attachmentRequestId = a.meta.requestId;
      })
      .addCase(fetchAttachedDocuments.fulfilled, (s, a) => {
        if (s.attachmentRequestId !== a.meta.requestId) return;
        s.attachmentsLoading = false;
        s.attachmentsLoaded = true;
        s.attached = a.payload;
      })
      .addCase(fetchAttachedDocuments.rejected, (s, a) => {
        if (s.attachmentRequestId !== a.meta.requestId) return;
        s.attachmentsLoading = false;
        s.attachmentError = a.meta.aborted ? null : a.payload;
      });
    builder
      .addCase(uploadDocument.pending, (s, a) => {
        s.uploading = true;
        s.uploadError = null;
        s.uploadRequestId = a.meta.requestId;
      })
      .addCase(uploadDocument.fulfilled, (s, a) => {
        if (s.uploadRequestId !== a.meta.requestId) return;
        s.uploading = false;
        if (s.workspaceId === a.meta.arg.workspaceId)
          s.items.unshift(a.payload);
      })
      .addCase(uploadDocument.rejected, (s, a) => {
        if (s.uploadRequestId !== a.meta.requestId) return;
        s.uploading = false;
        s.uploadError = a.meta.aborted ? null : a.payload;
      });
    builder
      .addCase(attachDocuments.pending, (s, a) => {
        s.changing = true;
        s.actionError = null;
        s.changeRequestId = a.meta.requestId;
      })
      .addCase(attachDocuments.fulfilled, (s, a) => {
        if (s.changeRequestId !== a.meta.requestId) return;
        s.changing = false;
        if (s.chatId === a.meta.arg.chatId) s.attached = a.payload;
      })
      .addCase(attachDocuments.rejected, (s, a) => {
        if (s.changeRequestId !== a.meta.requestId) return;
        s.changing = false;
        s.actionError = a.meta.aborted ? null : a.payload;
      });
    builder
      .addCase(detachDocument.pending, (s, a) => {
        s.changing = true;
        s.actionError = null;
        s.changeRequestId = a.meta.requestId;
      })
      .addCase(detachDocument.fulfilled, (s, a) => {
        if (s.changeRequestId !== a.meta.requestId) return;
        s.changing = false;
        if (s.chatId === a.meta.arg.chatId) s.attached = a.payload;
      })
      .addCase(detachDocument.rejected, (s, a) => {
        if (s.changeRequestId !== a.meta.requestId) return;
        s.changing = false;
        s.actionError = a.meta.aborted ? null : a.payload;
      });
    builder
      .addCase(retryDocument.pending, (s, a) => {
        s.changing = true;
        s.actionError = null;
        s.changeRequestId = a.meta.requestId;
      })
      .addCase(retryDocument.fulfilled, (s, a) => {
        if (s.changeRequestId !== a.meta.requestId) return;
        s.changing = false;
        s.items = s.items.map((d) => (d.id === a.payload.id ? a.payload : d));
        s.attached = s.attached.map((d) =>
          d.id === a.payload.id ? a.payload : d,
        );
      })
      .addCase(retryDocument.rejected, (s, a) => {
        if (s.changeRequestId !== a.meta.requestId) return;
        s.changing = false;
        s.actionError = a.meta.aborted ? null : a.payload;
      });
    builder
      .addCase(fetchDocument.pending, (s, a) => {
        s.document = null;
        s.documentLoading = true;
        s.documentError = null;
        s.documentRequestId = a.meta.requestId;
      })
      .addCase(fetchDocument.fulfilled, (s, a) => {
        if (s.documentRequestId !== a.meta.requestId) return;
        s.documentLoading = false;
        s.document = a.payload;
      })
      .addCase(fetchDocument.rejected, (s, a) => {
        if (s.documentRequestId !== a.meta.requestId) return;
        s.documentLoading = false;
        s.documentError = a.meta.aborted ? null : a.payload;
      });
    builder
      .addCase(fetchDocumentContent.pending, (s, a) => {
        s.content = null;
        s.contentLoading = true;
        s.contentError = null;
        s.contentRequestId = a.meta.requestId;
      })
      .addCase(fetchDocumentContent.fulfilled, (s, a) => {
        if (s.contentRequestId !== a.meta.requestId) return;
        s.contentLoading = false;
        s.content = a.payload;
      })
      .addCase(fetchDocumentContent.rejected, (s, a) => {
        if (s.contentRequestId !== a.meta.requestId) return;
        s.contentLoading = false;
        s.contentError = a.meta.aborted ? null : a.payload;
      });
    builder
      .addCase(fetchDocumentDownload.pending, (s, a) => {
        s.download = null;
        s.downloadLoading = true;
        s.downloadError = null;
        s.downloadRequestId = a.meta.requestId;
      })
      .addCase(fetchDocumentDownload.fulfilled, (s, a) => {
        if (s.downloadRequestId !== a.meta.requestId) return;
        s.downloadLoading = false;
        s.download = a.payload;
      })
      .addCase(fetchDocumentDownload.rejected, (s, a) => {
        if (s.downloadRequestId !== a.meta.requestId) return;
        s.downloadLoading = false;
        s.downloadError = a.meta.aborted ? null : a.payload;
      });
  },
});
export default slice.reducer;
