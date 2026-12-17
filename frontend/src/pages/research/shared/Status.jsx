import { AlertCircle, LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiError } from "@/pages/research/researchHelpers";
export function ErrorNotice({ error, onRetry, children }) {
  return (
    <div className={"research-error flex gap-[9px] items-start bg-[#fb71850b] [border:1px_solid_#fb718526] text-[#e9a0ad] p-[12px] rounded-[8px] text-[11px] leading-[1.8] [overflow-wrap:anywhere] [&_>_svg]:shrink-0 [&_>_svg]:mt-[3px] [&_button]:text-[#e9bbc4] [&_button]:text-[10px] [&_button]:h-[28px] [&_button]:p-[3px_8px] [&_button]:mt-[5px]"} role="alert">
      <AlertCircle size={16} />
      <div>
        <p>{children || apiError(error)}</p>
        {onRetry && (
          <Button variant="ghost" size="sm" onClick={onRetry}>
            <RefreshCw size={13} /> Try again
          </Button>
        )}
      </div>
    </div>
  );
}
export function Busy({ children = "Loading…" }) {
  return (
    <div className={"research-busy flex items-center justify-center gap-[8px] text-[11px] text-[#9fa9c4] p-[18px]"} role="status">
      <LoaderCircle size={16} className="animate-spin" />
      {children}
    </div>
  );
}
