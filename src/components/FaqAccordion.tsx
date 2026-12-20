"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface FaqItem {
  question: string;
  answer: ReactNode;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Are these official brand size charts?",
    answer: (
      <>
        No. Every chart in this demo is sample data and is labelled that way on products, recommendations and
        comparisons. FITVERSE is built so verified charts can be added later as a separate dataset, without
        changing the recommendation engine. We will never present unverified measurements as official.
      </>
    ),
  },
  {
    question: "How is my recommended size calculated?",
    answer: (
      <>
        The engine compares your body measurements, plus the ease you prefer, with each product&apos;s garment
        measurements. Each dimension gets a closeness score. Those scores are combined with fixed weights, and
        confidence is reduced for demo-only data or missing measurements. It is deterministic and explainable,
        not a black box.
      </>
    ),
  },
  {
    question: "What exactly is Fit Memory?",
    answer: (
      <>
        After a purchase, you can tell FITVERSE how the chest, shoulders, length or waist felt. Fit Memory turns
        that feedback into a small adjustment to your fit target for similar garments. For example, “chest ran
        tight” asks for about 3.5 cm more room next time. You can view, edit or delete every entry in your
        dashboard.
      </>
    ),
  },
  {
    question: "Will feedback change my body measurements?",
    answer: (
      <>
        Never. Your body measurements stay exactly as you entered them. Fit Memory only changes the target ease
        for comparable products, and each adjustment is capped and shown to you.
      </>
    ),
  },
  {
    question: "What happens when a product has no measurements, or my profile is missing a value?",
    answer: (
      <>
        FITVERSE does not invent the missing value. If garment measurements are unavailable, it returns
        “recommendation unavailable”. If a body value is missing, it lowers confidence, uses only the dimensions
        it has, and tells you which measurement would make the result stronger.
      </>
    ),
  },
  {
    question: "Do I need an account? Where is my data stored?",
    answer: (
      <>
        No account is needed for this local demo. Your Fit Passport, saved products and Fit Memory stay in this
        browser only. You can export or delete everything from the dashboard. Read the{" "}
        <Link href="/privacy" className="font-medium text-accent underline underline-offset-4">
          privacy notes
        </Link>
        . The included AWS path adds Amazon Cognito accounts and private DynamoDB storage when deployed.
      </>
    ),
  },
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="border-t border-border">
      {FAQ_ITEMS.map((item, index) => {
        const open = openIndex === index;
        return (
          <div key={item.question} className="border-b border-border">
            <button
              type="button"
              onClick={() => setOpenIndex(open ? null : index)}
              aria-expanded={open}
              className="flex w-full items-center justify-between gap-6 py-6 text-left"
            >
              <span className="flex items-baseline gap-4">
                <span className="hidden text-[11px] font-medium tabular-nums tracking-[0.12em] text-muted sm:inline">
                  0{index + 1}
                </span>
                <span className="text-[17px] font-semibold leading-snug tracking-[-0.02em] text-foreground sm:text-[20px]">
                  {item.question}
                </span>
              </span>
              <span
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-300",
                  open ? "border-foreground bg-foreground text-background" : "border-black/10 text-foreground",
                )}
              >
                {open ? <Minus size={15} /> : <Plus size={15} />}
              </span>
            </button>
            <AnimatePresence initial={false}>
              {open ? (
                <motion.div
                  key="content"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div className="max-w-3xl pb-7 pl-0 text-[15px] leading-relaxed text-muted sm:pl-10">
                    {item.answer}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
