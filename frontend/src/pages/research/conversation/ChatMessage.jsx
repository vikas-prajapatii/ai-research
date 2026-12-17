import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { BookOpen, Sparkles } from "lucide-react";
function MarkdownLink({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}
function MarkdownImage({ alt }) {
  return <span className="muted">{alt ? `[Image: ${alt}]` : "[Image]"}</span>;
}
export function ChatMessage({ message, metadata, onSource }) {
  const assistant = message.role === "ASSISTANT";
  return (
    <article
      className={`chat-message flex gap-[15px] m-[0_0_32px] max-[760px]:gap-[11px] max-[760px]:mb-[26px] ${assistant ? "assistant-message" : "user-message [&_.message-avatar]:bg-[#24314a] [&_.message-avatar]:text-[#b5c7e8] [&_.message-avatar]:[border-color:#4a5d7b55]"}  ${message.status === "FAILED" ? "failed-message [&_.message-body]:bg-[#fb718509] [&_.message-body]:[border:1px_solid_#fb71851c] [&_.message-body]:p-[13px] [&_.message-body]:rounded-[9px] [&_.message-author_>_span]:text-[#e4a5af]" : ""}`}
    >
      <div className={"message-avatar h-[32px] w-[32px] shrink-0 [border:1px_solid_#62517f55] rounded-[9px] grid place-items-center bg-[#8b5cf610] text-[#bda5e8] text-[11px] max-[760px]:h-[28px] max-[760px]:w-[28px] max-[760px]:rounded-[8px]"}>
        {assistant ? <Sparkles size={18} /> : "Y"}
      </div>
      <div className={"message-body [flex:1] min-w-0 pt-[4px]"}>
        <div className={"message-author text-[11px] text-[#e3e8f3] mb-[10px] flex items-center gap-[12px] [&_>_span]:text-[8px] [&_>_span]:text-[#8698ad] max-[760px]:text-[10px] max-[760px]:gap-[8px] max-[760px]:flex-wrap max-[760px]:[&_>_span]:text-[7px]"}>
          {assistant ? "Noir Research" : "You"}
          <span>
            {message.status === "FAILED"
              ? "Could not answer"
              : assistant && metadata?.grounded
                ? "Grounded in your sources"
                : ""}
          </span>
        </div>
        {assistant ? (
          <div className={"markdown-content text-[13px] leading-[1.95] text-[#bec9df] [overflow-wrap:anywhere] [&_p]:m-[0_0_12px] [&_h1]:tracking-[0] [&_h1]:text-[#e1e8f5] [&_h1]:m-[22px_0_12px] [&_h1]:text-[21px] [&_h2]:tracking-[0] [&_h2]:text-[#e1e8f5] [&_h2]:m-[22px_0_12px] [&_h2]:text-[17px] [&_h2]:leading-[1.5] [&_h3]:tracking-[0] [&_h3]:text-[#e1e8f5] [&_h3]:m-[22px_0_12px] [&_h3]:text-[15px] [&_ul]:pl-[23px] [&_ul]:m-[10px_0_18px] [&_ol]:pl-[23px] [&_ol]:m-[10px_0_18px] [&_li]:m-[6px_0] [&_a]:text-[#b7a2fb] [&_a]:underline [&_a]:[text-underline-offset:3px] [&_pre]:overflow-auto [&_pre]:bg-[#0a101c] [&_pre]:p-[16px] [&_pre]:[border:1px_solid_#26334b] [&_pre]:rounded-[8px] [&_pre]:max-w-full [&_pre]:text-[11px] [&_code]:[font-family:Consolas,_monospace] [&_code]:bg-[#26304760] [&_code]:p-[2px_4px] [&_code]:rounded-[3px] [&_code]:text-[0.9em] [&_pre_code]:[background:transparent] [&_pre_code]:p-0 [&_pre_code]:[white-space:pre] [&_blockquote]:[border-left:2px_solid_#8869ba] [&_blockquote]:pl-[14px] [&_blockquote]:m-[16px_0] [&_blockquote]:text-[#a99ebf] [&_table]:block [&_table]:max-w-full [&_table]:overflow-auto [&_table]:[border-collapse:collapse] [&_table]:m-[14px_0] [&_table]:text-[11px] [&_th]:[border:1px_solid_#2e3950] [&_th]:p-[8px_12px] [&_th]:text-left [&_th]:bg-[#182035] [&_th]:text-[#e0e5f3] [&_td]:[border:1px_solid_#2e3950] [&_td]:p-[8px_12px] [&_td]:text-left [&_hr]:[border:0] [&_hr]:[border-top:1px_solid_#263047] [&_hr]:my-[20px] max-[760px]:text-[12px]"}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              skipHtml
              components={{
                a: MarkdownLink,
                img: MarkdownImage,
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        ) : (
          <p className={"question-content whitespace-pre-wrap [overflow-wrap:anywhere] text-[#c3cee2] text-[13px] max-[760px]:text-[12px]"}>{message.content}</p>
        )}
        {assistant && metadata?.citations?.length > 0 && (
          <div className={"answer-sources flex gap-[7px] items-center flex-wrap mt-[15px] [&_>_span]:flex [&_>_span]:items-center [&_>_span]:gap-[5px] [&_>_span]:text-[#8898b2] [&_>_span]:text-[9px] [&_>_span]:mr-[3px] [&_>_button]:flex [&_>_button]:gap-[10px] [&_>_button]:items-center [&_>_button]:p-[5px_8px] [&_>_button]:rounded-[5px] [&_>_button]:[border:1px_solid_#38415b] [&_>_button]:bg-[#a78bfa0a] [&_>_button]:text-[#bba9de] [&_>_button]:text-[9px]"}>
            <span>
              <BookOpen size={12} /> Sources
            </span>
            {metadata.citations.map((citation) => (
              <button
                key={citation.marker}
                onClick={() => onSource(citation)}
                aria-label={`View source ${citation.marker}${citation.pageNumber ? `, page ${citation.pageNumber}` : ""}`}
              >
                [{citation.marker}]{" "}
                {citation.pageNumber ? `Page ${citation.pageNumber}` : "Source"}{" "}
                <span>↗</span>
              </button>
            ))}
          </div>
        )}
        {metadata?.grounded === false && message.status !== "FAILED" && (
          <p className={"answer-note text-[10px] text-[#a79fba] [border-left:2px_solid_#75618d] pl-[10px] leading-[1.8] mt-[12px]"}>
            No matching evidence was found. Try another question or add a
            relevant PDF.
          </p>
        )}
        {metadata?.truncated && (
          <p className={"answer-note text-[10px] text-[#a79fba] [border-left:2px_solid_#75618d] pl-[10px] leading-[1.8] mt-[12px]"}>
            This answer used part of the available evidence. Narrow your
            question to explore further.
          </p>
        )}
      </div>
    </article>
  );
}
