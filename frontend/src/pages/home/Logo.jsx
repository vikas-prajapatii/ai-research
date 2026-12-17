export function Logo() {
  return (
    <a className={"brand flex items-center gap-[5px] text-[23px] tracking-[-1px] font-bold whitespace-nowrap max-[420px]:text-[21px]"} href="#top" aria-label="Noir Research home">
      <span className={"brand-symbol text-[39px] text-[#426950] mr-[6px] leading-[1]"} aria-hidden="true">
        ✳
      </span>{" "}
      noir<span className={"brand-light font-normal"}>research</span>
    </a>
  );
}
