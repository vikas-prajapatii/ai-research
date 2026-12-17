import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
function MessageScope({ count }) {
  return (
    <>
      <span className={"scope-dot h-[5px] w-[5px] bg-[#8271ae] rounded-[50%] inline-block"} />
      {count
        ? `${count} attached ${count === 1 ? "source" : "sources"}`
        : "Searching your workspace"}
      <span className={"scope-separator text-[#42506b] m-[0_3px] max-[380px]:hidden"}>·</span> PDF research
    </>
  );
}
export function ConversationToolbar({ docs, setLibraryOpen, busy }) {
  return (
    <div className={"conversation-toolbar flex items-center justify-between p-[12px_33px] text-[#7e8ca7] gap-[10px] [&_>_span]:flex [&_>_span]:items-center [&_>_span]:gap-[7px] [&_>_span]:text-[9px] [&_>_button]:text-[10px] [&_>_button]:text-[#a3afc7] [&_>_button]:gap-[7px] [&_>_button]:h-[30px] max-[1100px]:px-[25px] max-[760px]:p-[10px_18px] max-[760px]:[&_>_span]:text-[8px] max-[760px]:[&_>_span]:gap-[5px] max-[380px]:[&_>_span]:max-w-[190px] max-[380px]:[&_>_span]:overflow-hidden max-[380px]:[&_>_span]:whitespace-nowrap"}>
      <span>
        <MessageScope count={docs.length} />
      </span>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setLibraryOpen(true)}
        disabled={busy}
      >
        <FileText size={14} /> Sources
        {docs.length > 0 && <span className={"source-count text-[8px] p-[0_5px] bg-[#353047] rounded-[4px] text-[#bba1f5]"}>{docs.length}</span>}
      </Button>
    </div>
  );
}
