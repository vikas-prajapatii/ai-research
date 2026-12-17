import { z } from "zod";
export const workspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Give your workspace a name.")
    .max(120, "Use up to 120 characters."),
  description: z.string().trim().max(500, "Use up to 500 characters."),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Choose a workspace color."),
});
export const chatSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give your chat a title.")
    .max(200, "Use up to 200 characters."),
});
export function chronologicalMessages(pages = [], extra = []) {
  return [
    ...new Map(
      [...pages.flatMap((page) => page.items), ...extra].map((message) => [
        message.id,
        message,
      ]),
    ).values(),
  ].sort((a, b) => a.seq - b.seq);
}
export function fileValidation(file) {
  if (!file || file.size === 0) return "Choose a PDF that is not empty.";
  if (!file.name.toLowerCase().endsWith(".pdf"))
    return "Only PDF documents are supported.";
  return null;
}
export function apiError(error) {
  if (
    error?.status === "FETCH_ERROR" ||
    (error?.status === 500 && !error?.data)
  )
    return "Unable to reach the research server. Check your connection and try again.";
  if (error?.status === "TIMEOUT_ERROR")
    return "The request timed out. Refresh the conversation before retrying; your question may already be saved.";
  if (error?.status === 429)
    return "Too many requests. Please wait a moment and try again.";
  return (
    error?.data?.error?.message || "Something went wrong. Please try again."
  );
}
export function documentName(doc) {
  return doc.displayName || doc.originalFilename || "Untitled PDF";
}
export function isProcessing(doc) {
  return !["READY", "FAILED"].includes(doc.status);
}
export function documentStatus(doc) {
  const names = {
    PENDING: "Queued",
    UPLOADED: "Queued",
    EXTRACTING: "Reading PDF",
    CHUNKING: "Organizing text",
    EMBEDDING: "Preparing for questions",
    READY: "Ready",
    FAILED: "Processing failed",
  };
  return names[doc.status] || "Processing";
}
export function formatBytes(bytes = 0) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
