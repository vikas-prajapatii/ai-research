import { Check, FileText, LoaderCircle, X } from "lucide-react";
import { documentName } from "@/pages/research/researchHelpers";
export function AttachedDocuments({
  docs,
  setCitation,
  busy,
  documentState,
  removeAttachment,
  removingId,
}) {
  return (
    <div className="composer-attachments" aria-label="Attached documents">
      <p className={"attachment-heading m-[0_0_8px] text-[11px] text-[#a3a9bf]"}>
        Attached to this chat · {docs.length}
      </p>
      <div className={"composer-documents flex flex-wrap gap-[7px] mb-[9px] overflow-auto max-h-[154px] [&_.attached-chip]:max-w-full [&_.attached-chip]:w-[300px] [&_.attached-chip]:p-[5px] [&_.attached-chip]:gap-[3px] max-[600px]:[&_.attached-chip]:w-full"}>
        {docs.map((doc) => (
          <div
            className={`attached-chip flex items-center gap-[7px] max-w-[230px] [border:1px_solid_#32304b] bg-[#a78bfa0c] text-[#b9adcf] p-[6px_8px] rounded-[6px] text-[9px] min-w-0 [&_>_span]:overflow-hidden [&_>_span]:whitespace-nowrap [&_>_span]:text-ellipsis [&_>_svg]:shrink-0 [&_>_svg:last-child]:text-[#7fbca8] [&.failed]:[border-color:#f0718540] [&.failed]:text-[#e9a0ad] max-[380px]:max-w-[155px] ${doc.status === "FAILED" ? "failed" : ""}`}
            key={doc.id}
          >
            <button
              type="button"
              className={"attachment-details flex items-center gap-[9px] min-w-0 [flex:1] p-[5px] text-left rounded-[4px] [&_>_svg]:shrink-0 [&:focus-visible]:[outline:2px_solid_#a78bfa] [&:focus-visible]:outline-offset-[2px]"}
              onClick={() =>
                setCitation({
                  documentId: doc.id,
                })
              }
              aria-label={`Preview ${documentName(doc)}`}
              title={documentName(doc)}
            >
              <FileText size={18} />
              <span className={"attachment-copy flex flex-col gap-[4px] min-w-0 [&_strong]:text-[11px] [&_strong]:font-medium [&_strong]:overflow-hidden [&_strong]:whitespace-nowrap [&_strong]:text-ellipsis [&_strong]:text-[#e3dff0] [&_>_span]:text-[10px] [&_>_span]:text-[#a3a9bf]"}>
                <strong>{documentName(doc)}</strong>
              </span>
              {doc.status === "READY" ? (
                <Check size={13} />
              ) : doc.status === "FAILED" ? null : (
                <LoaderCircle size={13} className="animate-spin" />
              )}
            </button>
            <button
              type="button"
              className={"attachment-remove grid place-items-center w-[30px] h-[30px] shrink-0 rounded-[5px] text-[#a3a9bf] [&:hover:not(:disabled)]:bg-[#f0718520] [&:hover:not(:disabled)]:text-[#f49cab] [&:disabled]:opacity-[.45] [&:disabled]:cursor-wait [&:focus-visible]:[outline:2px_solid_#a78bfa] [&:focus-visible]:outline-offset-[2px]"}
              aria-label={`Remove ${documentName(doc)} from this chat`}
              title="Remove from this chat; keep in workspace"
              disabled={busy || documentState.changing}
              onClick={() => removeAttachment(doc)}
            >
              {removingId === doc.id ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <X size={14} />
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
