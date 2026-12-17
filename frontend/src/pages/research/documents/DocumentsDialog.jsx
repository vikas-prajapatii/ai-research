import { DeleteDocumentConfirmation } from "./DeleteDocumentConfirmation";
import { DocumentFilters } from "./DocumentFilters";
import { DocumentCard } from "./DocumentCard";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FileText, Unlink } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  deleteDocument,
  fetchDocuments,
  attachDocuments,
  detachDocument,
  retryDocument,
} from "@/store/document/documentThunk";
import { apiError } from "@/pages/research/researchHelpers";
import { SourceDialog } from "@/pages/research/shared/SourceDialog";
import { Busy, ErrorNotice } from "@/pages/research/shared/Status";
export function DocumentsDialog({
  workspaceId,
  chatId,
  attached,
  onClose,
  onChanged,
}) {
  const dispatch = useDispatch();
  const [search, setSearch] = useState("");
  const [q, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [preview, setPreview] = useState(null);
  const [deletingDocument, setDeletingDocument] = useState(null);
  const documentState = useSelector((state) => state.document);
  const sameWorkspace = documentState.workspaceId === workspaceId;
  const busy = documentState.changing || documentState.deleting;
  const loading =
    !sameWorkspace || (!documentState.loaded && documentState.loading);
  const error = sameWorkspace ? documentState.error : null;
  const items = sameWorkspace
    ? documentState.items.map(
        (doc) => attached.find((item) => item.id === doc.id) || doc,
      )
    : [];
  useEffect(() => {
    const task = dispatch(
      fetchDocuments({
        workspaceId,
        q,
        status,
      }),
    );
    return () => task.abort();
  }, [dispatch, workspaceId, q, status]);
  function refreshDocuments() {
    dispatch(
      fetchDocuments({
        workspaceId,
        q,
        status,
      }),
    );
  }
  async function changeDocument(doc, included) {
    try {
      if (included)
        await dispatch(
          detachDocument({
            chatId,
            documentId: doc.id,
          }),
        ).unwrap();
      else
        await dispatch(
          attachDocuments({
            chatId,
            documentIds: [doc.id],
          }),
        ).unwrap();
      onChanged?.();
      refreshDocuments();
    } catch (error) {
      toast.error(apiError(error));
    }
  }
  async function retryFile(doc) {
    try {
      await dispatch(
        retryDocument({
          documentId: doc.id,
        }),
      ).unwrap();
      toast.success("Document processing restarted");
      onChanged?.();
      refreshDocuments();
    } catch (error) {
      toast.error(apiError(error));
    }
  }
  async function removeFile() {
    try {
      await dispatch(deleteDocument(deletingDocument.id)).unwrap();
      setDeletingDocument(null);
      toast.success("Document deleted from the workspace");
      onChanged?.();
      refreshDocuments();
    } catch (error) {
      toast.error(apiError(error));
    }
  }
  if (preview)
    return (
      <SourceDialog
        citation={{
          documentId: preview.id,
        }}
        onClose={() => setPreview(null)}
      />
    );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className={"research-dialog [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-[0.5] [&_input:focus-visible]:[outline:2px_solid_#b699ff] [&_input:focus-visible]:outline-offset-[3px] [&_textarea:focus-visible]:[outline:2px_solid_#b699ff] [&_textarea:focus-visible]:outline-offset-[3px] [&_button:focus-visible]:[outline:2px_solid_#b699ff] [&_button:focus-visible]:outline-offset-[3px] bg-[#111827]! text-[#edf1fa]! [border:1px_solid_#2c3750]! rounded-[16px]! p-[28px]! shadow-[0_25px_100px_#0007]! [color-scheme:dark] [font-family:\"DM_Sans\",_Arial,_sans-serif] [&_[data-slot=dialog-title]]:text-[23px] [&_[data-slot=dialog-title]]:font-medium [&_[data-slot=dialog-title]]:tracking-[-0.6px] [&_[data-slot=dialog-title]]:leading-[1.25] [&_[data-slot=dialog-title]]:pr-[16px] [&_[data-slot=dialog-description]]:text-[#96a4bf] [&_[data-slot=dialog-description]]:text-[12px] [&_[data-slot=dialog-description]]:leading-[1.9] [&_[data-slot=dialog-description]]:mt-[10px] [&_[data-slot=dialog-close]]:[background:transparent] [&_[data-slot=dialog-close]]:[border:0] [&_[data-slot=dialog-close]]:text-[#a0abc0] [&_[data-slot=dialog-close]]:cursor-pointer [&_.muted]:text-[#8898b3] [&_.muted]:text-[10px] max-[760px]:max-w-[calc(100%_-_32px)]! max-[760px]:p-[24px]! max-[760px]:[&_[data-slot=dialog-title]]:text-[22px] [&_[data-slot=button]]:appearance-none [&_[data-slot=button]]:[border:1px_solid_transparent] [&_[data-slot=button]]:[background:transparent] [&_[data-slot=button]]:text-[#b8c4da] [&_[data-slot=button]]:shadow-[none] [&_[data-slot=button][data-variant=default]]:bg-[#8b5cf6] [&_[data-slot=button][data-variant=default]]:text-[#fff] [&_[data-slot=button][data-variant=outline]]:bg-[#101725] [&_[data-slot=button][data-variant=outline]]:[border-color:#303d57] [&_[data-slot=button][data-variant=outline]]:text-[#c7d1e6] [&_[data-slot=button][data-variant=secondary]]:bg-[#25243c] [&_[data-slot=button][data-variant=secondary]]:text-[#d8c6fb] [&_[data-slot=button]:hover:not(:disabled)]:[filter:brightness(1.12)] document-dialog max-w-[650px]!"}>
        <DialogHeader>
          <DialogTitle>Choose your research sources.</DialogTitle>
          <DialogDescription>
            Attach PDFs to focus this chat. With no attachments, answers search
            the whole workspace.
          </DialogDescription>
        </DialogHeader>
        <DocumentFilters
          setQuery={setQuery}
          search={search}
          setSearch={setSearch}
          status={status}
          setStatus={setStatus}
        />
        {deletingDocument && (
          <DeleteDocumentConfirmation
            deletingDocument={deletingDocument}
            busy={busy}
            removeFile={removeFile}
            documentState={documentState}
            setDeletingDocument={setDeletingDocument}
          />
        )}
        <div className={"document-library max-h-[55vh] overflow-auto my-[5px] [scrollbar-width:thin] [scrollbar-color:#3a435b_transparent] [&_>_button]:flex [&_>_button]:m-[20px_auto_5px] [&_>_button]:text-[11px] max-[760px]:max-h-[48vh] max-[380px]:max-h-[45vh]"}>
          {loading ? (
            <Busy>Loading documents…</Busy>
          ) : error ? (
            <ErrorNotice error={error} onRetry={refreshDocuments} />
          ) : items.length === 0 ? (
            <div className={"library-empty text-center text-[#8795af] p-[35px_15px] [&_>_svg]:text-[#9f8abf] [&_>_svg]:mb-[15px] [&_h3]:text-[16px] [&_h3]:font-normal [&_h3]:mb-[10px] [&_p]:text-[11px] [&_p]:leading-[1.9]"}>
              <FileText size={30} />
              <h3>
                {q || status ? "No matching documents." : "No papers here yet."}
              </h3>
              <p>Use the paperclip in the chat to upload your first PDF.</p>
            </div>
          ) : (
            items.map((doc) => {
              const included = attached.some((item) => item.id === doc.id);
              return (
                <DocumentCard
                  key={doc.id}
                  doc={doc}
                  setPreview={setPreview}
                  busy={busy}
                  setDeletingDocument={setDeletingDocument}
                  retryFile={retryFile}
                  included={included}
                  changeDocument={changeDocument}
                />
              );
            })
          )}
          {documentState.page + 1 < documentState.totalPages && (
            <Button
              variant="outline"
              onClick={() =>
                dispatch(
                  fetchDocuments({
                    workspaceId,
                    q,
                    status,
                    page: documentState.page + 1,
                  }),
                )
              }
              disabled={documentState.loading}
            >
              {documentState.loading ? "Loading…" : "Load more PDFs"}
            </Button>
          )}
        </div>
        <p className={"library-note flex items-start gap-[7px] text-[#8a98b1] text-[10px] leading-[1.8] [&_>_svg]:shrink-0 [&_>_svg]:mt-[3px]"}>
          <Unlink size={13} /> Detaching removes a source from this chat, not
          from your workspace.
        </p>
      </DialogContent>
    </Dialog>
  );
}
