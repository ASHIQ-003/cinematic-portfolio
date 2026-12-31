"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { PORTFOLIO } from "@/data/portfolio";
import { useSmoothScroll } from "./SmoothScroll";

export function Navbar({ visible }: { visible: boolean }) {
  const [activeId, setActiveId] = useState<string>("home");
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { scrollTo } = useSmoothScroll();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 56);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const updateActive = () => {
      const marker = window.scrollY + window.innerHeight * 0.35;
      let current = PORTFOLIO.nav[0].id as string;

      // Near bottom of page always highlight CONTACT
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 80
      ) {
        setActiveId("contact");
        return;
      }

      for (const item of PORTFOLIO.nav) {
        const el = document.getElementById(item.id);
        if (el && el.offsetTop <= marker) {
          current = item.id;
        }
      }
      setActiveId(current);
    };

    updateActive();
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive);
    return () => {
      window.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const handleNav = (id: string) => {
    setMenuOpen(false);
    setActiveId(id);
    if (id === "home") {
      scrollTo(0);
    } else {
      scrollTo(`#${id}`);
    }
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
          visible ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"
        } ${
          scrolled
            ? "border-b border-white/[0.08] bg-black/92"
            : "bg-transparent"
        }`}
      >
        <nav
          aria-label="Primary Navigation"
          className="site-container flex h-16 items-center justify-between"
        >
          <button
            type="button"
            onClick={() => handleNav("home")}
            className="font-display text-[13px] font-extrabold tracking-[0.06em] text-white uppercase transition-opacity hover:opacity-80"
          >
            {PORTFOLIO.identity.shortName}
          </button>

          {/* Desktop links */}
          <ul className="hidden items-center gap-6 md:flex lg:gap-7">
            {PORTFOLIO.nav.map((item) => {
              const isActive = activeId === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleNav(item.id)}
                    aria-current={isActive ? "true" : undefined}
                    className={`font-mono text-[11px] tracking-[0.14em] uppercase transition-colors duration-200 ${
                      isActive
                        ? "text-[#ff3b1d]"
                        : "text-zinc-300/90 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Mobile toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-white/15 text-white transition-colors hover:border-white/40 md:hidden"
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </nav>
      </header>

      {/* Mobile Full-Screen Drawer */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          className="fixed inset-0 z-40 flex flex-col justify-between bg-black px-6 pt-24 pb-10 md:hidden"
        >
          <ul className="flex flex-col border-t border-white/12">
            {PORTFOLIO.nav.map((item, idx) => {
              const isActive = activeId === item.id;
              return (
                <li key={item.id} className="border-b border-white/12">
                  <button
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className="flex w-full items-center justify-between py-5 text-left"
                  >
                    <span
                      className={`font-display text-3xl font-extrabold tracking-tight uppercase ${
                        isActive ? "text-[#ff3b1d]" : "text-white"
                      }`}
                    >
                      {item.label}
                    </span>
                    <span className="font-mono text-xs text-zinc-500">
                      0{idx + 1}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-col gap-3">
            <p className="font-mono text-[11px] tracking-[0.14em] text-zinc-500 uppercase">
              {PORTFOLIO.identity.heroSubtitle}
            </p>
            <div className="flex gap-4 font-mono text-xs text-zinc-300">
              <a
                href={PORTFOLIO.identity.github}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#ff3b1d]"
              >
                GitHub ↗
              </a>
              <a
                href={PORTFOLIO.identity.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#ff3b1d]"
              >
                LinkedIn ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
