import { ChatList } from "./ChatList";
import { WorkspaceList } from "./WorkspaceList";
import { Link } from "react-router-dom";
import { LogOut, Plus, Search, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorNotice, Busy } from "@/pages/research/shared/Status";
export function ResearchSidebar({
  sidebarOpen,
  setSidebarOpen,
  setDialog,
  workspaceLoading,
  workspaceError,
  refreshWorkspaces,
  workspaceList,
  workspaceId,
  selectWorkspace,
  workspace,
  chatList,
  filter,
  setFilter,
  chatsLoading,
  chatError,
  refreshChats,
  params,
  selectChat,
  user,
  logout,
}) {
  return (
    <aside
      className={`research-sidebar flex flex-col min-h-0 bg-[#0d121e] [border-right:1px_solid_#222c40] p-[28px_17px_0] [&_.research-busy]:text-[10px] [&_.research-error]:m-[10px] [&_.research-error]:text-[10px] [&_.research-error_>_svg]:hidden max-[1100px]:px-[12px] max-[760px]:hidden max-[760px]:fixed max-[760px]:z-[51] max-[760px]:inset-[0_auto_0_0] max-[760px]:w-[min(300px,_85vw)] max-[760px]:shadow-[20px_0_90px_#0007] max-[760px]:[&.is-open]:flex ${sidebarOpen ? "is-open" : ""}`}
      aria-label="Research navigation"
      onKeyDown={(event) => {
        if (event.key === "Escape") setSidebarOpen(false);
      }}
    >
      <div className={"sidebar-brand p-[0_12px_34px] flex items-center justify-between [&_.brand]:text-[21px] [&_.brand]:gap-[10px] [&_.brand_svg]:text-[#b091fb] max-[1100px]:px-[8px] max-[1100px]:[&_.brand]:text-[19px]"}>
        <Link to="/" className={"brand flex items-center gap-[5px] text-[23px] tracking-[-1px] font-bold whitespace-nowrap max-[420px]:text-[21px]"}>
          <Sparkles size={25} />
          <span>
            noir<span className={"brand-light font-normal"}>research</span>
          </span>
        </Link>
        <button
          className={"icon-button items-center justify-center shrink-0 [background:transparent] text-[#93a0b7] [border:0] w-[30px] h-[30px] rounded-[6px] [&:hover]:text-[#e4d9ff] [&:hover]:bg-[#a78bfa12] mobile-close hidden max-[760px]:inline-flex"}
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        >
          <X size={18} />
        </button>
      </div>
      <div className={"sidebar-main [flex:1] min-h-0 overflow-auto [scrollbar-width:thin] [scrollbar-color:#31394d_transparent]"}>
        <div className={"sidebar-section-label text-[9px] tracking-[1.7px] text-[#8793ad] font-semibold flex items-center justify-between p-[0_12px] mb-[10px]"}>
          YOUR WORKSPACES
          <button
            className={"icon-button inline-flex items-center justify-center shrink-0 [background:transparent] text-[#93a0b7] [border:0] w-[30px] h-[30px] rounded-[6px] [&:hover]:text-[#e4d9ff] [&:hover]:bg-[#a78bfa12]"}
            aria-label="Create workspace"
            onClick={() => setDialog("workspace")}
          >
            <Plus size={16} />
          </button>
        </div>
        {workspaceLoading ? (
          <Busy>Loading workspaces…</Busy>
        ) : workspaceError ? (
          <ErrorNotice error={workspaceError} onRetry={refreshWorkspaces} />
        ) : (
          <WorkspaceList
            workspaceList={workspaceList}
            workspaceId={workspaceId}
            selectWorkspace={selectWorkspace}
          />
        )}
        <Button
          className={"new-chat-button w-[calc(100%_-_12px)] m-[22px_6px_30px] h-[40px] justify-start! p-[10px_14px]! text-[12px]! bg-[#8860df]! [border:1px_solid_#b18fff40] text-[white] [&_>_span]:ml-auto [&_>_span]:opacity-[0.8] [&:hover]:bg-[#9871ee]!"}
          onClick={() => setDialog("chat")}
          disabled={!workspace}
        >
          <Plus size={17} /> New chat <span>↗</span>
        </Button>
        <div className={"sidebar-section-label text-[9px] tracking-[1.7px] text-[#8793ad] font-semibold flex items-center justify-between p-[0_12px] chats-heading mb-[13px] [&_>_span]:text-[9px] [&_>_span]:tracking-[0] [&_>_span]:bg-[#1d2435] [&_>_span]:p-[1px_6px] [&_>_span]:rounded-[4px]"}>
          CONVERSATIONS <span>{chatList?.length || 0}</span>
        </div>
        {workspace && (
          <>
            <div className={"sidebar-search relative m-[0_8px_12px] [&_>_svg]:absolute [&_>_svg]:top-[11px] [&_>_svg]:left-[9px] [&_>_svg]:text-[#67748e] [&_input]:h-[36px] [&_input]:text-[11px] [&_input]:bg-[#090e18] [&_input]:[border:1px_solid_#1d2638] [&_input]:pl-[30px] [&_input]:text-[#c2cce0] [&_input]:rounded-[6px] [&_input]:w-full [&_input]:shadow-[none] [&_input::placeholder]:text-[#71809b]"}>
              <Search size={14} />
              <Input
                aria-label="Find a conversation"
                placeholder="Find a conversation…"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              />
            </div>
            {chatsLoading || (chatsLoading && !chatList) ? (
              <Busy>Loading chats…</Busy>
            ) : chatError ? (
              <ErrorNotice error={chatError} onRetry={refreshChats} />
            ) : (
              <ChatList
                chatList={chatList}
                filter={filter}
                params={params}
                selectChat={selectChat}
              />
            )}
          </>
        )}
      </div>
      <div className={"sidebar-tip flex gap-[12px] items-center [background:linear-gradient(115deg,_#7761b012,_#5596bc08)] [border:1px_solid_#8c78c01a] rounded-[9px] m-[22px_7px] text-[#a69ac4] p-[15px] text-[10px] leading-[1.8]"}>
        <Sparkles size={15} />
        <p>
          Good questions lead
          <br />
          to new perspectives.
        </p>
      </div>
      <div className={"sidebar-account [border-top:1px_solid_#20283a] flex items-center gap-[10px] p-[20px_8px] [&_>_div]:min-w-0 [&_>_div]:[flex:1] [&_strong]:block [&_strong]:font-medium [&_strong]:text-[11px] [&_strong]:overflow-hidden [&_strong]:text-ellipsis [&_strong]:whitespace-nowrap [&_small]:block [&_small]:overflow-hidden [&_small]:text-ellipsis [&_small]:text-[#7d8ba6] [&_small]:whitespace-nowrap [&_small]:text-[9px] [&_small]:mt-[2px]"}>
        <span className={"user-avatar grid place-items-center bg-[#342b4c] [border:1px_solid_#71618e55] text-[#d6c5fc] rounded-[50%] w-[33px] h-[33px] shrink-0 text-[12px]"}>
          {user?.fullName?.trim().charAt(0).toUpperCase() || "U"}
        </span>
        <Link to="/app/profile" aria-label="View your profile" className="min-w-0 flex-1 rounded-md outline-none hover:text-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400">
          <strong>{user?.fullName}</strong>
          <small>{user?.email}</small>
        </Link>
        <button className={"icon-button inline-flex items-center justify-center shrink-0 [background:transparent] text-[#93a0b7] [border:0] w-[30px] h-[30px] rounded-[6px] [&:hover]:text-[#e4d9ff] [&:hover]:bg-[#a78bfa12]"} aria-label="Log out" onClick={logout}>
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  );
}
