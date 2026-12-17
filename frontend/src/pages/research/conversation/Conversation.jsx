import { QuestionComposer } from "./QuestionComposer";
import { AttachedDocuments } from "./AttachedDocuments";
import { MessageHistory } from "./MessageHistory";
import { ConversationToolbar } from "./ConversationToolbar";
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { X } from "lucide-react";
import { toast } from "sonner";
import { fetchMessages, askQuestion } from "@/store/chat/chatThunk";
import {
  fetchAttachedDocuments,
  uploadDocument,
  attachDocuments,
  detachDocument,
} from "@/store/document/documentThunk";
import { fileValidation, isProcessing } from "@/pages/research/researchHelpers";
import { DocumentsDialog } from "@/pages/research/documents/DocumentsDialog";
import { SourceDialog } from "@/pages/research/shared/SourceDialog";
import { ErrorNotice, Busy } from "@/pages/research/shared/Status";
export function Conversation({
  workspace,
  chat,
  onChatChanged,
  onWorkspaceChanged,
}) {
  const dispatch = useDispatch();
  const chatState = useSelector((state) => state.chat);
  const documentState = useSelector((state) => state.document);
  const noDocuments = workspace.docCount === 0;
  const metadata = chatState.answers;
  const sameChat = chatState.chatId === chat.id;
  const messages = sameChat ? chatState.messages : [];
  const messagesLoading =
    !sameChat || (!chatState.messagesLoaded && chatState.messagesLoading);
  const messagesError = sameChat ? chatState.messagesError : null;
  const sending = sameChat && chatState.sending;
  const sameAttachments = documentState.chatId === chat.id;
  const docs = sameAttachments ? documentState.attached : [];
  const attachmentsLoading =
    !sameAttachments ||
    (!documentState.attachmentsLoaded && documentState.attachmentsLoading);
  const attachmentError = sameAttachments
    ? documentState.attachmentError
    : null;
  function refreshHistory() {
    dispatch(
      fetchMessages({
        chatId: chat.id,
      }),
    );
  }
  function loadEarlierMessages() {
    dispatch(
      fetchMessages({ chatId: chat.id, beforeSeq: chatState.nextCursor }),
    );
  }
  function refreshAttachments() {
    dispatch(fetchAttachedDocuments(chat.id));
  }
  const [removingId, setRemovingId] = useState(null);
  const [question, setQuestion] = useState("");
  const [pendingQuestion, setPendingQuestion] = useState("");
  const [uploading, setUploading] = useState("");
  const [error, setError] = useState(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [citation, setCitation] = useState(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const fileRef = useRef(null);
  const activeRef = useRef(true);
  const requestsRef = useRef(new Set());
  const processing = docs.some(isProcessing);
  useEffect(() => {
    if (!processing) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible")
        dispatch(fetchAttachedDocuments(chat.id));
    }, 4000);
    return () => window.clearInterval(timer);
  }, [dispatch, chat.id, processing]);
  useEffect(() => {
    const requests = requestsRef.current;
    activeRef.current = true;
    const historyTask = dispatch(
      fetchMessages({
        chatId: chat.id,
      }),
    );
    const documentsTask = dispatch(fetchAttachedDocuments(chat.id));
    return () => {
      activeRef.current = false;
      historyTask.abort();
      documentsTask.abort();
      for (const task of requests) task.abort();
    };
  }, [dispatch, chat.id]);
  const latestSeq = messages.at(-1)?.seq;
  useEffect(() => {
    endRef.current?.scrollIntoView({
      block: "end",
    });
  }, [latestSeq, sending]);
  async function tracked(request) {
    requestsRef.current.add(request);
    try {
      return await request.unwrap();
    } finally {
      requestsRef.current.delete(request);
    }
  }
  async function send(event) {
    event.preventDefault();
    const content = question.trim();
    if (
      noDocuments ||
      !content ||
      sending ||
      uploading ||
      messagesLoading ||
      attachmentsLoading ||
      !!messagesError ||
      !!attachmentError
    )
      return;
    setPendingQuestion(content);
    setError(null);
    try {
      const result = await tracked(
        dispatch(
          askQuestion({
            chatId: chat.id,
            workspaceId: workspace.id,
            content,
          }),
        ),
      );
      if (!activeRef.current) return;
      refreshHistory();
      onChatChanged?.();
      setQuestion("");
      if (result.assistantMessage.status === "FAILED")
        toast.error(
          "Your question was saved, but the answer failed. You can ask again.",
        );
    } catch (failure) {
      if (activeRef.current) {
        setError(failure);
        refreshHistory();
      }
    } finally {
      if (activeRef.current) {
        setPendingQuestion("");
        inputRef.current?.focus();
      }
    }
  }
  async function uploadFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const invalid = fileValidation(file);
    if (invalid) {
      toast.error(invalid);
      return;
    }
    setUploading(`Uploading ${file.name}…`);
    setError(null);
    let uploaded = false;
    try {
      const doc = await tracked(
        dispatch(
          uploadDocument({
            workspaceId: workspace.id,
            file,
          }),
        ),
      );
      uploaded = true;
      if (activeRef.current) onWorkspaceChanged?.();
      if (!activeRef.current) return;
      setUploading("Attaching PDF to this chat…");
      await tracked(
        dispatch(
          attachDocuments({
            chatId: chat.id,
            documentIds: [doc.id],
          }),
        ),
      );
      if (activeRef.current) refreshAttachments();
      if (activeRef.current)
        toast.success(
          "PDF attached. It will be ready for questions after processing.",
        );
    } catch (failure) {
      if (activeRef.current) {
        setError(failure);
        if (uploaded)
          toast.error(
            "Your PDF was saved. Open Sources to attach it to this chat.",
          );
      }
    } finally {
      if (activeRef.current) setUploading("");
    }
  }
  function chooseSuggestion(value) {
    if (noDocuments) return;
    setQuestion(value);
    inputRef.current?.focus();
  }
  async function removeAttachment(doc) {
    if (removingId) return;
    setRemovingId(doc.id);
    setError(null);
    try {
      await tracked(
        dispatch(
          detachDocument({
            chatId: chat.id,
            documentId: doc.id,
          }),
        ),
      );
      if (activeRef.current) toast.success("Document removed from this chat");
    } catch (failure) {
      if (activeRef.current && failure?.name !== "AbortError")
        setError(failure);
    } finally {
      if (activeRef.current) setRemovingId(null);
    }
  }
  const busy = sending || !!uploading || !!removingId;
  const blocked =
    noDocuments ||
    busy ||
    messagesLoading ||
    attachmentsLoading ||
    !!messagesError ||
    !!attachmentError;
  return (
    <section
      className={"conversation flex [flex:1] flex-col min-h-0 min-w-0"}
      aria-label={chat.title || "Research conversation"}
    >
      <ConversationToolbar
        docs={docs}
        setLibraryOpen={setLibraryOpen}
        busy={busy}
      />
      <MessageHistory
        noDocuments={noDocuments}
        messagesLoading={messagesLoading}
        messagesError={messagesError}
        refreshHistory={refreshHistory}
        chatState={chatState}
        onLoadEarlier={loadEarlierMessages}
        messages={messages}
        sending={sending}
        chooseSuggestion={chooseSuggestion}
        busy={busy}
        metadata={metadata}
        setCitation={setCitation}
        pendingQuestion={pendingQuestion}
        endRef={endRef}
      />
      <div className={"composer-area w-[min(850px,_100%)] p-[12px_30px_23px] mx-auto shrink-0 max-[760px]:p-[8px_15px_15px] max-[380px]:px-[11px]"}>
        {attachmentError && (
          <ErrorNotice error={attachmentError} onRetry={refreshAttachments} />
        )}

        {docs.length > 0 && (
          <AttachedDocuments
            docs={docs}
            setCitation={setCitation}
            busy={busy}
            documentState={documentState}
            removeAttachment={removeAttachment}
            removingId={removingId}
          />
        )}
        {processing && (
          <p className={"processing-note text-[9px] text-[#a3a9bf] m-[0_0_9px]"} role="status">
            Your PDF is being prepared. It can support answers once it is ready.
          </p>
        )}
        {uploading && <Busy>{uploading}</Busy>}
        {error && (
          <div className={"send-error relative mb-[10px] [&_>_.research-error]:pr-[38px] [&_>_.icon-button]:absolute [&_>_.icon-button]:right-[5px] [&_>_.icon-button]:top-[5px]"}>
            <ErrorNotice error={error} />
            <button
              className={"icon-button inline-flex items-center justify-center shrink-0 [background:transparent] text-[#93a0b7] [border:0] w-[30px] h-[30px] rounded-[6px] [&:hover]:text-[#e4d9ff] [&:hover]:bg-[#a78bfa12]"}
              aria-label="Dismiss error"
              onClick={() => setError(null)}
            >
              <X size={14} />
            </button>
          </div>
        )}
        <QuestionComposer
          noDocuments={noDocuments}
          send={send}
          inputRef={inputRef}
          question={question}
          setQuestion={setQuestion}
          busy={busy}
          fileRef={fileRef}
          uploadFile={uploadFile}
          setLibraryOpen={setLibraryOpen}
          blocked={blocked}
          sending={sending}
        />
        <div className={"composer-footnote flex justify-between gap-[10px] text-[8px] text-[#64728c] m-[10px_3px_0] [&_>_span:last-child]:whitespace-nowrap max-[1100px]:[&_>_span:last-child]:hidden max-[760px]:text-[7px] max-[760px]:justify-center max-[760px]:text-center"}>
          <span>
            Grounded in your documents. Always check the original source.
          </span>
          <span>Enter to send · Shift + Enter for a new line</span>
        </div>
      </div>
      {libraryOpen && (
        <DocumentsDialog
          workspaceId={workspace.id}
          chatId={chat.id}
          attached={docs}
          onClose={() => {
            setLibraryOpen(false);
            onWorkspaceChanged?.();
          }}
          onChanged={() => {
            refreshAttachments();
            onWorkspaceChanged?.();
          }}
        />
      )}{" "}
      {citation && (
        <SourceDialog citation={citation} onClose={() => setCitation(null)} />
      )}
    </section>
  );
}
