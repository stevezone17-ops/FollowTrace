"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { Section, SectionHeader } from "@/components/ui/section";
import { cn } from "@/lib/utils";

const FAQ_ITEMS = [
  {
    question: "How does FollowTrace work?",
    answer:
      "FollowTrace analyzes official Followers and Following data exports that you request from Instagram Accounts Center. In Phase 1, you can explore the interface with fictional demo data; in upcoming phases, uploading your export will automatically map mutuals, non-mutuals, and snapshot-to-snapshot changes.",
  },
  {
    question: "Can I see who unfollowed me?",
    answer:
      "Yes, once export comparison is enabled in upcoming phases, comparing two exports from different dates surfaces accounts that were present in your earlier follower list but are absent in your latest export. FollowTrace labels these as possible unfollowers, since an account may also have been deactivated or renamed.",
  },
  {
    question: "Do I need to share my Instagram password?",
    answer:
      "No. FollowTrace never asks for your Instagram password, session cookies, or direct login credentials. You only ever share the export files you choose to upload.",
  },
  {
    question: "Does FollowTrace support private accounts?",
    answer:
      "Yes. Because FollowTrace works from your own official Instagram data export rather than public profile scraping, it works identically for both private and public Instagram accounts.",
  },
  {
    question: "How often should I upload my Instagram data?",
    answer:
      "That is completely up to you. Many users request an export weekly, biweekly, or monthly depending on how closely they want to track follower changes over time.",
  },
  {
    question: "Can I track multiple Instagram accounts?",
    answer:
      "Multi-profile workspace support is planned for upcoming phases so you can keep separate snapshot timelines for personal, creator, or brand accounts without mixing their data.",
  },
  {
    question: "Is the data stored permanently?",
    answer:
      "No data is stored permanently against your will. FollowTrace is designed with transparent retention boundaries so snapshots are kept only to power your historical comparisons until you remove them.",
  },
  {
    question: "Can I delete my information?",
    answer:
      "Yes. User-controlled deletion of individual snapshots and full account data is a core requirement of FollowTrace's backend architecture.",
  },
  {
    question: "Does FollowTrace automatically unfollow people?",
    answer:
      "No. FollowTrace is strictly a read-only analytics platform and never performs automated following, unfollowing, liking, or messaging on your Instagram account.",
  },
  {
    question: "Why are two uploads required to detect follower losses?",
    answer:
      "An Instagram data export is a point-in-time snapshot of who currently follows you—it does not include a historical log of past unfollows. Comparing a baseline export with a newer export is the only accurate, policy-safe way to identify accounts that are no longer following you.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0);

  return (
    <Section id="faq">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SectionHeader
            eyebrow="FAQ"
            title="Questions, answered clearly."
            description="Everything you need to know about how FollowTrace handles Instagram exports, accuracy, and privacy."
          />
        </div>

        <div className="lg:col-span-8">
          <div className="divide-y divide-border rounded-xl border border-border bg-surface">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openIndex === index;
              const panelId = `faq-panel-${index}`;
              const buttonId = `faq-trigger-${index}`;

              return (
                <div key={item.question}>
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() =>
                        setOpenIndex((prev) => (prev === index ? null : index))
                      }
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-foreground transition-colors hover:bg-surface-elevated/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent cursor-pointer sm:px-6"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 shrink-0 text-muted transition-transform duration-200",
                          isOpen && "rotate-180 text-foreground"
                        )}
                      />
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    hidden={!isOpen}
                    className="px-5 pb-5 text-sm text-muted leading-relaxed sm:px-6"
                  >
                    {item.answer}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Section>
  );
}
