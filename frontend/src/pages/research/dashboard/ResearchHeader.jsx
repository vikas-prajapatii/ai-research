import { FolderOpen, Menu } from "lucide-react";
export function ResearchHeader({
  menuRef,
  sidebarOpen,
  setSidebarOpen,
  workspace,
  chat,
}) {
  return (
    <header className={"research-topbar min-h-[73px] flex items-center justify-between gap-[15px] [border-bottom:1px_solid_#1c2435] p-[0_33px] max-[1100px]:px-[23px] max-[760px]:min-h-[65px] max-[760px]:px-[16px] max-[760px]:justify-start max-[760px]:gap-[12px]"}>
      <button
        ref={menuRef}
        className={"icon-button items-center justify-center shrink-0 [background:transparent] text-[#93a0b7] [border:0] w-[30px] h-[30px] rounded-[6px] [&:hover]:text-[#e4d9ff] [&:hover]:bg-[#a78bfa12] mobile-menu hidden max-[760px]:inline-flex"}
        aria-label="Open navigation"
        aria-expanded={sidebarOpen}
        onClick={() => setSidebarOpen(true)}
      >
        <Menu size={20} />
      </button>
      <div className={"research-breadcrumb flex items-center gap-[12px] text-[11px] text-[#8b98b1] min-w-0 [&_>_span:not(.breadcrumb-divider)]:overflow-hidden [&_>_span:not(.breadcrumb-divider)]:whitespace-nowrap [&_>_span:not(.breadcrumb-divider)]:text-ellipsis [&_>_span:not(.breadcrumb-divider)]:max-w-[210px] [&_strong]:overflow-hidden [&_strong]:whitespace-nowrap [&_strong]:text-ellipsis [&_strong]:max-w-[210px] [&_strong]:text-[#c4cee2] [&_strong]:font-normal [&_svg]:text-[#7786a0] [&_svg]:shrink-0 max-[1100px]:gap-[9px] max-[1100px]:[&_>_span:not(.breadcrumb-divider)]:max-w-[155px] max-[1100px]:[&_strong]:max-w-[155px] max-[760px]:[flex:1] max-[760px]:gap-[8px] max-[760px]:text-[10px] max-[760px]:[&_>_span:not(.breadcrumb-divider)]:max-w-[100px] max-[760px]:[&_strong]:max-w-[170px] max-[380px]:[&_>_span:not(.breadcrumb-divider)]:max-w-[80px] max-[380px]:[&_strong]:max-w-[110px]"}>
        <FolderOpen size={15} />
        <span>{workspace?.name || "Your research"}</span>
        <span className={"breadcrumb-divider text-[#46516a]"}>/</span>
        <strong>{chat?.title || "Overview"}</strong>
      </div>
      <span className={"topbar-badge text-[9px] text-[#a1a8ba] [border:1px_solid_#263044] p-[5px_10px] rounded-[30px] flex gap-[6px] items-center whitespace-nowrap [&_>_span]:w-[5px] [&_>_span]:h-[5px] [&_>_span]:bg-[#8dbfa8] [&_>_span]:rounded-[50%] max-[1100px]:text-[8px] max-[760px]:hidden"}>
        <span /> Research companion
      </span>
    </header>
  );
}
