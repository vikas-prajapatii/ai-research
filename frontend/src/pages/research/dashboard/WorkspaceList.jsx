import { ChevronDown, Layers3 } from "lucide-react";
export function WorkspaceList({ workspaceList, workspaceId, selectWorkspace }) {
  return (
    <div className={"workspace-list grid gap-[5px]"}>
      {workspaceList?.map((item) => (
        <button
          key={item.id}
          className={`workspace-item flex items-center gap-[10px] min-h-[48px] [background:transparent] text-[#a4afc4] [border:1px_solid_transparent] p-[8px_11px] rounded-[8px] w-full text-left text-[12px] [&_>_span:nth-child(2)]:[flex:1] [&_>_span:nth-child(2)]:whitespace-nowrap [&_>_span:nth-child(2)]:overflow-hidden [&_>_span:nth-child(2)]:text-ellipsis [&.active]:bg-[#191a30] [&.active]:[border-color:#8b5cf629] [&.active]:text-[#ded2ff] [&:hover]:bg-[#181c2d] ${workspaceId === item.id ? "active" : ""}`}
          onClick={() => selectWorkspace(item.id)}
          aria-current={workspaceId === item.id ? "true" : undefined}
        >
          <span
            className={"workspace-glyph relative w-[28px] h-[28px] grid place-items-center rounded-[6px] shrink-0"}
          >
            <svg viewBox="0 0 32 32" aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible"><rect x="0.5" y="0.5" width="31" height="31" rx="7" fill={item.color || "#8b5cf6"} fillOpacity="0.12" stroke={item.color || "#8b5cf6"} strokeOpacity="0.35" /></svg>
            <Layers3 size={16} stroke={item.color || "#8b5cf6"} className="relative" />
          </span>
          <span>{item.name}</span>
          {workspaceId === item.id && <ChevronDown size={13} />}
        </button>
      ))}
      {workspaceList?.length === 0 && (
        <p className={"sidebar-empty p-[20px_12px] text-[#7c8aa4] text-[11px] leading-[1.9] [&_>_svg]:mb-[9px] [&_>_svg]:text-[#687892]"}>Create a workspace to begin.</p>
      )}
    </div>
  );
}
