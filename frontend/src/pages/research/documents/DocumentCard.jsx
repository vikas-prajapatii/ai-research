import {
  Trash2,
  Eye,
  FileText,
  Check,
  LoaderCircle,
  Plus,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  documentName,
  documentStatus,
  formatBytes,
} from "@/pages/research/researchHelpers";
export function DocumentCard({
  doc,
  setPreview,
  busy,
  setDeletingDocument,
  retryFile,
  included,
  changeDocument,
}) {
  return (
    <article className={"library-document flex items-center gap-[12px] p-[16px_0] [border-bottom:1px_solid_#243047] [&_>_div:nth-child(2)]:min-w-0 [&_>_div:nth-child(2)]:[flex:1] [&_h3]:text-[12px] [&_h3]:whitespace-nowrap [&_h3]:text-ellipsis [&_h3]:overflow-hidden [&_h3]:font-normal [&_h3]:leading-[1.6] [&_h3]:tracking-[0] [&_p]:text-[10px] [&_p]:text-[#8a9ab5] [&_p]:mt-[4px] [&_p]:leading-[1.7] [&_.field-error]:text-[#fda4af] max-[760px]:gap-[9px] max-[760px]:[&_h3]:text-[11px] max-[760px]:[&_p]:text-[8px]"}>
      <span className={"document-icon grid place-items-center [border:1px_solid_#6f5f9744] bg-[#a78bfa0c] text-[#ae99d2] rounded-[8px] w-[37px] h-[42px] shrink-0 max-[760px]:h-[35px] max-[760px]:w-[29px]"}>
        <FileText size={19} />
      </span>
      <div>
        <h3 title={documentName(doc)}>{documentName(doc)}</h3>
        <p>
          {formatBytes(doc.sizeBytes)}
          {doc.pageCount ? ` · ${doc.pageCount} pages` : ""} ·{" "}
          <span className={`doc-status [&.status-ready]:text-[#8bc7b5] [&.status-failed]:text-[#ed9ba9] status-${doc.status.toLowerCase()}`}>
            {documentStatus(doc)}
          </span>
        </p>
        {doc.status === "FAILED" && (
          <p className={"field-error text-[#fda4af] text-[11px] leading-[1.5]"}>
            {doc.errorMessage || "Could not process this PDF."}
          </p>
        )}
      </div>
      <div className={"document-actions flex gap-[3px] items-center [&_button]:text-[10px] [&_button]:gap-[5px] [&_button]:h-[30px] max-[760px]:[&_.desktop-text]:hidden max-[760px]:[&_button]:p-[5px_8px]"}>
        <Button
          size="icon"
          variant="ghost"
          aria-label={`Preview ${documentName(doc)}`}
          onClick={() => setPreview(doc)}
          disabled={busy}
        >
          <Eye size={15} />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label={`Delete ${documentName(doc)}`}
          onClick={() => setDeletingDocument(doc)}
          disabled={busy}
        >
          <Trash2 size={15} />
        </Button>
        {doc.status === "FAILED" && (
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Retry processing ${documentName(doc)}`}
            onClick={() => retryFile(doc)}
            disabled={busy}
          >
            <RotateCcw size={15} />
          </Button>
        )}
        <Button
          size="sm"
          variant={included ? "secondary" : "outline"}
          onClick={() => changeDocument(doc, included)}
          disabled={busy || doc.status === "FAILED"}
          aria-label={`${included ? "Detach" : "Attach"} ${documentName(doc)}`}
        >
          <span className="desktop-text">{included ? "Attached" : "Add"}</span>
          {busy ? (
            <LoaderCircle className="animate-spin" size={14} />
          ) : included ? (
            <Check size={14} />
          ) : (
            <Plus size={14} />
          )}
        </Button>
      </div>
    </article>
  );
}
