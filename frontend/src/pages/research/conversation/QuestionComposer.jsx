import { ArrowUp, LoaderCircle, Paperclip, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
export function QuestionComposer({
  noDocuments,
  send,
  inputRef,
  question,
  setQuestion,
  busy,
  fileRef,
  uploadFile,
  setLibraryOpen,
  blocked,
  sending,
}) {
  return (
    <form className={"question-composer p-[14px_14px_10px] [border:1px_solid_#35304e] rounded-[13px] [background:linear-gradient(120deg,_#141925,_#111624)] shadow-[0_8px_28px_#0002] [&:focus-within]:[border-color:#8b6bbd] [&_textarea]:[border:0] [&_textarea]:[background:transparent] [&_textarea]:resize-y [&_textarea]:min-h-[52px] [&_textarea]:max-h-[180px] [&_textarea]:w-full [&_textarea]:text-[#e3e8f5] [&_textarea]:text-[13px] [&_textarea]:leading-[1.8] [&_textarea]:p-[0_4px] [&_textarea]:shadow-[none] [&_textarea]:[outline:none]! [&_textarea]:rounded-[0] [&_textarea::placeholder]:text-[#6f7c95] [&_textarea:focus-visible]:shadow-[none] max-[760px]:p-[12px_11px_9px] max-[760px]:[&_textarea]:text-[16px] max-[760px]:[&_textarea]:min-h-[50px]"} onSubmit={send}>
      <label className="sr-only" htmlFor="question">
        Ask your research a question
      </label>
      <Textarea
        ref={inputRef}
        id="question"
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        placeholder={noDocuments ? "Upload a document to start asking questions" : "Ask your research a question…"}
        aria-describedby={noDocuments ? "workspace-documents-notice" : undefined}
        disabled={busy || noDocuments}
        rows={2}
        onKeyDown={(event) => {
          if (
            event.key === "Enter" &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();
            event.currentTarget.form.requestSubmit();
          }
        }}
      />
      <div className={"composer-bottom flex items-center justify-between mt-[5px] [&_>_div]:flex [&_>_div]:items-center [&_>_div]:gap-[6px] [&_button:not(.send-button)]:h-[30px] [&_button:not(.send-button)]:text-[10px] [&_button:not(.send-button)]:text-[#9aa6be] [&_button:not(.send-button)]:p-[4px_8px] max-[760px]:[&_button:not(.send-button)]:text-[9px]"}>
        <div>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,application/pdf"
            className="sr-only"
            id="chat-pdf"
            onChange={uploadFile}
            disabled={busy}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
          >
            <Paperclip size={16} />
            <span>Upload PDF</span>
          </Button>
          <span className={"composer-divider h-[12px] w-[1px] bg-[#303749]"} />
          <button
            type="button"
            className={"icon-button inline-flex items-center justify-center shrink-0 [background:transparent] text-[#93a0b7] [border:0] w-[30px] h-[30px] rounded-[6px] [&:hover]:text-[#e4d9ff] [&:hover]:bg-[#a78bfa12]"}
            aria-label="Choose workspace sources"
            onClick={() => setLibraryOpen(true)}
            disabled={busy}
          >
            <Plus size={17} />
          </button>
        </div>
        <Button
          type="submit"
          className={"send-button w-[33px]! h-[33px]! bg-[#9270df]! [border:1px_solid_#b699ff33] text-[white] rounded-[8px] [&:hover]:bg-[#a082ec]! [&:disabled]:bg-[#51416e]! [&:disabled]:text-[#b3a0ce]"}
          size="icon"
          aria-label="Send question"
          disabled={blocked || !question.trim()}
        >
          {sending ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : (
            <ArrowUp size={19} />
          )}
        </Button>
      </div>
    </form>
  );
}
