export function ResearchFaq() {
  return (
    <section className={"faq-section grid grid-cols-[1fr_1.2fr] gap-[70px] [border-top:1px_solid_#e1e6d8] py-[65px_90px] [&_h2]:mt-[20px] max-[760px]:grid-cols-[1fr] max-[760px]:gap-[20px] max-[760px]:py-[45px_60px] wrap w-[min(1180px,calc(100%_-_80px))] mx-auto max-[1050px]:w-[calc(100%_-_48px)] max-[420px]:w-[calc(100%_-_36px)]"} id="questions">
      <div>
        <div className={"eyebrow text-[10px] font-[650] tracking-[1.7px] flex items-center gap-[8px]"}>GOOD QUESTIONS WELCOME</div>
        <h2>
          A few things
          <br />
          <em>you might wonder.</em>
        </h2>
      </div>
      <div className={"faqs [&_details]:[border-bottom:1px_solid_#dfe4d7] [&_details]:py-[20px] [&_summary]:flex [&_summary]:justify-between [&_summary]:gap-[20px] [&_summary]:cursor-pointer [&_summary]:list-none [&_summary]:text-[13px] [&_summary::-webkit-details-marker]:hidden [&_summary>span]:text-[20px] [&_summary>span]:text-[#809372] [&_summary>span]:leading-[1] [&_details[open]_summary>span]:[transform:rotate(45deg)] [&_details_p]:text-[12px] [&_details_p]:leading-[1.9] [&_details_p]:text-[#7b8471] [&_details_p]:mt-[15px]"}>
        {[
          [
            "What is Noir Research?",
            "Noir Research is an AI research assistant that brings PDF documents, workspaces, and conversations together. It helps you explore your own research material through questions and cited answers.",
          ],
          [
            "What documents can I use?",
            "The current research workflow supports PDF documents. Upload them to a workspace, then attach the relevant documents to a chat to provide context for your questions.",
          ],
          [
            "Where do the answers come from?",
            "The backend searches your attached documents for relevant passages and uses that context to generate an answer. Citations help you check the supporting document and page. Always review the original source when accuracy matters.",
          ],
          [
            "Is the example on this page live?",
            "The interactive example uses sample content to show the intended research experience. It does not upload files, create an account, or make requests to an AI model.",
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <span aria-hidden="true">+</span>
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
