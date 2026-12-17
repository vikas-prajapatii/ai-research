import { MessageSquare } from "lucide-react";
export function ChatList({ chatList, filter, params, selectChat }) {
  return (
    <nav className={"chat-list grid gap-[4px] p-[0_5px]"} aria-label="Conversations">
      {chatList
        ?.filter((item) =>
          (item.title || "").toLowerCase().includes(filter.toLowerCase()),
        )
        .map((item) => (
          <button
            key={item.id}
            className={`chat-item flex gap-[10px] items-center text-left [background:transparent] [border:1px_solid_transparent] rounded-[7px] min-h-[39px] p-[9px_11px] text-[#96a3bb] text-[11px] w-full [&_>_svg]:shrink-0 [&_>_svg]:text-[#6c7a95] [&_>_span]:whitespace-nowrap [&_>_span]:text-ellipsis [&_>_span]:overflow-hidden [&:hover]:bg-[#192031] [&:hover]:text-[#dce4f4] [&.active]:text-[#d7c6ff] [&.active]:bg-[#a78bfa0e] [&.active]:[border-color:#a78bfa1b] [&.active_>_svg]:text-[#b397ed] ${params.chatId === item.id ? "active" : ""}`}
            onClick={() => selectChat(item.id)}
            aria-current={params.chatId === item.id ? "page" : undefined}
          >
            <MessageSquare size={15} />
            <span>{item.title || "Untitled chat"}</span>
          </button>
        ))}
      {chatList?.length === 0 ? (
        <div className={"sidebar-empty p-[20px_12px] text-[#7c8aa4] text-[11px] leading-[1.9] [&_>_svg]:mb-[9px] [&_>_svg]:text-[#687892]"}>
          <MessageSquare size={20} />
          <p>
            A fresh space for your questions.
            <br />
            Start your first chat above.
          </p>
        </div>
      ) : (
        !chatList?.some((item) =>
          (item.title || "").toLowerCase().includes(filter.toLowerCase()),
        ) && <p className={"sidebar-empty p-[20px_12px] text-[#7c8aa4] text-[11px] leading-[1.9] [&_>_svg]:mb-[9px] [&_>_svg]:text-[#687892]"}>No matching conversations.</p>
      )}
    </nav>
  );
}
