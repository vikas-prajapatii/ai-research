import { Arrow } from "./Arrow";
import { Link } from "react-router-dom";
export function HomeClosing() {
  return (
    <section className={"closing bg-[#eaf0df] [border:1px_solid_#e0e7d5] rounded-[8px] text-center p-[55px_25px_60px] relative overflow-hidden [&_.eyebrow]:justify-center [&_h2]:text-[48px] [&_h2]:mt-[23px] [&_p]:text-[13px] [&_p]:text-[#7d8971] [&_p]:m-[20px_0_25px] max-[760px]:[&_h2]:text-[39px] max-[420px]:[&_h2]:text-[33px] wrap w-[min(1180px,calc(100%_-_80px))] mx-auto max-[1050px]:w-[calc(100%_-_48px)] max-[420px]:w-[calc(100%_-_36px)]"}>
      <span className={"closing-star absolute right-[70px] top-[32px] text-[120px] text-[#d4dfc2] leading-[1] [transform:rotate(14deg)] max-[1050px]:right-[25px] max-[1050px]:text-[85px] max-[760px]:text-[55px] max-[760px]:right-[10px] max-[760px]:top-[15px] max-[420px]:opacity-[.5]"} aria-hidden="true">
        ✳
      </span>
      <div className={"eyebrow text-[10px] font-[650] tracking-[1.7px] flex items-center gap-[8px]"}>STAY CURIOUS. GO DEEPER.</div>
      <h2>
        Your next insight
        <br />
        is already <em>in the making.</em>
      </h2>
      <p>Give your research a little more clarity.</p>
      <Link className={"button inline-flex items-center justify-center gap-[28px] p-[16px_23px] rounded-[5px] bg-[#294c38] text-[#fff] text-[13px] font-medium [transition:background_.2s,transform_.2s] [&:hover]:bg-[#3d654a] [&:hover]:[transform:translateY(-2px)] [&_span]:text-[20px] [&_span]:leading-[1] [&.small]:p-[11px_17px] [&.small]:gap-[22px] [&.small]:text-[12px]"} to="/register">
        Get started <Arrow />
      </Link>
    </section>
  );
}
