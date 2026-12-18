import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { FaqItem } from '../data/siteContent';

interface FaqAccordionProps {
  items: FaqItem[];
  defaultOpenId?: string;
}

export function FaqAccordion({ items, defaultOpenId }: FaqAccordionProps) {
  const [openId, setOpenId] = useState<string | null>(
    defaultOpenId ?? items[0]?.id ?? null,
  );

  const toggle = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="flex flex-col gap-4">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div
            key={item.id}
            className="bg-[#F4F4F5] border border-[#E5E7EB] rounded-lg overflow-hidden transition-colors duration-150"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={`faq-panel-${item.id}`}
              onClick={() => toggle(item.id)}
              className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#ECEEF0] transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0B1F3A] cursor-pointer"
            >
              <span className="font-title text-[17px] leading-6 font-semibold text-[#111827]">
                {item.question}
              </span>
              <ChevronDown
                className={`w-5 h-5 text-[#0B1F3A] shrink-0 transition-transform duration-200 ${
                  isOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div
                id={`faq-panel-${item.id}`}
                role="region"
                className="px-6 pb-6 pt-3 border-t border-[#E5E7EB] bg-white"
              >
                <p className="font-body text-base leading-6 text-[#4B5563] text-pretty">
                  {item.answer}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
