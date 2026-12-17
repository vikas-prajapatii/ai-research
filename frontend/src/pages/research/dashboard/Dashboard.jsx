import { ResearchContent } from "./ResearchContent";
import { ResearchSidebar } from "./ResearchSidebar";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { clearCredentials } from "@/store/auth/authSlice";
import {
  fetchWorkspaces,
  createWorkspace,
} from "@/store/workspace/workspaceThunk";
import { fetchChats, createChat } from "@/store/chat/chatThunk";
import { CreateDialog } from "./CreateDialog";

export function Dashboard() {
  const params = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const workspaceState = useSelector((state) => state.workspace);
  const chatState = useSelector((state) => state.chat);
  const workspaceList = workspaceState.items;
  const workspaceLoading =
    workspaceState.loading || (!workspaceState.loaded && !workspaceState.error);
  const workspaceError = workspaceState.error;
  const workspaceId = params.workspaceId || workspaceList[0]?.id;
  const workspace = workspaceList.find((item) => item.id === workspaceId);
  const hasWorkspace = !!workspace;
  const chatList = chatState.workspaceId === workspaceId ? chatState.items : [];
  const chatsLoading =
    hasWorkspace &&
    (chatState.workspaceId !== workspaceId || chatState.loading);
  const chatError =
    chatState.workspaceId === workspaceId ? chatState.error : null;
  useEffect(() => {
    const task = dispatch(fetchWorkspaces());
    return () => task.abort();
  }, [dispatch]);
  useEffect(() => {
    if (!hasWorkspace) return;
    const task = dispatch(fetchChats(workspaceId));
    return () => task.abort();
  }, [dispatch, workspaceId, hasWorkspace]);
  function refreshWorkspaces() {
    dispatch(fetchWorkspaces());
  }
  function refreshChats() {
    if (workspaceId) dispatch(fetchChats(workspaceId));
  }
  const [dialog, setDialog] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const menuRef = useRef(null);
  const [filter, setFilter] = useState("");
  const chat = chatList?.find((item) => item.id === params.chatId);
  async function create(values) {
    if (dialog === "workspace") {
      const result = await dispatch(createWorkspace(values)).unwrap();
      navigate(`/app/workspaces/${result.id}`);
      toast.success("Workspace created");
    } else {
      const result = await dispatch(
        createChat({
          workspaceId,
          ...values,
        }),
      ).unwrap();
      navigate(`/app/workspaces/${workspaceId}/chats/${result.id}`);
      toast.success("Your new chat is ready");
    }
    refreshWorkspaces();
    refreshChats();
    setSidebarOpen(false);
  }
  function selectWorkspace(id) {
    navigate(`/app/workspaces/${id}`);
    setSidebarOpen(false);
    setFilter("");
  }
  function selectChat(id) {
    navigate(`/app/workspaces/${workspaceId}/chats/${id}`);
    setSidebarOpen(false);
  }
  function logout() {
    dispatch(clearCredentials());
  }
  const sidebar = (
    <ResearchSidebar
      sidebarOpen={sidebarOpen}
      setSidebarOpen={setSidebarOpen}
      setDialog={setDialog}
      workspaceLoading={workspaceLoading}
      workspaceError={workspaceError}
      refreshWorkspaces={refreshWorkspaces}
      workspaceList={workspaceList}
      workspaceId={workspaceId}
      selectWorkspace={selectWorkspace}
      workspace={workspace}
      chatList={chatList}
      filter={filter}
      setFilter={setFilter}
      chatsLoading={chatsLoading}
      chatError={chatError}
      refreshChats={refreshChats}
      params={params}
      selectChat={selectChat}
      user={user}
      logout={logout}
    />
  );
  return (
    <div className={"dashboard bg-[#080b14] text-[#edf1fa] h-[100dvh] grid grid-cols-[268px_minmax(0,_1fr)] overflow-hidden [color-scheme:dark] text-[13px] [&_h1]:font-medium [&_h2]:font-medium [&_h3]:font-medium [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-[0.5] [&_a:focus-visible]:[outline:2px_solid_#b699ff] [&_a:focus-visible]:outline-offset-[3px] [&_button:focus-visible]:[outline:2px_solid_#b699ff] [&_button:focus-visible]:outline-offset-[3px] [&_textarea:focus-visible]:[outline:2px_solid_#b699ff] [&_textarea:focus-visible]:outline-offset-[3px] [&_input:focus-visible]:[outline:2px_solid_#b699ff] [&_input:focus-visible]:outline-offset-[3px] max-[1100px]:grid-cols-[235px_minmax(0,_1fr)] max-[760px]:grid-cols-[minmax(0,_1fr)] [&_[data-slot=button]]:appearance-none [&_[data-slot=button]]:[border:1px_solid_transparent] [&_[data-slot=button]]:[background:transparent] [&_[data-slot=button]]:text-[#b8c4da] [&_[data-slot=button]]:shadow-[none] [&_[data-slot=button][data-variant=default]]:bg-[#8b5cf6] [&_[data-slot=button][data-variant=default]]:text-[#fff] [&_[data-slot=button][data-variant=outline]]:bg-[#101725] [&_[data-slot=button][data-variant=outline]]:[border-color:#303d57] [&_[data-slot=button][data-variant=outline]]:text-[#c7d1e6] [&_[data-slot=button][data-variant=secondary]]:bg-[#25243c] [&_[data-slot=button][data-variant=secondary]]:text-[#d8c6fb] [&_[data-slot=button]:hover:not(:disabled)]:[filter:brightness(1.12)]"}>
      <a href="#research-main" className={"skip-link fixed top-[-100px] left-[20px] z-[10] [background:white] p-[12px] [&:focus]:top-[10px]"}>
        Skip to conversation
      </a>

      <div className={"desktop-sidebar contents max-[760px]:hidden"}>{sidebar}</div>
      <Dialog open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <DialogContent
          className={"mobile-sidebar-dialog fixed! left-0! top-0! [transform:none]! [translate:none]! w-[min(300px,_85vw)]! max-w-[300px]! h-[100dvh]! max-h-[100dvh]! p-0! gap-0! rounded-[0]! [border:0]! bg-[#0d121e]! text-[#edf1fa]! [color-scheme:dark] flex! [animation:none]! overflow-hidden shadow-[20px_0_90px_#0007] [&_.research-sidebar]:flex [&_.research-sidebar]:static [&_.research-sidebar]:inset-auto [&_.research-sidebar]:h-full [&_.research-sidebar]:w-full [&_.research-sidebar]:shadow-[none] [&_.sidebar-brand_.brand]:text-[#edf1fa] [&_a:focus-visible]:[outline:2px_solid_#b699ff] [&_a:focus-visible]:outline-offset-[3px] [&_button:focus-visible]:[outline:2px_solid_#b699ff] [&_button:focus-visible]:outline-offset-[3px] [&_input:focus-visible]:[outline:2px_solid_#b699ff] [&_input:focus-visible]:outline-offset-[3px] [&_.new-chat-button]:appearance-none [&_.new-chat-button]:shadow-[none] [&_.sidebar-account]:text-[#edf1fa]"}
          showCloseButton={false}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            menuRef.current?.focus();
          }}
        >
          <DialogTitle className="sr-only">
            Your research navigation
          </DialogTitle>
          <DialogDescription className="sr-only">
            Choose a workspace, start a chat, or open a conversation.
          </DialogDescription>
          {sidebar}
        </DialogContent>
      </Dialog>
      <ResearchContent
        menuRef={menuRef}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        workspace={workspace}
        chat={chat}
        workspaceError={workspaceError}
        refreshWorkspaces={refreshWorkspaces}
        workspaceLoading={workspaceLoading}
        params={params}
        navigate={navigate}
        chatsLoading={chatsLoading}
        chatError={chatError}
        refreshChats={refreshChats}
        workspaceId={workspaceId}
        user={user}
        setDialog={setDialog}
      />
      {dialog && (
        <CreateDialog
          key={dialog}
          kind={dialog}
          onClose={() => setDialog(null)}
          onCreate={create}
        />
      )}
    </div>
  );
}
