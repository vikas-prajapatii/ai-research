import { BookOpen, Check, FileText, Layers3 } from "lucide-react";
const storyItems = [
  {
    icon: Layers3,
    title: "One place for your research",
    text: "Keep each topic organized in its own workspace.",
  },
  {
    icon: BookOpen,
    title: "Conversations with context",
    text: "Explore questions grounded in your PDFs.",
  },
  {
    icon: FileText,
    title: "Answers you can trace",
    text: "Follow citations back to the original source.",
  },
];
export function AuthStory() {
  return (
    <aside className={"auth-story [&_h1]:text-[clamp(36px,_3.9vw,_51px)] [&_h1]:leading-[1.15] [&_h1]:tracking-[-1.9px] [&_h1]:m-[25px_0] [&_h1]:text-[#f1f5ff] [&_h1_>_span]:text-[#baa1ff] [&_>_p]:text-[14px] [&_>_p]:leading-[1.9] [&_>_p]:text-[#a1aec5] [&_>_p]:max-w-[390px] max-[1000px]:[&_h1]:text-[40px] max-[760px]:hidden"}>
      <span className={"auth-eyebrow text-[10px] leading-[1.6] font-semibold tracking-[1.7px] text-[#b7a6ed] flex gap-[9px] items-center [&_>_span]:w-[6px] [&_>_span]:h-[6px] [&_>_span]:rounded-[50%] [&_>_span]:bg-[#a78bfa] [&_>_span]:shadow-[0_0_14px_#a78bfa66]"}>
        <span /> YOUR CURIOSITY, CONNECTED
      </span>
      <h1>
        Big ideas start
        <br />
        with a <span>little curiosity.</span>
      </h1>
      <p>
        A home for your papers. A partner for your questions. Find clarity in
        the research that matters to you.
      </p>
      <div className={"auth-story-list grid gap-[27px] mt-[40px] max-[1000px]:gap-[22px]"}>
        {storyItems.map(({ icon: Icon, title, text }) => (
          <div className={"story-item flex gap-[17px] items-center [&_>_span]:[border:1px_solid_#5b4a863d] [&_>_span]:bg-[#8b5cf611] [&_>_span]:rounded-[10px] [&_>_span]:w-[44px] [&_>_span]:h-[44px] [&_>_span]:grid [&_>_span]:place-items-center [&_>_span]:text-[#b89bfa] [&_>_span]:shrink-0 [&_h2]:text-[13px] [&_h2]:tracking-[0] [&_h2]:font-medium [&_h2]:leading-[1.5] [&_p]:text-[11px] [&_p]:text-[#a1aec5] [&_p]:leading-[1.7] [&_p]:mt-[3px] max-[1000px]:gap-[12px]"} key={title}>
            <span>
              <Icon size={20} />
            </span>
            <div>
              <h2>{title}</h2>
              <p>{text}</p>
            </div>
          </div>
        ))}
      </div>
      <div className={"auth-story-note [border-top:1px_solid_#243047] mt-[38px] pt-[20px] text-[10px] text-[#a1aec5] flex gap-[8px] items-center [&_svg]:text-[#88cbbb]"}>
        <Check size={15} /> Your first workspace is created when you register.
      </div>
    </aside>
  );
}
