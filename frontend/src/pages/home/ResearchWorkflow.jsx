export function ResearchWorkflow() {
  return (
    <section className={"section py-[90px] max-[760px]:py-[60px] wrap w-[min(1180px,calc(100%_-_80px))] mx-auto max-[1050px]:w-[calc(100%_-_48px)] max-[420px]:w-[calc(100%_-_36px)] workflow [&>h2]:mt-[18px]"} id="how-it-works">
      <div className={"eyebrow text-[10px] font-[650] tracking-[1.7px] flex items-center gap-[8px]"}>FROM FIRST PAPER TO FRESH PERSPECTIVE</div>
      <h2>
        Your research, <em>in a better flow.</em>
      </h2>
      <div className={"steps grid grid-cols-[repeat(3,1fr)] gap-[50px] mt-[45px] [&_article:last-child_.step-number_span]:invisible [&_h3]:text-[18px] [&_h3]:font-medium [&_h3]:m-[20px_0_12px] [&_p]:text-[13px] [&_p]:leading-[1.85] [&_p]:text-[#82887b] max-[760px]:gap-[25px] max-[760px]:[&_h3]:text-[16px] max-[760px]:[&_p]:text-[12px] max-[420px]:grid-cols-[1fr] max-[420px]:gap-[25px] max-[420px]:[&_h3]:mt-[12px] max-[420px]:[&_article:last-child_.step-number_span]:visible"}>
        {[
          [
            "01",
            "Bring it together",
            "Create a workspace for your topic and upload the PDFs you want to explore.",
          ],
          [
            "02",
            "Start a conversation",
            "Attach relevant documents to a chat and ask the questions on your mind.",
          ],
          [
            "03",
            "Go a little deeper",
            "Explore answers, follow citations, and build on your ideas with follow-up questions.",
          ],
        ].map(([n, title, copy]) => (
          <article key={n}>
            <div className={"step-number flex items-center justify-between text-[#58724c] [font-family:Georgia,serif] text-[32px] [border-top:1px_solid_#dfe5d7] pt-[20px] [&_span]:[font-family:Arial] [&_span]:text-[24px] [&_span]:text-[#a8b29c] max-[420px]:pt-[12px]"}>
              {n}
              <span aria-hidden="true">⟶</span>
            </div>
            <h3>{title}</h3>
            <p>{copy}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
