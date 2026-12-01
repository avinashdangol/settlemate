import { CheckCircle2, Circle, MessageCircle, FileCheck2 } from "lucide-react";
import type { Messages } from "@/lib/i18n/messages";

/**
 * Hero illustration: a stylised Warsaw skyline with three sample product cards.
 * Pure SVG/HTML — no stock photos, fast to load, crisp at every size.
 * Cards are clearly labelled as samples.
 */
export function HeroVisual({ m }: { m: Messages }) {
  const h = m.hero;
  return (
    <div role="img" aria-label={h.visualAlt} className="relative mx-auto w-full max-w-xl">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-b from-navy-100 to-navy-50 px-6 pb-8 pt-10 sm:px-8">
        <Skyline />
        <div className="relative mt-[-3.5rem] space-y-3 sm:space-y-4" aria-hidden>
          {/* Case tracker */}
          <div className="ml-auto w-[88%] rounded-2xl border border-border bg-white p-4 shadow-lifted sm:w-[78%]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-navy-100 text-navy-800">
                  <FileCheck2 className="size-4.5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-navy-900">{h.mockCaseTitle}</p>
                  <p className="text-xs text-muted-foreground">{h.mockCaseStage}</p>
                </div>
              </div>
              <SampleTag label={h.mockSample} />
            </div>
            <div className="mt-3.5 flex gap-1.5">
              {[1, 1, 1, 1, 0, 0].map((done, i) => (
                <span key={i} className={done ? "h-1.5 flex-1 rounded-full bg-brand-green" : "h-1.5 flex-1 rounded-full bg-navy-100"} />
              ))}
            </div>
          </div>

          {/* Checklist */}
          <div className="w-[88%] rounded-2xl border border-border bg-white p-4 shadow-lifted sm:w-[80%]">
            <p className="text-sm font-semibold text-navy-900">{h.mockChecklistTitle}</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li className="flex items-center gap-2 text-muted-foreground line-through decoration-muted-foreground/50">
                <CheckCircle2 className="size-4 shrink-0 text-brand-green" /> {h.mockChecklist1}
              </li>
              <li className="flex items-center gap-2 text-navy-900">
                <CheckCircle2 className="size-4 shrink-0 text-brand-green" /> {h.mockChecklist2}
              </li>
              <li className="flex items-center gap-2 text-navy-900">
                <Circle className="size-4 shrink-0 text-navy-100" /> {h.mockChecklist3}
              </li>
            </ul>
          </div>

          {/* Assistant */}
          <div className="ml-auto w-[92%] rounded-2xl border border-border bg-white p-4 shadow-lifted sm:w-[84%]">
            <div className="flex justify-end">
              <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm text-primary-foreground">{h.mockAssistantQ}</p>
            </div>
            <div className="mt-2.5 flex items-start gap-2">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
                <MessageCircle className="size-3.5" />
              </span>
              <p className="rounded-2xl rounded-tl-md bg-secondary px-3.5 py-2 text-sm text-navy-900">{h.mockAssistantA}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SampleTag({ label }: { label: string }) {
  return <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{label}</span>;
}

/** Minimal Warsaw skyline: Palace of Culture and Science flanked by modern towers. */
function Skyline() {
  return (
    <svg viewBox="0 0 400 120" className="h-auto w-full text-navy-800/15" aria-hidden preserveAspectRatio="xMidYMax meet">
      <g fill="currentColor">
        <rect x="10" y="70" width="34" height="50" rx="2" />
        <rect x="50" y="52" width="26" height="68" rx="2" />
        <rect x="82" y="78" width="30" height="42" rx="2" />
        {/* Palace of Culture and Science */}
        <rect x="160" y="64" width="80" height="56" />
        <rect x="172" y="44" width="56" height="22" />
        <rect x="182" y="28" width="36" height="18" />
        <rect x="190" y="16" width="20" height="14" />
        <polygon points="196,16 204,16 200,0" />
        <rect x="140" y="84" width="22" height="36" />
        <rect x="238" y="84" width="22" height="36" />
        {/* Modern towers */}
        <polygon points="282,120 282,30 300,22 300,120" />
        <rect x="306" y="46" width="24" height="74" rx="2" />
        <polygon points="336,120 336,58 360,40 360,120" />
        <rect x="366" y="74" width="26" height="46" rx="2" />
      </g>
      <rect x="0" y="118" width="400" height="2" fill="currentColor" />
    </svg>
  );
}
