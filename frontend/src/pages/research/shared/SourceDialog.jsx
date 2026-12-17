import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { BookOpen, ExternalLink } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  fetchDocument,
  fetchDocumentContent,
  fetchDocumentDownload,
} from "@/store/document/documentThunk";
import { documentName } from "@/pages/research/researchHelpers";
import { Busy, ErrorNotice } from "@/pages/research/shared/Status";
export function SourceDialog({ citation, onClose }) {
  const dispatch = useDispatch();
  const state = useSelector((state) => state.document);
  const documentId = citation.documentId;
  const offset = Math.max(0, citation.charStart || 0);
  useEffect(() => {
    const tasks = [
      dispatch(fetchDocument(documentId)),
      dispatch(fetchDocumentContent({ documentId, offset })),
      dispatch(fetchDocumentDownload(documentId)),
    ];
    return () => tasks.forEach((task) => task.abort());
  }, [dispatch, documentId, offset]);
  const safeUrl = /^https?:\/\//i.test(state.download?.url || "")
    ? state.download.url
    : null;
  const text = state.content?.content || "";
  const excerpt =
    citation.charEnd != null && citation.charStart != null
      ? text.slice(0, Math.max(0, citation.charEnd - citation.charStart))
      : text;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className={"research-dialog [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-[0.5] [&_input:focus-visible]:[outline:2px_solid_#b699ff] [&_input:focus-visible]:outline-offset-[3px] [&_textarea:focus-visible]:[outline:2px_solid_#b699ff] [&_textarea:focus-visible]:outline-offset-[3px] [&_button:focus-visible]:[outline:2px_solid_#b699ff] [&_button:focus-visible]:outline-offset-[3px] bg-[#111827]! text-[#edf1fa]! [border:1px_solid_#2c3750]! rounded-[16px]! p-[28px]! shadow-[0_25px_100px_#0007]! [color-scheme:dark] [font-family:\"DM_Sans\",_Arial,_sans-serif] [&_[data-slot=dialog-title]]:text-[23px] [&_[data-slot=dialog-title]]:font-medium [&_[data-slot=dialog-title]]:tracking-[-0.6px] [&_[data-slot=dialog-title]]:leading-[1.25] [&_[data-slot=dialog-title]]:pr-[16px] [&_[data-slot=dialog-description]]:text-[#96a4bf] [&_[data-slot=dialog-description]]:text-[12px] [&_[data-slot=dialog-description]]:leading-[1.9] [&_[data-slot=dialog-description]]:mt-[10px] [&_[data-slot=dialog-close]]:[background:transparent] [&_[data-slot=dialog-close]]:[border:0] [&_[data-slot=dialog-close]]:text-[#a0abc0] [&_[data-slot=dialog-close]]:cursor-pointer [&_.muted]:text-[#8898b3] [&_.muted]:text-[10px] max-[760px]:max-w-[calc(100%_-_32px)]! max-[760px]:p-[24px]! max-[760px]:[&_[data-slot=dialog-title]]:text-[22px] [&_[data-slot=button]]:appearance-none [&_[data-slot=button]]:[border:1px_solid_transparent] [&_[data-slot=button]]:[background:transparent] [&_[data-slot=button]]:text-[#b8c4da] [&_[data-slot=button]]:shadow-[none] [&_[data-slot=button][data-variant=default]]:bg-[#8b5cf6] [&_[data-slot=button][data-variant=default]]:text-[#fff] [&_[data-slot=button][data-variant=outline]]:bg-[#101725] [&_[data-slot=button][data-variant=outline]]:[border-color:#303d57] [&_[data-slot=button][data-variant=outline]]:text-[#c7d1e6] [&_[data-slot=button][data-variant=secondary]]:bg-[#25243c] [&_[data-slot=button][data-variant=secondary]]:text-[#d8c6fb] [&_[data-slot=button]:hover:not(:disabled)]:[filter:brightness(1.12)] source-dialog max-w-[650px]! [&_>_a]:text-[12px] [&_>_a]:[justify-self:start] [&_.research-error]:[white-space:normal]"}>
        <DialogHeader>
          <DialogTitle>Follow the evidence.</DialogTitle>
          <DialogDescription>
            {citation.marker
              ? `Source [${citation.marker}]`
              : "Document preview"}
            {citation.pageNumber ? ` · Page ${citation.pageNumber}` : ""} ·
            {citation.chunkIndex != null
              ? `Passage ${citation.chunkIndex + 1}`
              : "Extracted text and original PDF"}
          </DialogDescription>
        </DialogHeader>
        <div className={"source-heading flex items-center gap-[12px] text-[#b69bdd] [&_h3]:text-[13px] [&_h3]:font-normal [&_h3]:leading-[1.6] [&_h3]:[overflow-wrap:anywhere] [&_>_svg]:shrink-0"}>
          <BookOpen size={21} />
          <h3>
            {state.document ? documentName(state.document) : "Source document"}
          </h3>
        </div>
        {state.documentError && (
          <ErrorNotice
            error={state.documentError}
            onRetry={() => dispatch(fetchDocument(documentId))}
          />
        )}
        <div className={"source-excerpt [border:1px_solid_#29364b] bg-[#0b111e] rounded-[9px] p-[20px] max-h-[45vh] overflow-auto whitespace-pre-wrap text-[12px] leading-[1.95] text-[#b8c6dc] [overflow-wrap:anywhere]"}>
          {state.contentLoading ? (
            <Busy>Opening the source passage…</Busy>
          ) : state.contentError ? (
            <ErrorNotice
              error={state.contentError}
              onRetry={() =>
                dispatch(fetchDocumentContent({ documentId, offset }))
              }
            />
          ) : (
            <p>
              {excerpt ||
                "No excerpt is available for this source. Open the original PDF to review the evidence."}
            </p>
          )}
        </div>
        {state.downloadLoading ? (
          <Busy>Preparing the original PDF…</Busy>
        ) : state.downloadError ? (
          <ErrorNotice
            error={state.downloadError}
            onRetry={() => dispatch(fetchDocumentDownload(documentId))}
          />
        ) : (
          safeUrl && (
            <Button asChild variant="outline">
              <a
                href={`${safeUrl}${citation.pageNumber ? `#page=${citation.pageNumber}` : ""}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open original PDF <ExternalLink size={14} />
              </a>
            </Button>
          )
        )}
      </DialogContent>
    </Dialog>
  );
}
