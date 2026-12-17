import {
  ArrowRight,
  FolderOpen,
  MessageSquare,
  Plus,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
export function ResearchOverview({ user, setDialog, workspace }) {
  return (
    <div className={"dashboard-empty [flex:1] overflow-auto flex flex-col items-center text-center p-[50px_35px] min-h-0 justify-start [&_h1]:text-[clamp(28px,_3vw,_44px)] [&_h1]:tracking-[-1.4px] [&_h1]:leading-[1.17] [&_h1]:[font-weight:450] [&_h1_>_span]:text-[#b797f5] [&_>_p]:text-[#8b99b3] [&_>_p]:text-[12px] [&_>_p]:leading-[1.9] [&_>_p]:mt-[20px] [&_>_p]:max-w-[450px] [&_>_.research-error]:m-[25px_auto] [&_>_.research-error]:w-[min(440px,_100%)] [&_>_.research-error]:text-left max-[760px]:p-[35px_24px] max-[760px]:justify-start max-[760px]:pt-[65px] max-[760px]:[&_h1]:text-[35px] max-[760px]:[&_>_.research-eyebrow]:text-[7px] max-[380px]:[&_h1]:text-[30px] [&_>_.overview-cards]:shrink-0 [&_>_.overview-actions]:shrink-0"}>
      <span className={"empty-spark grid place-items-center w-[68px] h-[68px] rounded-[21px] [background:linear-gradient(145deg,_#8b5cf622,_#6366f10b)] [border:1px_solid_#a78bfa2b] text-[#b79bef] shadow-[0_0_55px_#8b5cf610] mb-[27px] shrink-0"}>
        <Sparkles size={31} />
      </span>
      <div className={"research-eyebrow text-[8px] font-medium text-[#9c89c0] tracking-[1.9px] mb-[17px]"}>A LITTLE CURIOSITY GOES A LONG WAY</div>
      <h1>
        What will you
        <br />
        <span>
          discover today
          {user?.fullName ? `, ${user.fullName.trim().split(" ")[0]}` : ""}?
        </span>
      </h1>
      <p>
        A home for your papers. A conversation for your ideas.
        <br />
        Start a chat and let your research take shape.
      </p>
      <div className={"overview-actions flex items-center gap-[20px] flex-wrap justify-center mt-[30px] [&_>_button:first-child]:text-[12px] [&_>_button:first-child]:h-[41px] max-[760px]:gap-[15px] max-[760px]:mt-[24px]"}>
        <Button onClick={() => setDialog(workspace ? "chat" : "workspace")}>
          <Plus size={16} />
          {workspace ? "Start a conversation" : "Create your first workspace"}
          <ArrowRight size={16} />
        </Button>
        {workspace && (
          <button
            className={"[background:transparent] [border:0] text-[#a5aec3] text-[11px] [&:hover]:text-[#d2bdfc]"}
            onClick={() => setDialog("workspace")}
          >
            Create another workspace
          </button>
        )}
      </div>
      <div className={"overview-cards grid grid-cols-[repeat(3,_1fr)] gap-[14px] max-w-[720px] mt-[58px] [&_article]:text-left [&_article]:p-[22px] [&_article]:bg-[#101624] [&_article]:[border:1px_solid_#20293e] [&_article]:rounded-[10px] [&_svg]:text-[#a48acb] [&_svg]:mb-[15px] [&_h2]:text-[12px] [&_h2]:tracking-[0] [&_h2]:mb-[10px] [&_h2]:leading-[1.4] [&_p]:text-[10px] [&_p]:leading-[1.8] [&_p]:text-[#8391ab] max-[1100px]:gap-[10px] max-[1100px]:[&_article]:p-[17px] max-[760px]:grid-cols-[1fr] max-[760px]:w-full max-[760px]:max-w-[400px] max-[760px]:mt-[35px] max-[760px]:[&_article]:p-[16px] max-[760px]:[&_article]:grid max-[760px]:[&_article]:grid-cols-[25px_1fr] max-[760px]:[&_article]:gap-[4px_12px] max-[760px]:[&_svg]:row-[1/3] max-[760px]:[&_svg]:m-[3px_0_0] max-[760px]:[&_h2]:m-0 max-[760px]:[&_p]:col-[2]"}>
        {[
          {
            icon: FolderOpen,
            title: "A space for each idea",
            text: "Organize topics into focused workspaces.",
          },
          {
            icon: MessageSquare,
            title: "Questions with context",
            text: "Upload PDFs and ask what matters.",
          },
          {
            icon: Sparkles,
            title: "Follow the evidence",
            text: "Explore answers with source citations.",
          },
        ].map(({ icon: Icon, title, text }) => (
          <article key={title}>
            <Icon size={19} />
            <h2>{title}</h2>
            <p>{text}</p>
          </article>
        ))}
      </div>
      <div className={"overview-footnote text-[7px] tracking-[1.5px] text-[#63718a] mt-[35px] max-[760px]:text-[6px] max-[760px]:mt-[25px] max-[760px]:leading-[1.8]"}>
        YOUR DOCUMENTS. YOUR QUESTIONS. NEW PERSPECTIVES.
      </div>
    </div>
  );
}
