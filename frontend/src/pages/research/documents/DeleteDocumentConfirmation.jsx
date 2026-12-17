import { Button } from "@/components/ui/button";
import { documentName } from "@/pages/research/researchHelpers";
export function DeleteDocumentConfirmation({
  deletingDocument,
  busy,
  removeFile,
  documentState,
  setDeletingDocument,
}) {
  return (
    <div className="rounded-lg border border-red-900 p-3" role="alert">
      <p>
        Delete {documentName(deletingDocument)} from this workspace and all
        chats? This cannot be undone.
      </p>
      <div className="mt-3 flex gap-2">
        <Button variant="destructive" disabled={busy} onClick={removeFile}>
          {documentState.deleting ? "Deleting…" : "Delete document"}
        </Button>
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => setDeletingDocument(null)}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
