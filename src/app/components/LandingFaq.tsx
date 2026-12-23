/**
 * Landing FAQ — "Questions? Look here."
 *
 * Modelled on the owner-supplied reference: a centred two-line display
 * heading, category tabs where only the active one is styled as the shared
 * Sticker Tile button, and one rounded card per question where the serif
 * prompt sits directly on top of its sage answer.
 * Categories adapt the reference's four tabs to shotneo's real questions;
 * all answers stay verbatim in the DOM so the prerender and FAQPage
 * JSON-LD keep matching what is on the page.
 *
 * Interaction is progressive: categories use an accessible tablist, and each
 * panel's questions are native <details name="…"> items, so opening and
 * closing answers works without JavaScript and only one stays open per
 * category. Once hydrated, a small motion layer adds a sliding tab pill,
 * measured-height panel swaps and answer reveals, while keeping the native
 * markup and keyboard behaviour. Tokens, card surfaces and motion styles
 * live in styles.css; Tailwind owns the layout, type and spacing.
 */

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import Button from "./Button";

export type FaqCategoryId = "general" | "privacy" | "sizes" | "publishing";

export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqCategory {
  id: FaqCategoryId;
  label: string;
  items: readonly FaqItem[];
}

export const FAQ_CATEGORIES: readonly FaqCategory[] = [
  {
    id: "general",
    label: "General",
    items: [
      {
        question: "Is it really free?",
        answer:
          "Yes. There is no account needed, no watermark and no export limit. Rendering happens on your device, so there is no server cost to pass on to you.",
      },
      {
        question: "Does it work for iPad, tablets or Mac?",
        answer:
          "Not yet. The builder only does iPhone and Android phone screenshots. The checker already handles iPad, tablet, and desktop sizes, and exports for those are next.",
      },
      {
        question: "Do I need an account or design skills?",
        answer:
          "No. Drop in your phone screenshots, and shotneo ranks them and applies a template automatically. You can adjust headlines, colours and layout, or download straight away. There is no sign-up.",
      },
      {
        question: "How many screenshots can I upload?",
        answer:
          "Up to 8 at a time in PNG, JPG or WebP. The analyzer flags weak shots like keyboard-open screens, empty screens and near-duplicates, and puts your strongest screens first.",
      },
    ],
  },
  {
    id: "privacy",
    label: "Privacy",
    items: [
      {
        question: "Are my screenshots uploaded anywhere?",
        answer:
          "No. Your images stay in this browser tab and never leave it. If you use the optional AI headline button in dev builds, only text summaries are sent. Never images.",
      },
      {
        question: "Where are my screenshots and project data stored?",
        answer:
          "In this browser tab, on your device. Nothing is uploaded or saved to a server. If you save a project, it writes a JSON file locally that only you have.",
      },
    ],
  },
  {
    id: "sizes",
    label: "Sizes",
    items: [
      {
        question: "Which sizes do I get?",
        answer:
          "The default ZIP has iPhone medium (required: 1179×2556 or 1206×2622) and iPhone large (optional: 1320×2868) for the App Store. For Google Play you get 1080×1920 screenshots and the 1024×500 feature graphic. Every PNG is the exact size, with no transparency. The README in the ZIP says which folder goes where. The checker covers the rest of Apple's list too, including landscape, iPad sizes, and iPhone Duo.",
      },
      {
        question: "What is the Google Play feature graphic?",
        answer:
          "It's the wide banner Google Play can show at the top of your listing. shotneo exports one at 1024×500 with the Android set, and README.txt says where it goes.",
      },
      {
        question: "Will my screenshots pass store review?",
        answer:
          "shotneo checks the technical rules before export: exact pixel size, no transparency, aspect ratio, screenshot count and caption area. That catches the usual format rejections, but it can't guarantee approval or review your app's claims, so give the results a final look.",
      },
    ],
  },
  {
    id: "publishing",
    label: "Publishing",
    items: [
      {
        question: "How do I publish the result?",
        answer:
          "Download the ZIP and upload each folder to the matching slot in App Store Connect or Play Console. The README.txt inside the ZIP names every folder.",
      },
      {
        question: "What is inside the downloaded ZIP?",
        answer:
          "A folder per store and size with exact-size PNGs, the 1024×500 Play feature graphic, a manifest and README.txt naming which folder goes where.",
      },
      {
        question: "Can I save my work and come back later?",
        answer:
          "Yes. Save project writes one JSON file with your screenshots, headlines and look. Open project restores it later. There is no cloud account, so keep that file.",
      },
      {
        question: "Can I use my own logo, photos and branding?",
        answer:
          "Yes. Add a logo to every screen, place your own photos or cutouts in panels, and choose from 22 templates, 79 backgrounds and 4 font pairings. Only use images you have the rights to.",
      },
    ],
  },
];

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Shared card used by every FAQ category tab. */
function FaqCard({
  item,
  name,
  defaultOpen,
  onSummaryClick,
}: {
  item: FaqItem;
  name: string;
  defaultOpen: boolean;
  onSummaryClick: (event: MouseEvent<HTMLElement>) => void;
}) {
  return (
    <details name={name} open={defaultOpen} className="faq-item group">
      <summary
        className="faq-summary flex min-h-12 cursor-pointer list-none items-center justify-between gap-2.5 py-3 pr-3 pl-4 sm:min-h-15 sm:gap-4 sm:py-3.5 sm:pr-4 sm:pl-6 [&::-webkit-details-marker]:hidden"
        onClick={onSummaryClick}
      >
        <span className="faq-question min-w-0 font-hero-editorial text-[clamp(17px,1.55vw,22px)] leading-[1.18] font-medium tracking-[-0.005em] text-balance">
          {item.question}
        </span>
        <span
          className="faq-icon grid size-7 shrink-0 place-items-center rounded-full bg-(--faq-icon-bg) text-(--faq-ink) sm:size-8"
          aria-hidden="true"
        >
          <Plus size={16} strokeWidth={1.9} />
        </span>
      </summary>
      <div className="faq-answer-clip">
        <div className="faq-answer bg-(--faq-answer-bg) px-4 py-3.5 text-pretty text-[13px] leading-[1.55] font-normal text-(--faq-answer-ink) sm:px-6 sm:py-4.5 sm:text-[15px] sm:leading-[1.58]">
          {item.answer}
        </div>
      </div>
    </details>
  );
}

const FAQ_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const FAQ_EASE_SOFT = "cubic-bezier(0.4, 0, 0.2, 1)";
const ANSWER_OPEN_MS = 360;
const ANSWER_CLOSE_MS = 280;
const PANEL_HEIGHT_MS = 380;
const PANEL_ITEM_MS = 360;
const PANEL_ITEM_STAGGER_MS = 55;

interface AnswerAnimationState {
  clip: Animation | null;
  body: Animation | null;
}

const answerAnimations = new WeakMap<HTMLDetailsElement, AnswerAnimationState>();
const panelItemAnimations = new WeakMap<HTMLElement, Animation[]>();

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function getAnswerParts(details: HTMLDetailsElement) {
  const clip = details.querySelector<HTMLElement>(".faq-answer-clip");
  const body = details.querySelector<HTMLElement>(".faq-answer");
  return clip && body ? { clip, body } : null;
}

function getAnswerAnimationState(details: HTMLDetailsElement) {
  let state = answerAnimations.get(details);
  if (!state) {
    state = { clip: null, body: null };
    answerAnimations.set(details, state);
  }
  return state;
}

/** Cancels any in-flight reveal and leaves the item in a settled state. */
function setAnswerOpenInstant(details: HTMLDetailsElement, open: boolean) {
  const state = getAnswerAnimationState(details);
  state.clip?.cancel();
  state.body?.cancel();
  state.clip = null;
  state.body = null;
  details.removeAttribute("data-faq-state");
  details.open = open;
}

/** Measures and animates the answer's real height in both directions. */
function animateAnswer(details: HTMLDetailsElement, open: boolean) {
  const parts = getAnswerParts(details);
  if (!parts) {
    details.open = open;
    return;
  }

  const { clip, body } = parts;
  const state = getAnswerAnimationState(details);
  const wasOpen = details.open;
  const startHeight = wasOpen ? clip.getBoundingClientRect().height : 0;
  const bodyStyle = window.getComputedStyle(body);
  const startOpacity = wasOpen ? Number.parseFloat(bodyStyle.opacity) || 0 : 0;
  const startTransform = wasOpen
    ? bodyStyle.transform !== "none"
      ? bodyStyle.transform
      : "translateY(0px)"
    : "translateY(-6px)";

  // Read the live frame first, then cancel so interrupted clicks resume from
  // wherever the card currently is instead of jumping to an endpoint.
  state.clip?.cancel();
  state.body?.cancel();
  state.clip = null;
  state.body = null;

  if (open) {
    details.removeAttribute("data-faq-state");
    details.open = true;
    const targetHeight = body.getBoundingClientRect().height;

    const clipAnimation = clip.animate(
      [{ height: `${startHeight}px` }, { height: `${targetHeight}px` }],
      { duration: ANSWER_OPEN_MS, easing: FAQ_EASE, fill: "both" },
    );
    const bodyAnimation = body.animate(
      [
        { opacity: startOpacity, transform: startTransform },
        { opacity: 1, transform: "translateY(0)" },
      ],
      {
        duration: 280,
        delay: 40,
        easing: FAQ_EASE,
        fill: "both",
      },
    );
    state.clip = clipAnimation;
    state.body = bodyAnimation;

    clipAnimation.onfinish = () => {
      if (state.clip !== clipAnimation) return;
      state.clip = null;
      state.body?.cancel();
      state.body = null;
      clipAnimation.cancel();
    };
    return;
  }

  // Keep the native `open` attribute for one more beat so the card can
  // collapse; the flag also rotates the plus back while that happens.
  details.setAttribute("data-faq-state", "closing");
  const clipAnimation = clip.animate(
    [{ height: `${startHeight}px` }, { height: "0px" }],
    { duration: ANSWER_CLOSE_MS, easing: FAQ_EASE_SOFT, fill: "both" },
  );
  const bodyAnimation = body.animate(
    [
      { opacity: startOpacity, transform: startTransform },
      { opacity: 0, transform: "translateY(-4px)" },
    ],
    { duration: 200, easing: "ease-in", fill: "both" },
  );
  state.clip = clipAnimation;
  state.body = bodyAnimation;

  clipAnimation.onfinish = () => {
    if (state.clip !== clipAnimation) return;
    details.open = false;
    details.removeAttribute("data-faq-state");
    state.clip = null;
    state.body?.cancel();
    state.body = null;
    clipAnimation.cancel();
  };
}

function cancelPanelItemAnimations(panel: HTMLElement) {
  const running = panelItemAnimations.get(panel);
  if (!running) return;
  for (const animation of running) animation.cancel();
  panelItemAnimations.set(panel, []);
}

export default function LandingFaq() {
  const [activeCategory, setActiveCategory] = useState<FaqCategoryId>("general");
  const tabRefs = useRef<Array<HTMLButtonElement | HTMLAnchorElement | null>>([]);
  const panelsRef = useRef<HTMLDivElement | null>(null);
  const panelHeightAnimationRef = useRef<Animation | null>(null);
  const renderedCategoryRef = useRef<FaqCategoryId>("general");

  // Smooth the outer height between panels (they hold different card counts)
  // and stagger the cards in. The active panel is the only one in layout, so
  // the hidden semantics stay untouched for assistive tech.
  useIsomorphicLayoutEffect(() => {
    if (renderedCategoryRef.current === activeCategory) return;
    renderedCategoryRef.current = activeCategory;

    const wrap = panelsRef.current;
    if (!wrap) return;
    const panel = wrap.querySelector<HTMLElement>(".faq-panel:not([hidden])");
    if (!panel) return;

    cancelPanelItemAnimations(panel);

    if (prefersReducedMotion()) {
      panelHeightAnimationRef.current?.cancel();
      panelHeightAnimationRef.current = null;
      wrap.style.height = "";
      wrap.removeAttribute("data-faq-animating");
      return;
    }

    if (wrap.style.height) {
      const startHeight = wrap.getBoundingClientRect().height;
      const targetHeight = panel.getBoundingClientRect().height;
      const heightAnimation = wrap.animate(
        [{ height: `${startHeight}px` }, { height: `${targetHeight}px` }],
        { duration: PANEL_HEIGHT_MS, easing: FAQ_EASE, fill: "both" },
      );
      panelHeightAnimationRef.current = heightAnimation;
      heightAnimation.onfinish = () => {
        if (panelHeightAnimationRef.current !== heightAnimation) return;
        panelHeightAnimationRef.current = null;
        wrap.style.height = "";
        wrap.removeAttribute("data-faq-animating");
        heightAnimation.cancel();
      };
    }

    const items = Array.from(panel.querySelectorAll<HTMLElement>(".faq-item"));
    const animations = items.map((item, index) =>
      item.animate(
        [
          { opacity: 0, transform: "translateY(12px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        {
          duration: PANEL_ITEM_MS,
          delay: 40 + index * PANEL_ITEM_STAGGER_MS,
          easing: FAQ_EASE,
          fill: "backwards",
        },
      ),
    );
    panelItemAnimations.set(panel, animations);
  }, [activeCategory]);

  useEffect(() => {
    return () => {
      panelHeightAnimationRef.current?.cancel();
      const wrap = panelsRef.current;
      if (wrap) {
        for (const panel of wrap.querySelectorAll<HTMLElement>(".faq-panel")) {
          cancelPanelItemAnimations(panel);
        }
      }
    };
  }, []);

  function selectCategory(nextCategory: FaqCategoryId) {
    if (nextCategory === activeCategory) return;

    const wrap = panelsRef.current;
    if (wrap) {
      if (prefersReducedMotion()) {
        panelHeightAnimationRef.current?.cancel();
        panelHeightAnimationRef.current = null;
        wrap.style.height = "";
        wrap.removeAttribute("data-faq-animating");
      } else {
        // Lock the wrapper to its current painted height before React swaps
        // the panels, so the layout effect can animate from here to the new
        // panel's natural height.
        const currentHeight = wrap.getBoundingClientRect().height;
        wrap.style.height = `${currentHeight}px`;
        wrap.setAttribute("data-faq-animating", "true");
        panelHeightAnimationRef.current?.cancel();
        panelHeightAnimationRef.current = null;
      }
    }
    setActiveCategory(nextCategory);
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const lastIndex = FAQ_CATEGORIES.length - 1;
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = index === lastIndex ? 0 : index + 1;
    else if (event.key === "ArrowLeft") nextIndex = index === 0 ? lastIndex : index - 1;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = lastIndex;
    if (nextIndex === null) return;
    event.preventDefault();
    const nextCategory = FAQ_CATEGORIES[nextIndex] as FaqCategory;
    selectCategory(nextCategory.id);
    tabRefs.current[nextIndex]?.focus();
  }

  function handleSummaryClick(event: MouseEvent<HTMLElement>) {
    event.preventDefault();
    const details = event.currentTarget.closest("details");
    if (!details) return;

    const panel = details.closest<HTMLElement>('[role="tabpanel"]');
    const siblings = panel
      ? Array.from(panel.querySelectorAll<HTMLDetailsElement>("details.faq-item"))
      : [details];

    // Take exclusivity over from the native `name` grouping so the previous
    // card can finish its collapse while the next one is already opening.
    for (const sibling of siblings) sibling.removeAttribute("name");

    // A collapsing card still carries `open` until its height reaches zero;
    // clicking it again should reverse the motion and reopen it.
    const isClosing = details.getAttribute("data-faq-state") === "closing";
    const shouldOpen = !details.open || isClosing;
    if (prefersReducedMotion()) {
      for (const sibling of siblings) {
        if (sibling !== details) setAnswerOpenInstant(sibling, false);
      }
      setAnswerOpenInstant(details, shouldOpen);
      return;
    }

    if (shouldOpen) {
      for (const sibling of siblings) {
        if (sibling !== details && sibling.open) animateAnswer(sibling, false);
      }
      animateAnswer(details, true);
    } else {
      animateAnswer(details, false);
    }
  }

  return (
    <section
      className="landing-faq relative isolate bg-(--faq-bg) py-18 text-(--faq-ink) sm:py-24"
      id="faq"
      aria-labelledby="faq-heading"
    >
      <div className="landing-shell">
        <div className="text-center" data-reveal>
          <h2 className="m-0 flex flex-col items-center" id="faq-heading">
            <span className="sr-only">Questions? Look here.</span>
            <span className="faq-title-main block" aria-hidden="true">
              Questions?
            </span>
            <span className="faq-title-outline block" aria-hidden="true">
              Look here
            </span>
          </h2>
        </div>

        <div className="mx-auto mt-10 w-full max-w-[840px] sm:mt-14" data-reveal>
          <div
            className="grid grid-cols-2 items-center justify-center gap-1 rounded-[28px] bg-(--faq-track) p-1.25 sm:grid-cols-4 sm:rounded-full sm:p-1.5"
            role="tablist"
            aria-label="FAQ topics"
          >
            {FAQ_CATEGORIES.map((category, index) => {
              const selected = category.id === activeCategory;
              return (
                <Button
                  key={category.id}
                  ref={(node) => {
                    tabRefs.current[index] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`faq-tab-${category.id}`}
                  aria-selected={selected}
                  aria-controls={`faq-panel-${category.id}`}
                  tabIndex={selected ? 0 : -1}
                  variant="green"
                  onClick={() => selectCategory(category.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className="faq-tab"
                >
                  {category.label}
                  <span className="sticker-btn-arrow" aria-hidden="true">
                    <ArrowUpRight strokeWidth={2.6} />
                  </span>
                </Button>
              );
            })}
          </div>
        </div>

        <div className="mx-auto mt-4 w-full max-w-[840px] sm:mt-5" data-reveal>
          <div ref={panelsRef} className="faq-panels">
            {FAQ_CATEGORIES.map((category) => (
              <div
                key={category.id}
                className={`faq-panel ${
                  category.id === activeCategory ? "grid" : "hidden"
                } gap-2 sm:gap-2.5`}
                id={`faq-panel-${category.id}`}
                role="tabpanel"
                aria-labelledby={`faq-tab-${category.id}`}
                hidden={category.id !== activeCategory}
              >
                {category.items.map((item, index) => (
                  <FaqCard
                    key={item.question}
                    item={item}
                    name={`faq-${category.id}`}
                    defaultOpen={index === 0}
                    onSummaryClick={handleSummaryClick}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
