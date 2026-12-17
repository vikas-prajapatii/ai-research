import { Arrow } from "./Arrow";
import { Link } from "react-router-dom";
export function HomeHero() {
  return (
    <section className={"hero grid grid-cols-[1.1fr_1fr] items-center gap-[40px] py-[80px_86px] [&_h1]:text-[clamp(44px,4.8vw,65px)] [&_h1]:m-[25px_0_24px] [&_h1]:leading-[1.08] [&_h1]:tracking-[-2.8px] [&_h1_em]:text-[1.12em] min-[1450px]:py-[100px] max-[1050px]:gap-[20px] max-[1050px]:[&_h1]:text-[49px] max-[1050px]:[&_.button]:gap-[15px] max-[1050px]:[&_.button]:p-[14px] max-[760px]:grid-cols-[1fr] max-[760px]:py-[50px] max-[760px]:gap-[45px] max-[760px]:[&_h1]:text-[clamp(43px,8.3vw,62px)] max-[420px]:[&_h1]:text-[42px] max-[420px]:[&_h1]:tracking-[-2px] max-[420px]:[&_.button]:text-[11px] max-[420px]:[&_.button]:p-[14px_12px] max-[420px]:[&_.button]:gap-[10px] wrap w-[min(1180px,calc(100%_-_80px))] mx-auto max-[1050px]:w-[calc(100%_-_48px)] max-[420px]:w-[calc(100%_-_36px)]"} id="top">
      <div className={"hero-copy [&>p]:max-w-[435px] [&>p]:text-[#737970] [&>p]:text-[15px] [&>p]:leading-[1.9] max-[760px]:[&>p]:max-w-[500px]"}>
        <div className={"eyebrow text-[10px] font-[650] tracking-[1.7px] flex items-center gap-[8px]"}>
          <span className={"status-dot w-[6px] h-[6px] bg-[#527758] rounded-[50%]"} /> YOUR NEXT IDEA STARTS HERE
        </div>
        <h1>
          Less searching.
          <br />
          More <em>understanding.</em>
        </h1>
        <p>
          Your papers, your questions, your next breakthrough. Bring your
          research together and turn documents into answers you can trace.
        </p>
        <div className={"hero-actions flex items-center gap-[26px] mt-[30px] max-[1050px]:gap-[18px] max-[420px]:gap-[15px]"}>
          <Link className={"button inline-flex items-center justify-center gap-[28px] p-[16px_23px] rounded-[5px] bg-[#294c38] text-[#fff] text-[13px] font-medium [transition:background_.2s,transform_.2s] [&:hover]:bg-[#3d654a] [&:hover]:[transform:translateY(-2px)] [&_span]:text-[20px] [&_span]:leading-[1] [&.small]:p-[11px_17px] [&.small]:gap-[22px] [&.small]:text-[12px]"} to="/register">
            Get started <Arrow />
          </Link>
          <a className={"text-link [&:hover]:text-[#628768] text-[12px] flex gap-[14px] items-center max-[420px]:text-[11px] max-[420px]:gap-[8px]"} href="#how-it-works">
            How it works <span aria-hidden="true">↓</span>
          </a>
        </div>
        <div className={"hero-note flex items-center gap-[9px] text-[#858a80] text-[10px] mt-[24px] [&>span]:text-[16px] max-[420px]:text-[8px]"}>
          <span aria-hidden="true">▤</span> Built around your documents.
          Grounded in your sources.
        </div>
      </div>
      <div
        className={"research-visual h-[420px] relative bg-[#edf0e5] rounded-[45%_45%_8px_8px] isolate overflow-hidden min-[1450px]:h-[450px] max-[1050px]:h-[390px] max-[760px]:max-w-[480px] max-[760px]:w-full max-[760px]:m-auto max-[760px]:h-[390px] max-[420px]:h-[360px]"}
        aria-label="Illustration of documents becoming connected insights"
      >
        <div className={"orbit absolute [border:1px_solid_#d8dfce] w-[360px] h-[360px] rounded-[50%] left-[70px] top-[40px] z-[-1] orbit-one"} />
        <div className={"orbit absolute [border:1px_solid_#d8dfce] rounded-[50%] z-[-1] orbit-two w-[440px] h-[440px] left-[30px] top-0"} />
        <span className={"visual-label absolute left-[30px] top-[26px] text-[8px] tracking-[1.5px] text-[#7d8972]"}>FROM INFORMATION TO INSIGHT</span>
        <div className={"paper absolute w-[265px] h-[295px] shadow-[0_12px_25px_#354b3510] [border:1px_solid_#e5e6da] rounded-[5px] p-[22px] [&_h3]:[font-family:Georgia,serif] [&_h3]:font-normal [&_h3]:text-[20px] [&_h3]:m-[22px_0_16px] [&_h3]:leading-[1.2] max-[420px]:[&_h3]:text-[18px] paper-back left-[65px] top-[65px] [transform:rotate(-13deg)] bg-[#e0e7d3] min-[1450px]:top-[78px] max-[1050px]:left-[35px] max-[760px]:left-[17%] max-[420px]:left-[10%] max-[420px]:w-[230px] max-[420px]:h-[260px]"}>
          <span className={"paper-tag text-[8px] tracking-[1px]"}>RESEARCH NOTES</span>
          <div className={"paper-line h-[4px] bg-[#e3e5dd] mt-[12px] rounded-[2px] w-full [&.short]:w-[68%]"} />
          <div className={"paper-line h-[4px] bg-[#e3e5dd] mt-[12px] rounded-[2px] w-full [&.short]:w-[68%] short"} />
          <div className={"mini-chart h-[100px] flex items-end gap-[12px] mt-[24px] [&_i]:bg-[#abbf98] [&_i]:w-[23px] [&_i]:h-[40%] [&_i:nth-child(2)]:h-[65%] [&_i:nth-child(3)]:h-[50%] [&_i:nth-child(4)]:h-[90%] [&_i:nth-child(5)]:h-[75%]"}>
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>
        <div className={"paper absolute w-[265px] h-[295px] bg-[#fffdf7] shadow-[0_12px_25px_#354b3510] [border:1px_solid_#e5e6da] rounded-[5px] p-[22px] [&_h3]:[font-family:Georgia,serif] [&_h3]:font-normal [&_h3]:text-[20px] [&_h3]:m-[22px_0_16px] [&_h3]:leading-[1.2] max-[420px]:[&_h3]:text-[18px] paper-front left-[150px] top-[81px] [transform:rotate(8deg)] min-[1450px]:top-[94px] max-[1050px]:left-[90px] max-[760px]:left-[35%] max-[420px]:left-[31%] max-[420px]:w-[225px] max-[420px]:p-[18px] max-[420px]:top-[70px] max-[420px]:h-[270px]"}>
          <div className={"paper-top flex items-center gap-[10px] text-[7px] tracking-[.6px] text-[#899080] [&>span:last-child]:ml-auto [&>span:last-child]:text-[14px]"}>
            <span className={"pdf-icon inline-grid place-items-center shrink-0 w-[25px] h-[31px] [border:1px_solid_#ced7c6] rounded-[3px] bg-[#f2f5ec] text-[#607554] text-[7px] font-bold"}>PDF</span>
            <span>IN YOUR LIBRARY</span>
            <span>↗</span>
          </div>
          <h3>
            A world of knowledge.
            <br />A clearer perspective.
          </h3>
          <div className={"paper-line h-[4px] bg-[#e3e5dd] mt-[12px] rounded-[2px] w-full [&.short]:w-[68%]"} />
          <div className={"paper-line h-[4px] bg-[#e3e5dd] mt-[12px] rounded-[2px] w-full [&.short]:w-[68%]"} />
          <div className={"paper-line h-[4px] bg-[#e3e5dd] mt-[12px] rounded-[2px] w-full [&.short]:w-[68%] short"} />
          <div className={"highlight-line text-[9px] bg-[#e5edb8] w-max mt-[16px]"}>Find the ideas that connect.</div>
          <div className={"paper-line h-[4px] bg-[#e3e5dd] mt-[12px] rounded-[2px] w-full [&.short]:w-[68%]"} />
          <div className={"paper-line h-[4px] bg-[#e3e5dd] mt-[12px] rounded-[2px] w-full [&.short]:w-[68%] short"} />
          <div className={"paper-footer [border-top:1px_solid_#e5e6dc] mt-[23px] pt-[12px] text-[6px] flex justify-between tracking-[.7px]"}>
            YOUR RESEARCH, CONNECTED <span>01 — 12</span>
          </div>
        </div>
        <div className={"insight-tag absolute bottom-[29px] left-[45px] bg-[#fffef9] [border:1px_solid_#e4e8dc] shadow-[0_8px_20px_#30452e0d] rounded-[7px] flex items-center gap-[14px] p-[15px_18px] text-[12px] [transform:rotate(-4deg)] [&_small]:block [&_small]:text-[#8b9185] [&_small]:text-[9px] [&>span:last-child]:ml-[18px] max-[1050px]:left-[20px] max-[420px]:left-[12px] max-[420px]:bottom-[17px] max-[420px]:p-[10px] max-[420px]:text-[10px] max-[420px]:gap-[10px] max-[420px]:[&_small]:text-[8px]"}>
          <span className={"spark text-[30px] text-[#527449]"}>✳</span>
          <div>
            Clarity, with context.
            <small>Every insight has a starting point.</small>
          </div>
          <span>↗</span>
        </div>
        <span className={"floating-star absolute top-[35px] right-[27px] text-[57px] text-[#82996c] max-[1050px]:right-[10px]"} aria-hidden="true">
          ✳
        </span>
        <span className={"visual-bottom absolute right-[15px] bottom-[12px] text-[7px] tracking-[1.5px] text-[#819075] max-[420px]:hidden"}>READ. QUESTION. CONNECT.</span>
      </div>
    </section>
  );
}
