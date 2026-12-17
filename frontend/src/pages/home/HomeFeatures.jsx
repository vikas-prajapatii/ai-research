const features = [
  [
    "01",
    "A home for every idea.",
    "Keep documents and conversations together in dedicated workspaces. Give each research topic its own place to grow.",
    "workspace",
  ],
  [
    "02",
    "Ask your documents.",
    "Upload PDFs, attach them to a chat, and ask questions in your own words. Turn a long reading list into a focused conversation.",
    "chat",
  ],
  [
    "03",
    "Follow the evidence.",
    "Get answers grounded in retrieved passages, with citations that help you trace an insight back to its source.",
    "source",
  ],
];
export function HomeFeatures() {
  return (
    <section className={"section py-[90px] max-[760px]:py-[60px] wrap w-[min(1180px,calc(100%_-_80px))] mx-auto max-[1050px]:w-[calc(100%_-_48px)] max-[420px]:w-[calc(100%_-_36px)]"} id="features">
      <div className={"section-heading flex justify-between items-end mb-[40px] [&_h2]:mt-[18px] [&>p]:text-[#858a80] [&>p]:text-[13px] [&>p]:leading-[1.9] [&>p]:pb-[7px] max-[760px]:items-start max-[760px]:gap-[25px] max-[760px]:flex-col max-[760px]:[&>p_br]:hidden"}>
        <div>
          <div className={"eyebrow text-[10px] font-[650] tracking-[1.7px] flex items-center gap-[8px]"}>A LITTLE LESS FRICTION</div>
          <h2>
            Make room for the
            <br />
            <em>thinking that matters.</em>
          </h2>
        </div>
        <p>
          Research is more than collecting PDFs.
          <br />
          It’s finding meaning in what you read.
        </p>
      </div>
      <div className={"features grid grid-cols-[repeat(3,1fr)] gap-[28px] max-[1050px]:gap-[20px] max-[760px]:grid-cols-[1fr] max-[760px]:gap-[35px] max-[420px]:[&_.feature]:block"}>
        {features.map(([number, title, description, type]) => (
          <article className={"feature [&_h3]:text-[20px] [&_h3]:font-medium [&_h3]:tracking-[-.5px] [&_h3]:m-[12px_0] [&_p]:text-[#7c8278] [&_p]:text-[13px] [&_p]:leading-[1.85] [&_p]:max-w-[320px] max-[1050px]:[&_h3]:text-[18px] max-[760px]:grid max-[760px]:grid-cols-[1fr_1fr] max-[760px]:gap-x-[25px] max-[760px]:[align-content:center] max-[760px]:[&_h3]:col-[2] max-[760px]:[&_h3]:m-[9px_0] max-[760px]:[&_p]:col-[2] max-[760px]:[&_p]:text-[12px] max-[420px]:[&_p]:max-w-none"} key={number}>
            <div className={`feature-art h-[170px] relative overflow-hidden flex items-center justify-center [border:1px_solid_#e5e9dd] rounded-[7px] mb-[24px] max-[760px]:col-[1] max-[760px]:row-[1/4] max-[760px]:m-0 max-[760px]:h-[180px] max-[420px]:h-[170px] max-[420px]:mb-[18px] ${type === "workspace" ? "bg-[#edf0e6] [&>span]:z-[1] [&>span]:bg-[#fffef9] [&>span]:shadow-[0_7px_10px_#5964470a] [&>span]:p-[16px_23px] [&>span]:rounded-[5px] [&>span]:text-[12px] [&>span]:[transform:rotate(4deg)] [&>span]:m-[30px_0_0_45px] [&_b]:block [&_b]:text-[9px] [&_b]:font-normal [&_b]:text-[#8b9383] max-[760px]:[&>span]:ml-[20px] max-[760px]:[&>span]:p-[14px]" : type === "chat" ? "flex-col gap-[12px] bg-[#f0efe8]" : "flex-col gap-[16px] bg-[#eaf0e9]"}`} aria-hidden="true">
              {type === "workspace" ? (
                <>
                  <div className={"folder-shape w-[140px] h-[85px] rounded-[5px] bg-[#bfcea9] absolute [transform:rotate(-8deg)] top-[40px] left-[60px] [&:before]:[content:''] [&:before]:w-[60px] [&:before]:h-[15px] [&:before]:bg-[#bfcea9] [&:before]:absolute [&:before]:top-[-10px] [&:before]:rounded-[5px] max-[760px]:left-[20%]"} />
                  <span>
                    My research <b>3 documents</b>
                  </span>
                </>
              ) : type === "chat" ? (
                <>
                  <span className={"bubble bg-[#fffdf7] [border:1px_solid_#e5e5d9] rounded-[7px_7px_7px_0] p-[12px_18px] text-[11px] [align-self:start] ml-[35px] [&.reply]:bg-[#dee6ce] [&.reply]:ml-[72px] max-[760px]:ml-[15px] max-[760px]:p-[10px] max-[760px]:[&.reply]:ml-[30px]"}>What does this mean?</span>
                  <span className={"bubble bg-[#fffdf7] [border:1px_solid_#e5e5d9] rounded-[7px_7px_7px_0] p-[12px_18px] text-[11px] [align-self:start] ml-[35px] [&.reply]:bg-[#dee6ce] [&.reply]:ml-[72px] max-[760px]:ml-[15px] max-[760px]:p-[10px] max-[760px]:[&.reply]:ml-[30px] reply"}>
                    Let’s connect the dots. ✳
                  </span>
                </>
              ) : (
                <>
                  <div className={"citation-lines [font-family:Georgia,serif] text-[16px] leading-[1.8] [&_mark]:bg-[#dce6bb] [&_mark]:text-[13px] max-[760px]:text-[13px] max-[760px]:[&_mark]:text-[11px]"}>
                    An insight worth following.
                    <br />
                    <mark>
                      Supported by your sources <sup>[1]</sup>
                    </mark>
                  </div>
                  <span className={"source-mini text-[9px] p-[7px_14px] bg-[#fffef9] rounded-[4px]"}>
                    ▤ &nbsp; Original paper · p. 4 ↗
                  </span>
                </>
              )}
            </div>
            <span className={"feature-number text-[10px] text-[#88937d] max-[760px]:col-[2] max-[760px]:[align-self:end]"}>/{number}</span>
            <h3>{title}</h3>
            <p>{description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
