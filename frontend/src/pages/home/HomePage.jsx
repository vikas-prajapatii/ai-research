import { HomeClosing } from "./HomeClosing";
import { ResearchFaq } from "./ResearchFaq";
import { ResearchWorkflow } from "./ResearchWorkflow";
import { ResearchDemo } from "./ResearchDemo";
import { HomeFeatures } from "./HomeFeatures";
import { HomeHero } from "./HomeHero";
import { Logo } from "./Logo";
import { Arrow } from "./Arrow";
import { useState } from "react";
import { Link } from "react-router-dom";

const examples = [
  {
    question: "What are the key findings?",
    answer:
      "The papers point to a common theme: retrieval gives language models relevant context at the moment they need it. The quality of that context matters as much as the answer itself.",
    source: "Retrieval-augmented generation.pdf",
    page: "4",
    label: "Key findings",
  },
  {
    question: "How do these papers connect?",
    answer:
      "Both papers explore how external knowledge can support language models. One focuses on retrieving useful passages; the other examines how the model uses that evidence to produce a grounded response.",
    source: "Knowledge & language models.pdf",
    page: "7",
    label: "Find connections",
  },
  {
    question: "What should I explore next?",
    answer:
      "A useful next step is to compare retrieval strategies. Look at how passage selection, chunk size, and relevance affect the evidence available to the model before it generates an answer.",
    source: "Retrieval-augmented generation.pdf",
    page: "9",
    label: "Explore further",
  },
];
function HomePage() {
  const [selected, setSelected] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const example = examples[selected];
  return (
    <>
      <a className={"skip-link fixed top-[-100px] left-[20px] z-[10] [background:white] p-[12px] [&:focus]:top-[10px]"} href="#main">
        Skip to content
      </a>
      <header className={"header h-[100px] flex items-center justify-between gap-[25px] [border-bottom:1px_solid_#e2e5dc] max-[760px]:h-[80px] max-[760px]:relative max-[760px]:gap-[12px] max-[760px]:[&_.header-cta]:inline-flex max-[760px]:[&_.header-cta]:text-[11px] max-[760px]:[&_.header-cta]:p-[8px_12px] max-[760px]:[&_.header-cta]:gap-[10px] max-[760px]:[&_.menu-toggle]:ml-auto max-[760px]:[&_.brand]:text-[20px] max-[760px]:[&_.brand-symbol]:text-[30px] max-[380px]:[&_.brand]:text-[17px] max-[380px]:[&_.brand]:gap-[3px] max-[380px]:[&_.brand-symbol]:text-[25px] max-[380px]:[&_.brand-symbol]:mr-[2px] max-[380px]:[&_.menu-toggle]:text-[10px] max-[380px]:[&_.menu-toggle]:p-[5px_8px] max-[380px]:[&_.header-cta]:p-[7px_9px] max-[380px]:[&_.header-cta]:text-[10px] max-[380px]:[&_.header-cta]:gap-[6px] wrap w-[min(1180px,calc(100%_-_80px))] mx-auto max-[1050px]:w-[calc(100%_-_48px)] max-[420px]:w-[calc(100%_-_36px)]"}>
        <Logo />
        <button
          className={"menu-toggle hidden max-[760px]:block max-[760px]:[background:transparent] max-[760px]:[border:1px_solid_#d9dfd0] max-[760px]:rounded-[4px] max-[760px]:p-[6px_12px] max-[760px]:text-[12px]"}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? "Close" : "Menu"}
        </button>
        <nav
          aria-label="Main navigation"
          className={menuOpen ? "nav flex gap-[32px] text-[13px] [&_a:hover]:text-[#628768] max-[1050px]:gap-[20px] max-[760px]:hidden max-[760px]:absolute max-[760px]:top-[70px] max-[760px]:right-0 max-[760px]:left-0 max-[760px]:z-[5] max-[760px]:p-[20px] max-[760px]:bg-[#fafbf7] max-[760px]:[border:1px_solid_#e0e5d8] max-[760px]:rounded-[5px] max-[760px]:shadow-[0_10px_20px_#263a2410] max-[760px]:[&.open]:flex max-[760px]:[&.open]:flex-col open" : "nav flex gap-[32px] text-[13px] [&_a:hover]:text-[#628768] max-[1050px]:gap-[20px] max-[760px]:hidden max-[760px]:absolute max-[760px]:top-[70px] max-[760px]:right-0 max-[760px]:left-0 max-[760px]:z-[5] max-[760px]:p-[20px] max-[760px]:bg-[#fafbf7] max-[760px]:[border:1px_solid_#e0e5d8] max-[760px]:rounded-[5px] max-[760px]:shadow-[0_10px_20px_#263a2410] max-[760px]:[&.open]:flex max-[760px]:[&.open]:flex-col"}
        >
          <a href="#features" onClick={() => setMenuOpen(false)}>
            Why Noir
          </a>
          <a href="#how-it-works" onClick={() => setMenuOpen(false)}>
            How it works
          </a>
          <a href="#questions" onClick={() => setMenuOpen(false)}>
            FAQs
          </a>
        </nav>
        <Link className={"button inline-flex items-center justify-center gap-[28px] p-[16px_23px] rounded-[5px] bg-[#294c38] text-[#fff] text-[13px] font-medium [transition:background_.2s,transform_.2s] [&:hover]:bg-[#3d654a] [&:hover]:[transform:translateY(-2px)] [&_span]:text-[20px] [&_span]:leading-[1] [&.small]:p-[11px_17px] [&.small]:gap-[22px] [&.small]:text-[12px] small header-cta max-[760px]:hidden"} to="/login">
          Login <Arrow />
        </Link>
      </header>
      <main id="main">
        <HomeHero />
        <div className={"promise-strip [border-block:1px_solid_#e4e7dd] max-[760px]:[&_.promises]:grid max-[760px]:[&_.promises]:grid-cols-[1fr_1fr] max-[760px]:[&_.promises]:py-[20px] max-[760px]:[&_.promises]:gap-[15px]"}>
          <div className={"wrap w-[min(1180px,calc(100%_-_80px))] mx-auto max-[1050px]:w-[calc(100%_-_48px)] max-[420px]:w-[calc(100%_-_36px)] promises min-h-[76px] flex items-center justify-between gap-[20px] text-[#5f6d5a] text-[13px] [&>span:first-child]:text-[10px] [&>span:first-child]:text-[#93988c] max-[1050px]:text-[11px] max-[760px]:[&>span:first-child]:text-[10px] max-[420px]:text-[9px]"}>
            <span>Made for curious minds</span>
            <span>▤ &nbsp; PDF-powered research</span>
            <span>◎ &nbsp; Context-aware answers</span>
            <span>↗ &nbsp; Traceable citations</span>
          </div>
        </div>
        <HomeFeatures />
        <ResearchDemo
          examples={examples}
          selected={selected}
          setSelected={setSelected}
          setSourceOpen={setSourceOpen}
          example={example}
          sourceOpen={sourceOpen}
        />
        <ResearchWorkflow />
        <ResearchFaq />
        <HomeClosing />
      </main>
      <footer className={"footer flex items-center justify-between gap-[20px] py-[35px] mt-[25px] [&_.brand]:text-[19px] [&_.brand-symbol]:text-[30px] [&>span]:text-[10px] [&>span]:text-[#909784] [&>a:last-child]:text-[10px] [&>a:last-child]:text-[#909784] max-[760px]:flex-wrap max-[760px]:[&>span]:hidden max-[420px]:mt-[10px] wrap w-[min(1180px,calc(100%_-_80px))] mx-auto max-[1050px]:w-[calc(100%_-_48px)] max-[420px]:w-[calc(100%_-_36px)]"}>
        <Logo />
        <span>A clearer way to research.</span>
        <a href="#top">Back to top ↑</a>
      </footer>
    </>
  );
}
export default HomePage;
