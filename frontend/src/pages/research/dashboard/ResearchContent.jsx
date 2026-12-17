import { ResearchOverview } from "./ResearchOverview";
import { ResearchHeader } from "./ResearchHeader";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorNotice, Busy } from "@/pages/research/shared/Status";
import { Conversation } from "@/pages/research/conversation/Conversation";
export function ResearchContent({
  menuRef,
  sidebarOpen,
  setSidebarOpen,
  workspace,
  chat,
  workspaceError,
  refreshWorkspaces,
  workspaceLoading,
  params,
  navigate,
  chatsLoading,
  chatError,
  refreshChats,
  workspaceId,
  user,
  setDialog,
}) {
  return (
    <main id="research-main" className={"research-main min-w-0 min-h-0 flex flex-col [background:radial-gradient(ellipse_at_48%_38%,_#614c9d0c,_transparent_62%),_#080b14]"}>
      <ResearchHeader
        menuRef={menuRef}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        workspace={workspace}
        chat={chat}
      />
      {workspaceError ? (
        <div className={"dashboard-empty [flex:1] overflow-auto flex flex-col items-center text-center p-[50px_35px] min-h-0 justify-start [&_h1]:text-[clamp(28px,_3vw,_44px)] [&_h1]:tracking-[-1.4px] [&_h1]:leading-[1.17] [&_h1]:[font-weight:450] [&_h1_>_span]:text-[#b797f5] [&_>_p]:text-[#8b99b3] [&_>_p]:text-[12px] [&_>_p]:leading-[1.9] [&_>_p]:mt-[20px] [&_>_p]:max-w-[450px] [&_>_.research-error]:m-[25px_auto] [&_>_.research-error]:w-[min(440px,_100%)] [&_>_.research-error]:text-left max-[760px]:p-[35px_24px] max-[760px]:justify-start max-[760px]:pt-[65px] max-[760px]:[&_h1]:text-[35px] max-[760px]:[&_>_.research-eyebrow]:text-[7px] max-[380px]:[&_h1]:text-[30px] [&_>_.overview-cards]:shrink-0 [&_>_.overview-actions]:shrink-0"}>
          <Sparkles size={35} />
          <h1>Your research space is waiting.</h1>
          <p>Connect to the research server to load your workspaces.</p>
          <ErrorNotice error={workspaceError} onRetry={refreshWorkspaces} />
          <Button
            variant="outline"
            onClick={() => setSidebarOpen(true)}
            className={"mobile-menu hidden max-[760px]:inline-flex"}
          >
            Open navigation
          </Button>
        </div>
      ) : workspaceLoading && !workspace ? (
        <div className={"dashboard-empty [flex:1] overflow-auto flex flex-col items-center text-center p-[50px_35px] min-h-0 justify-start [&_h1]:text-[clamp(28px,_3vw,_44px)] [&_h1]:tracking-[-1.4px] [&_h1]:leading-[1.17] [&_h1]:[font-weight:450] [&_h1_>_span]:text-[#b797f5] [&_>_p]:text-[#8b99b3] [&_>_p]:text-[12px] [&_>_p]:leading-[1.9] [&_>_p]:mt-[20px] [&_>_p]:max-w-[450px] [&_>_.research-error]:m-[25px_auto] [&_>_.research-error]:w-[min(440px,_100%)] [&_>_.research-error]:text-left max-[760px]:p-[35px_24px] max-[760px]:justify-start max-[760px]:pt-[65px] max-[760px]:[&_h1]:text-[35px] max-[760px]:[&_>_.research-eyebrow]:text-[7px] max-[380px]:[&_h1]:text-[30px] [&_>_.overview-cards]:shrink-0 [&_>_.overview-actions]:shrink-0"}>
          <Busy>Preparing your research space…</Busy>
        </div>
      ) : params.workspaceId && !workspace ? (
        <div className={"dashboard-empty [flex:1] overflow-auto flex flex-col items-center text-center p-[50px_35px] min-h-0 justify-start [&_h1]:text-[clamp(28px,_3vw,_44px)] [&_h1]:tracking-[-1.4px] [&_h1]:leading-[1.17] [&_h1]:[font-weight:450] [&_h1_>_span]:text-[#b797f5] [&_>_p]:text-[#8b99b3] [&_>_p]:text-[12px] [&_>_p]:leading-[1.9] [&_>_p]:mt-[20px] [&_>_p]:max-w-[450px] [&_>_.research-error]:m-[25px_auto] [&_>_.research-error]:w-[min(440px,_100%)] [&_>_.research-error]:text-left max-[760px]:p-[35px_24px] max-[760px]:justify-start max-[760px]:pt-[65px] max-[760px]:[&_h1]:text-[35px] max-[760px]:[&_>_.research-eyebrow]:text-[7px] max-[380px]:[&_h1]:text-[30px] [&_>_.overview-cards]:shrink-0 [&_>_.overview-actions]:shrink-0"}>
          <h1>Workspace not found.</h1>
          <p>Select a workspace from the sidebar.</p>
          <Button onClick={() => navigate("/app")}>
            Go to your workspaces
          </Button>
        </div>
      ) : params.chatId && chatsLoading && !chat ? (
        <div className={"dashboard-empty [flex:1] overflow-auto flex flex-col items-center text-center p-[50px_35px] min-h-0 justify-start [&_h1]:text-[clamp(28px,_3vw,_44px)] [&_h1]:tracking-[-1.4px] [&_h1]:leading-[1.17] [&_h1]:[font-weight:450] [&_h1_>_span]:text-[#b797f5] [&_>_p]:text-[#8b99b3] [&_>_p]:text-[12px] [&_>_p]:leading-[1.9] [&_>_p]:mt-[20px] [&_>_p]:max-w-[450px] [&_>_.research-error]:m-[25px_auto] [&_>_.research-error]:w-[min(440px,_100%)] [&_>_.research-error]:text-left max-[760px]:p-[35px_24px] max-[760px]:justify-start max-[760px]:pt-[65px] max-[760px]:[&_h1]:text-[35px] max-[760px]:[&_>_.research-eyebrow]:text-[7px] max-[380px]:[&_h1]:text-[30px] [&_>_.overview-cards]:shrink-0 [&_>_.overview-actions]:shrink-0"}>
          <Busy>Opening your conversation…</Busy>
        </div>
      ) : params.chatId && chatError ? (
        <div className={"dashboard-empty [flex:1] overflow-auto flex flex-col items-center text-center p-[50px_35px] min-h-0 justify-start [&_h1]:text-[clamp(28px,_3vw,_44px)] [&_h1]:tracking-[-1.4px] [&_h1]:leading-[1.17] [&_h1]:[font-weight:450] [&_h1_>_span]:text-[#b797f5] [&_>_p]:text-[#8b99b3] [&_>_p]:text-[12px] [&_>_p]:leading-[1.9] [&_>_p]:mt-[20px] [&_>_p]:max-w-[450px] [&_>_.research-error]:m-[25px_auto] [&_>_.research-error]:w-[min(440px,_100%)] [&_>_.research-error]:text-left max-[760px]:p-[35px_24px] max-[760px]:justify-start max-[760px]:pt-[65px] max-[760px]:[&_h1]:text-[35px] max-[760px]:[&_>_.research-eyebrow]:text-[7px] max-[380px]:[&_h1]:text-[30px] [&_>_.overview-cards]:shrink-0 [&_>_.overview-actions]:shrink-0"}>
          <ErrorNotice error={chatError} onRetry={refreshChats} />
        </div>
      ) : params.chatId && !chat ? (
        <div className={"dashboard-empty [flex:1] overflow-auto flex flex-col items-center text-center p-[50px_35px] min-h-0 justify-start [&_h1]:text-[clamp(28px,_3vw,_44px)] [&_h1]:tracking-[-1.4px] [&_h1]:leading-[1.17] [&_h1]:[font-weight:450] [&_h1_>_span]:text-[#b797f5] [&_>_p]:text-[#8b99b3] [&_>_p]:text-[12px] [&_>_p]:leading-[1.9] [&_>_p]:mt-[20px] [&_>_p]:max-w-[450px] [&_>_.research-error]:m-[25px_auto] [&_>_.research-error]:w-[min(440px,_100%)] [&_>_.research-error]:text-left max-[760px]:p-[35px_24px] max-[760px]:justify-start max-[760px]:pt-[65px] max-[760px]:[&_h1]:text-[35px] max-[760px]:[&_>_.research-eyebrow]:text-[7px] max-[380px]:[&_h1]:text-[30px] [&_>_.overview-cards]:shrink-0 [&_>_.overview-actions]:shrink-0"}>
          <h1>Chat not found.</h1>
          <p>Choose a conversation from this workspace.</p>
        </div>
      ) : chat ? (
        <Conversation
          key={`${workspaceId}:${chat.id}`}
          workspace={workspace}
          chat={chat}
          onChatChanged={refreshChats}
          onWorkspaceChanged={refreshWorkspaces}
        />
      ) : (
        <ResearchOverview
          user={user}
          setDialog={setDialog}
          workspace={workspace}
        />
      )}
    </main>
  );
}
