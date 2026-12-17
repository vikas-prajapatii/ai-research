export function ResearchDemo({
  examples,
  selected,
  setSelected,
  setSourceOpen,
  example,
  sourceOpen,
}) {
  return (
    <section className={"demo-section bg-[#eef1e8] py-[77px] [border-block:1px_solid_#e2e7d9] max-[760px]:py-[55px]"} id="demo">
      <div className={"wrap w-[min(1180px,calc(100%_-_80px))] mx-auto max-[1050px]:w-[calc(100%_-_48px)] max-[420px]:w-[calc(100%_-_36px)] demo-layout grid grid-cols-[.9fr_1.1fr] gap-[85px] items-center max-[1050px]:gap-[35px] max-[760px]:grid-cols-[1fr] max-[760px]:gap-[35px]"}>
        <div className={"demo-copy [&_h2]:m-[20px_0] [&>p]:text-[13px] [&>p]:leading-[1.9] [&>p]:text-[#7a8273] [&>p]:max-w-[350px] max-[760px]:[&>p]:max-w-none"}>
          <div className={"eyebrow text-[10px] font-[650] tracking-[1.7px] flex items-center gap-[8px]"}>MEET YOUR RESEARCH COMPANION</div>
          <h2>
            A good question.
            <br />
            <em>A grounded answer.</em>
          </h2>
          <p>
            Explore an illustrative conversation. In your research workspace,
            answers draw on the documents you attach, keeping the evidence close
            at hand.
          </p>
          <div
            className={"demo-options mt-[28px] max-w-[335px] [&_button]:flex [&_button]:w-full [&_button]:items-center [&_button]:gap-[18px] [&_button]:p-[13px_12px] [&_button]:[border:0] [&_button]:[border-bottom:1px_solid_#dce2d4] [&_button]:[background:transparent] [&_button]:text-left [&_button]:text-[12px] [&_button>span:first-child]:text-[9px] [&_button>span:first-child]:text-[#86927d] [&_button>span:last-child]:ml-auto [&_button.selected]:bg-[#e0e7d6] [&_button.selected]:rounded-[4px] [&_button.selected]:[border-color:transparent] [&_button.selected]:text-[#34553b] max-[760px]:max-w-none"}
            role="group"
            aria-label="Example research questions"
          >
            {examples.map((item, i) => (
              <button
                key={item.label}
                aria-pressed={selected === i}
                className={selected === i ? "selected" : ""}
                onClick={() => {
                  setSelected(i);
                  setSourceOpen(false);
                }}
              >
                <span>0{i + 1}</span>
                {item.label}
                <span aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
        </div>
        <div className={"demo-window bg-[#fffefb] [border:1px_solid_#dce2d4] rounded-[10px] shadow-[0_18px_35px_#394b2910] overflow-hidden max-[760px]:max-w-[540px] max-[760px]:w-full max-[760px]:m-auto"}>
          <div className={"window-header flex items-center justify-between [border-bottom:1px_solid_#e8eadf] p-[15px] text-[9px] text-[#818879] gap-[10px] [&>span:first-child]:flex [&>span:first-child]:gap-[4px] [&_i]:block [&_i]:w-[6px] [&_i]:h-[6px] [&_i]:rounded-[50%] [&_i]:bg-[#d5dccc]"}>
            <span>
              <i />
              <i />
              <i />
            </span>
            <span>Research workspace</span>
            <span className={"demo-badge text-[7px] tracking-[.7px] max-[420px]:text-[6px]"}>INTERACTIVE DEMO</span>
          </div>
          <div className={"chat-content p-[24px] max-[420px]:p-[17px]"}>
            <div className={"chat-context text-[10px] text-[#73826b] flex items-center justify-between gap-[8px] [&>span]:text-[8px] [&>span]:bg-[#eef1e8] [&>span]:p-[3px_7px] [&>span]:rounded-[3px]"}>
              ◎ &nbsp; Literature review <span>2 PDFs attached</span>
            </div>
            <div className={"user-question m-[28px_0_26px_auto] w-[fit-content] bg-[#edf0e5] p-[10px_14px] text-[12px] rounded-[7px_7px_0_7px]"} key={example.question}>
              {example.question}
            </div>
            <div className={"assistant-heading text-[10px] flex gap-[8px] items-center font-semibold [&>span:last-child]:text-[6px] [&>span:last-child]:text-[#97a18d] [&>span:last-child]:font-normal [&>span:last-child]:ml-auto [&>span:last-child]:tracking-[.5px] max-[1050px]:[&>span:last-child]:text-[5px] max-[760px]:[&>span:last-child]:text-[6px] max-[420px]:[&>span:last-child]:text-[5px]"}>
              <span className={"assistant-avatar text-[22px] text-[#54774a]"}>✳</span> Noir Research{" "}
              <span>GROUNDED IN YOUR DOCUMENTS</span>
            </div>
            <p className={"answer text-[12px] leading-[1.95] text-[#68725f] m-[10px_0_18px]"}>
              {example.answer}{" "}
              <button
                className={"citation-button bg-[#e8edd8] text-[#4b673c] p-[1px_4px] [border:0] rounded-[3px] text-[10px]"}
                onClick={() => setSourceOpen(!sourceOpen)}
                aria-label="Show example source citation"
                aria-expanded={sourceOpen}
              >
                [1]
              </button>
            </p>
            <button
              className={"source-card flex w-full gap-[11px] items-center bg-[#fafbf6] p-[10px_12px] [border:1px_solid_#e5e9dd] rounded-[5px] text-left text-[9px] [&_small]:block [&_small]:text-[#909784] [&_small]:text-[8px] [&_small]:mt-[3px] [&>span:last-child]:ml-auto"}
              onClick={() => setSourceOpen(!sourceOpen)}
              aria-expanded={sourceOpen}
            >
              <span className={"pdf-icon inline-grid place-items-center shrink-0 w-[25px] h-[31px] [border:1px_solid_#ced7c6] rounded-[3px] bg-[#f2f5ec] text-[#607554] text-[7px] font-bold"}>PDF</span>
              <span>
                {example.source}
                <small>Source 1 · Page {example.page}</small>
              </span>
              <span>{sourceOpen ? "−" : "↗"}</span>
            </button>
            {sourceOpen && (
              <div className={"source-detail text-[11px] bg-[#f1f4e9] p-[12px] text-[#67755b]"}>
                This is an illustrative citation. In the connected research app,
                citations identify the document and page supporting an answer.
              </div>
            )}
            <div className={"demo-input mt-[28px] [border:1px_solid_#e5e8de] rounded-[5px] p-[10px_12px] text-[10px] text-[#a0a598] flex justify-between [&_span]:bg-[#2d4f38] [&_span]:text-[white] [&_span]:p-[0_7px] [&_span]:rounded-[3px]"}>
              Ask a follow-up question… <span aria-hidden="true">↑</span>
            </div>
            <p className={"demo-disclaimer text-[8px] text-center text-[#9a9f92] mt-[9px]"}>
              Sample content for demonstration. No live AI request is made.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
