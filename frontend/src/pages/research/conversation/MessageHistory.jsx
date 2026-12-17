import { ConversationEmpty } from "./ConversationEmpty";
import { ChatMessage } from "./ChatMessage";
import { ArrowUp, LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorNotice, Busy } from "@/pages/research/shared/Status";
export function MessageHistory({
  noDocuments,
  messagesLoading,
  messagesError,
  refreshHistory,
  chatState,
  onLoadEarlier,
  messages,
  sending,
  chooseSuggestion,
  busy,
  metadata,
  setCitation,
  pendingQuestion,
  endRef,
}) {
  return (
    <div
      className={"message-scroll [flex:1] min-h-0 overflow-auto [scrollbar-width:thin] [scrollbar-color:#31394d_transparent] [overscroll-behavior:contain] [outline:none] [&:focus-visible]:[outline:1px_solid_#977bcf] [&:focus-visible]:outline-offset-[-2px]"}
      tabIndex={0}
      aria-label="Conversation history"
    >
      {noDocuments && (
        <div className={"conversation-empty [&_h1]:tracking-[-1.4px] [&_h1]:[font-weight:450] [&_h1]:text-[clamp(27px,_3.1vw,_43px)] [&_h1_>_span]:text-[#b797f5] [&_>_p]:text-[#8b99b3] [&_>_p]:max-w-[450px] [&_>_p]:text-[12px] [&_>_p]:mt-[17px] min-h-full p-[35px_25px] flex flex-col justify-center items-center text-center [&_>_.empty-spark]:w-[60px] [&_>_.empty-spark]:h-[60px] [&_>_.empty-spark]:rounded-[18px] [&_>_.empty-spark]:mb-[25px] [&_.research-eyebrow]:text-[7px] max-[760px]:p-[30px_20px] max-[760px]:[&_h1]:text-[32px] max-[760px]:[&_>_.empty-spark]:h-[52px] max-[760px]:[&_>_.empty-spark]:w-[52px] max-[760px]:[&_>_.empty-spark]:rounded-[15px] max-[760px]:[&_>_.empty-spark]:mb-[24px] max-[760px]:[&_>_p]:text-[11px] max-[380px]:[&_h1]:text-[28px] max-[380px]:[&_.research-eyebrow]:text-[6px]"} role="status" id="workspace-documents-notice">
          <Sparkles size={28} aria-hidden="true" />
          <h1>No documents in this workspace yet.</h1>
          <p>Upload a document first, then ask your research question.</p>
        </div>
      )}
      {messagesLoading ? (
        <Busy>Loading your conversation…</Busy>
      ) : messagesError ? (
        <ErrorNotice error={messagesError} onRetry={refreshHistory} />
      ) : (
        <>
          {chatState.hasMore && (
            <div className={"older-messages text-center p-[4px_0_20px] [&_>_button]:text-[#9f92bc] [&_>_button]:text-[10px]"}>
              <Button
                variant="ghost"
                size="sm"
                onClick={onLoadEarlier}
                disabled={chatState.loadingOlder}
              >
                {chatState.loadingOlder ? (
                  <LoaderCircle size={14} className="animate-spin" />
                ) : (
                  <ArrowUp size={14} />
                )}{" "}
                Load earlier messages
              </Button>
            </div>
          )}
          {messages.length === 0 && !sending ? (
            !noDocuments && <ConversationEmpty
              chooseSuggestion={chooseSuggestion}
              busy={busy}
            />
          ) : (
            <div className={"message-list w-[min(830px,_100%)] m-auto p-[20px_28px_12px] max-[760px]:p-[18px_18px_8px]"}>
              {messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  metadata={metadata[message.id]}
                  onSource={setCitation}
                />
              ))}
              {sending && (
                <>
                  <article className={"chat-message flex gap-[15px] m-[0_0_32px] max-[760px]:gap-[11px] max-[760px]:mb-[26px] user-message [&_.message-avatar]:bg-[#24314a] [&_.message-avatar]:text-[#b5c7e8] [&_.message-avatar]:[border-color:#4a5d7b55]"}>
                    <div className={"message-avatar h-[32px] w-[32px] shrink-0 [border:1px_solid_#62517f55] rounded-[9px] grid place-items-center bg-[#8b5cf610] text-[#bda5e8] text-[11px] max-[760px]:h-[28px] max-[760px]:w-[28px] max-[760px]:rounded-[8px]"}>Y</div>
                    <div className={"message-body [flex:1] min-w-0 pt-[4px]"}>
                      <div className={"message-author text-[11px] text-[#e3e8f3] mb-[10px] flex items-center gap-[12px] [&_>_span]:text-[8px] [&_>_span]:text-[#8698ad] max-[760px]:text-[10px] max-[760px]:gap-[8px] max-[760px]:flex-wrap max-[760px]:[&_>_span]:text-[7px]"}>You</div>
                      <p className={"question-content whitespace-pre-wrap [overflow-wrap:anywhere] text-[#c3cee2] text-[13px] max-[760px]:text-[12px]"}>{pendingQuestion}</p>
                    </div>
                  </article>
                  <div className={"researching flex gap-[12px] items-center text-[11px] text-[#ac9acb] m-[0_0_30px] [&_>_.message-avatar]:mr-[2px] max-[760px]:text-[10px] max-[760px]:gap-[8px]"} role="status">
                    <span className={"message-avatar h-[32px] w-[32px] shrink-0 [border:1px_solid_#62517f55] rounded-[9px] grid place-items-center bg-[#8b5cf610] text-[#bda5e8] text-[11px] max-[760px]:h-[28px] max-[760px]:w-[28px] max-[760px]:rounded-[8px]"}>
                      <Sparkles size={18} />
                    </span>
                    <LoaderCircle size={15} className="animate-spin" />
                    <span>Researching your documents…</span>
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}
      <div ref={endRef} />
    </div>
  );
}
