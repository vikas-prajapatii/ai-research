import {
  ArrowUp,
  BookOpen,
  Lightbulb,
  Link2,
  Paperclip,
  Sparkles,
} from "lucide-react";
const suggestions = [
  {
    icon: BookOpen,
    label: "Summarize key findings",
    question: "Summarize the key findings in my research documents.",
  },
  {
    icon: Link2,
    label: "Connect the ideas",
    question: "What themes and connections appear across these documents?",
  },
  {
    icon: Lightbulb,
    label: "Find research gaps",
    question:
      "What limitations and open questions do these documents identify?",
  },
];
export function ConversationEmpty({ chooseSuggestion, busy }) {
  return (
    <div className={"conversation-empty [&_h1]:tracking-[-1.4px] [&_h1]:[font-weight:450] [&_h1]:text-[clamp(27px,_3.1vw,_43px)] [&_h1_>_span]:text-[#b797f5] [&_>_p]:text-[#8b99b3] [&_>_p]:max-w-[450px] [&_>_p]:text-[12px] [&_>_p]:mt-[17px] min-h-full p-[35px_25px] flex flex-col justify-center items-center text-center [&_>_.empty-spark]:w-[60px] [&_>_.empty-spark]:h-[60px] [&_>_.empty-spark]:rounded-[18px] [&_>_.empty-spark]:mb-[25px] [&_.research-eyebrow]:text-[7px] max-[760px]:p-[30px_20px] max-[760px]:[&_h1]:text-[32px] max-[760px]:[&_>_.empty-spark]:h-[52px] max-[760px]:[&_>_.empty-spark]:w-[52px] max-[760px]:[&_>_.empty-spark]:rounded-[15px] max-[760px]:[&_>_.empty-spark]:mb-[24px] max-[760px]:[&_>_p]:text-[11px] max-[380px]:[&_h1]:text-[28px] max-[380px]:[&_.research-eyebrow]:text-[6px]"}>
      <span className={"empty-spark grid place-items-center w-[68px] h-[68px] rounded-[21px] [background:linear-gradient(145deg,_#8b5cf622,_#6366f10b)] [border:1px_solid_#a78bfa2b] text-[#b79bef] shadow-[0_0_55px_#8b5cf610] mb-[27px] shrink-0"}>
        <Sparkles size={29} />
      </span>
      <div className={"research-eyebrow text-[8px] font-medium text-[#9c89c0] tracking-[1.9px] mb-[17px]"}>LET’S MAKE SENSE OF IT, TOGETHER</div>
      <h1>
        A good question
        <br />
        opens <span>new possibilities.</span>
      </h1>
      <p>
        Upload a paper, follow a thought, or connect the dots.
        <br />
        Your next insight starts with a conversation.
      </p>
      <div className={"question-suggestions flex gap-[10px] mt-[32px] flex-wrap justify-center [&_>_button]:flex [&_>_button]:items-center [&_>_button]:gap-[10px] [&_>_button]:p-[14px_15px] [&_>_button]:bg-[#111725] [&_>_button]:[border:1px_solid_#263047] [&_>_button]:rounded-[9px] [&_>_button]:text-[10px] [&_>_button]:text-[#b4bfd4] [&_>_button]:[transition:border-color_0.2s,_background_0.2s] [&_>_button:hover]:[border-color:#a78bfa5a] [&_>_button:hover]:bg-[#1b1c30] [&_>_button_>_svg:first-child]:text-[#9b83c7] [&_>_button_>_svg:last-child]:text-[#69768e] [&_>_button_>_svg:last-child]:ml-[9px] [&_>_button_>_svg:last-child]:[transform:rotate(45deg)] max-[1100px]:gap-[8px] max-[1100px]:[&_>_button]:p-[12px] max-[1100px]:[&_>_button]:text-[9px] max-[1100px]:[&_>_button]:gap-[8px] max-[760px]:max-w-[400px] max-[760px]:mt-[25px] max-[760px]:flex-wrap max-[760px]:w-full max-[760px]:gap-[8px] max-[760px]:[&_>_button]:[flex:1] max-[760px]:[&_>_button]:min-w-[145px] max-[760px]:[&_>_button]:p-[12px] max-[760px]:[&_>_button]:text-[10px] max-[760px]:[&_>_button]:justify-center max-[760px]:[&_>_button_>_svg:last-child]:hidden max-[380px]:[&_>_button]:min-w-[120px] max-[380px]:[&_>_button]:text-[9px]"}>
        {suggestions.map(({ icon: Icon, label, question: value }) => (
          <button
            key={label}
            onClick={() => chooseSuggestion(value)}
            disabled={busy}
          >
            <Icon size={17} />
            <span>{label}</span>
            <ArrowUp size={14} />
          </button>
        ))}
      </div>
      <div className={"empty-upload-hint flex gap-[7px] items-center text-[9px] text-[#71809a] mt-[25px] max-[760px]:text-[8px] max-[760px]:leading-[1.8] max-[760px]:items-start max-[760px]:mt-[18px] max-[760px]:max-w-[280px] max-[760px]:[&_>_svg]:shrink-0 max-[760px]:[&_>_svg]:mt-[3px]"}>
        <Paperclip size={13} /> Add a PDF below to bring your sources into the
        conversation.
      </div>
    </div>
  );
}
