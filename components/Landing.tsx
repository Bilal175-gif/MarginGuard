"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowRight, Check, ChevronRight, CircleAlert, Menu, Moon, Send, Sun, X } from "lucide-react";
import Brand from "./Brand";
import { ContainerScroll } from "./ui/container-scroll-animation";
import { finance, defaultPolicy } from "@/lib/finance";
import type { Order } from "@/lib/types";
import "./landing.css";

const stages = [
  { title: "Import order", eyebrow: "01 · SALE", detail: "A COD parcel leaves your store. MarginGuard records its selling price, trusted costs and tracking reference.", state: "Order delivered", figure: "PKR 3,490" },
  { title: "Match settlement", eyebrow: "02 · PAYOUT", detail: "The courier settlement is matched to the same tracking reference, even when a payout arrives in parts.", state: "Expected payout", figure: "PKR 2,898.18" },
  { title: "Flag discrepancy", eyebrow: "03 · REVIEW", detail: "An unexplained deduction creates a clear variance to investigate, with the original order alongside it.", state: "Underpaid", figure: "− PKR 200" },
  { title: "Investigate", eyebrow: "04 · RESOLVE", detail: "Record what happened and keep the discrepancy visible until the money is actually accounted for.", state: "Investigation open", figure: "PKR 200" },
];

const sampleOrder: Order = {
  id: "MG-10428", product: "Canvas weekender", channel: "Storefront", date: "2026-12-02", quantity: 1,
  price: 3490, cost: 1800, discount: 349, courierFee: 180, packaging: 65, other: 45,
  returnFee: 0, stockLoss: 0, method: "COD", taxpayer: "Active", courier: "TCS",
  tracking: "PK8076001", status: "Delivered",
};

function Money({ value }: { value: number }) {
  return <>PKR {value.toLocaleString("en-PK", { maximumFractionDigits: 2, minimumFractionDigits: 0 })}</>;
}

export default function Landing() {
  const [stage, setStage] = useState(0);
  const [discount, setDiscount] = useState(10);
  const [mobile, setMobile] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [motionReady, setMotionReady] = useState(false);
  useEffect(() => {
    setTheme(localStorage.getItem("mg-theme") === "light" ? "light" : "dark");
  }, []);
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>(
      ".landing .lp-hero-copy, .landing .lp-scroll-title, .landing .lp-scroll-preview, " +
      ".landing .lp-section-head, .landing .lp-stage-list, .landing .lp-stage-preview, " +
      ".landing .lp-reconcile-card, .landing .lp-calculator, .landing .lp-cap-grid article, " +
      ".landing .lp-chat, .landing .lp-faq details, .landing .lp-final"
    ));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;

    elements.forEach((element) => element.classList.add("lp-reveal"));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("lp-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
    elements.forEach((element) => observer.observe(element));
    const frame = window.requestAnimationFrame(() => setMotionReady(true));
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      elements.forEach((element) => element.classList.remove("lp-reveal", "lp-visible"));
    };
  }, []);
  function toggleTheme(){const next=theme==="dark"?"light":"dark";setTheme(next);localStorage.setItem("mg-theme",next);}
  const calculation = finance({ ...sampleOrder, discount: Math.round(sampleOrder.price * discount) / 100 }, { ...defaultPolicy, minProfit: 500, minMargin: 15 });
  const active = stages[stage];
  return (
    <div className={`landing ${theme} ${motionReady ? "motion-ready" : ""}`}>
      <header className="lp-header" id="top">
        <Link className="lp-brand" href="/" aria-label="MarginGuard home"><Brand /></Link>
        <nav id="lp-navigation" className={mobile ? "open" : ""} aria-label="Main navigation">
          <a href="#product" onClick={() => setMobile(false)}>Product</a>
          <a href="#how-it-works" onClick={() => setMobile(false)}>How it works</a>
          <a href="#margin-check" onClick={() => setMobile(false)}>Margin Guard</a>
          <a href="#faq" onClick={() => setMobile(false)}>FAQ</a>
        </nav>
        <div className="lp-header-actions">
          <button type="button" className="lp-theme" onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <Link href="/login" className="lp-signin">Sign in</Link>
          <Link href="/demo" className="lp-button lp-button-light">Open demo <ArrowRight size={16} /></Link>
          <button type="button" className="lp-menu" aria-label={mobile ? "Close menu" : "Open menu"} aria-controls="lp-navigation" aria-expanded={mobile} onClick={() => setMobile(!mobile)}>{mobile ? <X /> : <Menu />}</button>
        </div>
      </header>

      <main>
        <section className="lp-hero">
          <div className="lp-hero-copy">
            <span className="lp-eyebrow">FOR PAKISTANI ECOMMERCE TEAMS</span>
            <h1>You made the sale.<br /><em>Did you get paid?</em></h1>
            <p>Match every COD order to its settlement, detect missing payouts and unexplained deductions, and protect your profit before money slips away.</p>
            <div className="lp-hero-actions">
              <Link href="/demo" className="lp-button lp-button-light">Explore live demo <ArrowRight size={18} /></Link>
              <Link href="/signup" className="lp-button lp-button-outline">Create workspace <ArrowRight size={18} /></Link>
              <a href="#how-it-works" className="lp-hero-down">See how it works <ArrowDown size={16} /></a>
            </div>
            <small>Interactive prototype · Financial figures shown below are fictional examples</small>
          </div>
          <ContainerScroll titleComponent={<div className="lp-scroll-title"><span className="lp-eyebrow">FOLLOW THE MONEY</span><h2>One parcel. Every rupee.</h2><p>Scroll to follow the dashboard from sale to settlement.</p></div>}>
          <div className="lp-preview lp-scroll-preview" id="product" aria-label="Illustrative MarginGuard product preview">
            <aside className="lp-preview-side">
              <Brand />
              <span className="lp-preview-org">Lahore Goods <span>⌄</span></span>
              <b className="selected">⌂ &nbsp; Overview</b>
              <span>▤ &nbsp; Orders</span><span>▧ &nbsp; Courier settlements</span><span>◇ &nbsp; Reconciliation</span><span>◈ &nbsp; Margin Guard</span><span>▣ &nbsp; Tax ledger</span>
            </aside>
            <div className="lp-preview-main">
              <div className="lp-preview-heading"><h2>Profit overview</h2><span>Sample data</span></div>
              <div className="lp-stat-grid">
                <div><small>Contribution profit</small><b>PKR 421,271</b><em>↑ 12.6%</em></div>
                <div><small>Revenue</small><b>PKR 833,850</b><em>↑ 8.9%</em></div>
                <div><small>Expected COD payout</small><b>PKR 652,217</b><em>↑ 9.4%</em></div>
                <div><small>Actual payout</small><b>PKR 591,371</b><em>↑ 6.8%</em></div>
              </div>
              <div className="lp-preview-lower">
                <div className="lp-chart-card"><h3>Profit trend</h3><div className="lp-chart"><div className="lp-gridlines" /><svg viewBox="0 0 500 190" role="img" aria-label="Illustrative upward profit trend"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#48c8e7" stopOpacity=".38"/><stop offset="1" stopColor="#48c8e7" stopOpacity="0"/></linearGradient></defs><path d="M0 145 L62 132 L125 111 L188 127 L250 87 L312 69 L375 83 L438 62 L500 20 L500 190 L0 190Z" fill="url(#chartFill)"/><path d="M0 145 L62 132 L125 111 L188 127 L250 87 L312 69 L375 83 L438 62 L500 20" fill="none" stroke="#58d9f3" strokeWidth="3"/>{[[0,145],[62,132],[125,111],[188,127],[250,87],[312,69],[375,83],[438,62],[500,20]].map(([x,y])=><circle key={x} cx={x} cy={y} r="4" fill="#131d22" stroke="#58d9f3" strokeWidth="3"/>)}</svg></div><div className="lp-chart-labels"><span>1 Mar</span><span>9 Mar</span><span>17 Mar</span><span>25 Mar</span><span>29 Mar</span></div></div>
                <div className="lp-review-card"><h3>Needs review</h3><div><CircleAlert size={19}/><b>15 settlement<br/> exceptions</b><ChevronRight size={16}/></div><div><span>↘</span><b>3 loss orders</b><ChevronRight size={16}/></div></div>
              </div>
            </div>
          </div>
          </ContainerScroll>
        </section>

        <section className="lp-section lp-journey" id="how-it-works"><div className="lp-section-head"><span className="lp-eyebrow">FOLLOW ONE PARCEL. CATCH THE LEAK.</span><h2>From order to payout.</h2><p>Click through the trail to see what gets checked at each step.</p></div><div className="lp-journey-layout"><div className="lp-stage-list">{stages.map((item,index)=><button key={item.title} className={index===stage?"active":""} onClick={()=>setStage(index)}><span>{String(index+1).padStart(2,"0")}</span><b>{item.title}</b><ChevronRight size={18}/></button>)}</div><div className="lp-stage-preview"><span className="lp-eyebrow">{active.eyebrow}</span><div className="lp-parcel"><div><small>ORDER REFERENCE</small><b>MG-10428</b></div><div><small>TRACKING</small><b>PK8076001</b></div></div><div className="lp-stage-figure"><span>{active.state}</span><strong>{active.figure}</strong></div><p>{active.detail}</p><span className="lp-sample">Illustrative sample record</span></div></div></section>

        <section className="lp-section lp-reconcile"><div><span className="lp-eyebrow">RECONCILIATION</span><h2>A delivered parcel is not a paid parcel.</h2><p>One settlement row can reveal a missing amount that a storefront dashboard cannot show.</p></div><div className="lp-reconcile-card"><span>ILLUSTRATIVE EXAMPLE · MG-10428</span><div><small>Expected courier payout</small><b>PKR 2,898.18</b></div><div><small>Received payout</small><b>PKR 2,698.18</b></div><div className="loss"><small>Amount to investigate</small><b>− PKR 200</b></div><p>Opening an investigation does not count as recovered cash.</p></div></section>

        <section className="lp-section lp-margin" id="margin-check"><div><span className="lp-eyebrow">MARGIN GUARD PREVIEW</span><h2>Know the profit before you approve the discount.</h2><p>Change the sample discount. The calculation uses the same paisa-based finance engine as the demonstration workspace.</p><small>Competition tax assumptions: active COD 2%, active digital 1%, non-filer COD 4%, non-filer digital 2%.</small></div><div className="lp-calculator"><div className="lp-calculator-top"><span>Sample order MG-10428</span><b>PKR 3,490</b></div><label htmlFor="lp-discount">Discount <strong>{discount}%</strong></label><input id="lp-discount" type="range" min="0" max="60" value={discount} onChange={e=>setDiscount(Number(e.target.value))}/><div className="lp-calc-result"><span>Contribution profit</span><b><Money value={calculation.profit}/></b></div><div className={calculation.approved?"lp-safe":"lp-unsafe"}>{calculation.approved?<Check size={18}/>:<CircleAlert size={18}/>} {calculation.approved?"Meets sample policy":"Fails sample policy"}</div><small>Sample policy: minimum PKR 500 profit and 15% margin. Preview only.</small></div></section>

        <section className="lp-section lp-capabilities"><div className="lp-section-head"><span className="lp-eyebrow">ONE FINANCIAL WORKSPACE</span><h2>See the money behind every order.</h2></div><div className="lp-cap-grid"><article><span>01</span><h3>Courier reconciliation</h3><p>Compare expected and recorded COD payouts by tracking reference.</p></article><article><span>02</span><h3>Margin protection</h3><p>Test discounts against product costs, fees and policy thresholds.</p></article><article><span>03</span><h3>Tax visibility</h3><p>See estimated withholding separately from courier settlement amounts.</p></article><article><span>04</span><h3>Financial controls</h3><p>Review discrepancies, document investigations and export demo records.</p></article></div></section>

        <section className="lp-section lp-guide" id="guide"><div><span className="lp-eyebrow">PRODUCT GUIDE</span><h2>Meet Mina.</h2><p>Get a guided tour or ask for help finding a finance workflow. Mina is a rule-based product guide in this prototype.</p><Link href="/demo" className="lp-text-link">Try the demo <ArrowRight size={18}/></Link></div><div className="lp-chat"><div className="lp-chat-head"><span className="lp-mini-logo">M</span><b>Mina · Product Guide</b><span>● Demo</span></div><div className="lp-chat-body"><div className="question">What should I review first?</div><div className="answer"><span className="lp-mini-logo">M</span><p>Start with open settlement exceptions. Check the order and payout side by side.</p></div></div><div className="lp-chat-input">Ask Mina in the demo... <Send size={17}/></div></div></section>

        <section className="lp-section lp-faq" id="faq"><div className="lp-section-head"><span className="lp-eyebrow">FAQ</span><h2>Good questions, clear answers.</h2></div><div><details><summary>How are orders imported?</summary><p>The demonstration workspace accepts CSV order records and checks their values before adding them to its local sample data.</p></details><details><summary>How are courier settlements recorded?</summary><p>Enter a batch or import CSV rows with tracking references, actual payouts and deductions. The demo matches them to orders.</p></details><details><summary>How is this different from a store dashboard?</summary><p>A storefront records sales. MarginGuard compares each sale with costs, withholding and courier payout, so the difference becomes visible.</p></details><details><summary>Is the prototype connected to a live courier?</summary><p>No. Courier records are entered or imported; direct courier integrations are not part of this prototype.</p></details></div></section>

        <section className="lp-final"><span className="lp-eyebrow">READY TO FOLLOW THE MONEY?</span><h2>See MarginGuard in action.</h2><div className="lp-final-actions"><Link href="/signup" className="lp-button lp-button-light">Create your workspace <ArrowRight size={18}/></Link><Link href="/login" className="lp-button lp-button-outline">Sign in</Link></div></section>
      </main>
      <footer className="lp-footer"><Link href="/"><Brand /></Link><div><a href="#product">Product</a><a href="#how-it-works">How it works</a><a href="#guide">Mina</a><Link href="/architecture">Architecture</Link><a href="https://github.com/Bilal175-gif/MarginGuard">GitHub</a></div><small>Zepra-tech · IntraTech 3.0 · Prototype</small></footer>
    </div>
  );
}
