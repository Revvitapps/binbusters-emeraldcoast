"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, ChevronLeft, MapPin, MessageSquare, Minus, Phone, Plus } from "lucide-react";
import { brand, plans, priceFor, serviceZips, towns } from "@/content/site";
import { leadSummary, smsHref } from "@/lib/pipeline";
import { JobberForm } from "@/components/jobber-form";

type Step = 0 | 1 | 2 | 3;
const STEP_NAMES = ["Your area", "How often", "How many bins", "Book"];
// How each plan is worded on Jarrett's Jobber request form, so we can tell people which box to tick.
const JOBBER_PLAN_LABEL: Record<string, string> = { monthly: "Monthly", quarterly: "Quarterly", "one-time": "One time" };

export function BookFunnel({
  initialPlan,
  initialTown,
  startAtForm,
}: {
  initialPlan?: string;
  initialTown?: string;
  /** "Book now" buttons open the page straight on the Jobber form. */
  startAtForm?: boolean;
}) {
  const [step, setStep] = useState<Step>(startAtForm ? 3 : 0);
  const [zip, setZip] = useState("");
  const [town, setTown] = useState(initialTown ?? "");
  const [plan, setPlan] = useState(initialPlan && plans.some((p) => p.id === initialPlan) ? initialPlan : "monthly");
  const [bins, setBins] = useState(1);
  // True once they walked through the price steps, so the form step can repeat their choice.
  const [priced, setPriced] = useState(false);

  // Restore an unfinished request (and remember progress) on this device.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("bb.draft") || "null");
      if (saved && !initialPlan) {
        if (saved.zip) setZip(saved.zip);
        if (saved.town) setTown(saved.town);
        if (saved.plan) setPlan(saved.plan);
        if (saved.bins) setBins(saved.bins);
      }
    } catch {}
  }, [initialPlan]);
  useEffect(() => {
    try {
      localStorage.setItem("bb.draft", JSON.stringify({ zip, town, plan, bins }));
    } catch {}
  }, [zip, town, plan, bins]);

  const zipTowns = serviceZips[zip.trim()] ?? [];
  const zipKnown = zip.trim().length === 5 && zipTowns.length > 0;
  const zipUnknown = zip.trim().length === 5 && zipTowns.length === 0;
  useEffect(() => {
    if (zipKnown && !zipTowns.includes(town)) setTown(zipTowns[0]);
  }, [zipKnown, zipTowns, town]);

  const townName = towns.find((t) => t.slug === town)?.name;
  const planObj = plans.find((p) => p.id === plan)!;
  const price = priceFor(plan, bins);
  const scrollToTop = useCallback(
    () => requestAnimationFrame(() => document.getElementById("funnel")?.scrollIntoView({ behavior: "smooth", block: "start" })),
    [],
  );
  const go = (s: Step) => {
    setStep(s);
    scrollToTop();
  };

  return (
    <div id="funnel" className="funnel card">
      {(step < 3 || priced) && (
      <ol className="funnel-steps" aria-label="Progress">
        {STEP_NAMES.map((n, i) => (
          <li key={n} className={i < step ? "done" : i === step ? "now" : ""} aria-current={i === step ? "step" : undefined}>
            <span>{i < step ? <Check size={14} aria-hidden /> : i + 1}</span>
            {n}
          </li>
        ))}
      </ol>
      )}

      {step === 0 && (
        <section aria-labelledby="f0">
          <h2 id="f0">Where are your bins?</h2>
          <label className="field">
            <span>ZIP code</span>
            <input
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={5}
              value={zip}
              onChange={(e) => setZip(e.target.value.replace(/\D/g, ""))}
              placeholder="32548"
            />
          </label>
          {zipKnown && (
            <p className="ok" role="status">
              <MapPin size={18} aria-hidden /> Good news, we clean bins in {zipTowns.map((s) => towns.find((t) => t.slug === s)?.name).join(" and ")}.
            </p>
          )}
          {zipUnknown && (
            <p className="warn" role="status">
              That ZIP isn't on our regular routes, but we may still be able to come. Pick the closest town below or call{" "}
              <a href={`tel:${brand.phoneE164}`}>{brand.phone}</a>.
            </p>
          )}
          <label className="field">
            <span>Town</span>
            <select value={town} onChange={(e) => setTown(e.target.value)}>
              <option value="">Choose your town</option>
              {towns.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <div className="funnel-nav">
            <span />
            <button className="btn" disabled={!town} onClick={() => go(1)}>
              Next
            </button>
          </div>
          <div className="funnel-or" role="separator">
            <span>or</span>
          </div>
          <p className="muted funnel-skip">
            Know what you want already?{" "}
            <button type="button" className="linkish" onClick={() => go(3)} data-event="book_start">
              Skip straight to the booking form
            </button>
          </p>
        </section>
      )}

      {step === 1 && (
        <section aria-labelledby="f1">
          <h2 id="f1">How often should we clean?</h2>
          <div className="choices" role="radiogroup" aria-labelledby="f1">
            {plans.map((p) => (
              <button
                key={p.id}
                role="radio"
                aria-checked={plan === p.id}
                className={plan === p.id ? "choice on" : "choice"}
                onClick={() => setPlan(p.id)}
              >
                <span className="choice-top">
                  <strong>{p.name}</strong>
                  <span className="choice-price">
                    ${p.price} <small>{p.cadence}</small>
                  </span>
                </span>
                <span className="choice-body">{p.summary}</span>
                {p.popular && <span className="badge-inline">We recommend</span>}
              </button>
            ))}
          </div>
          <Nav back={() => go(0)} next={() => go(2)} />
        </section>
      )}

      {step === 2 && (
        <section aria-labelledby="f2">
          <h2 id="f2">How many bins?</h2>
          <p className="muted">Trash and recycling both count. The first bin is included, each extra is ${brand.extraBinPrice}.</p>
          <div className="stepper">
            <button aria-label="One fewer bin" onClick={() => setBins((b) => Math.max(1, b - 1))} disabled={bins <= 1}>
              <Minus aria-hidden />
            </button>
            <output aria-live="polite">
              {bins} bin{bins > 1 ? "s" : ""}
            </output>
            <button aria-label="One more bin" onClick={() => setBins((b) => Math.min(10, b + 1))}>
              <Plus aria-hidden />
            </button>
          </div>
          <PriceLine plan={planObj.name} cadence={planObj.cadence} price={price} bins={bins} town={townName} />
          <Nav
            back={() => go(1)}
            next={() => {
              setPriced(true);
              go(3);
            }}
          />
        </section>
      )}

      {step === 3 && (
        <section aria-labelledby="f3" className="done-step">
          <h2 id="f3">Book your first clean</h2>
          {priced && <PriceLine plan={planObj.name} cadence={planObj.cadence} price={price} bins={bins} town={townName} />}
          <p>
            Fill in this form and your request goes straight onto Jarrett&apos;s schedule.{" "}
            {priced ? (
              <>
                In the form, tick <strong>{JOBBER_PLAN_LABEL[plan] ?? planObj.name}</strong> and enter <strong>{bins}</strong> can
                {bins > 1 ? "s" : ""}.{" "}
              </>
            ) : (
              <>
                Monthly is ${plans[0].price}, every 12 weeks ${plans[1].price} and a one-time clean ${plans[2].price}, each with one can
                included and ${brand.extraBinPrice} per extra can.{" "}
              </>
            )}
            He&apos;ll confirm your first clean by text or email.
          </p>
          <JobberForm onScrollTop={scrollToTop} />
          <p className="muted small funnel-alt">Booking form not working for you? Text or call Jarrett instead.</p>
          <div className="row funnel-alt-row">
            <a
              className="btn btn-ghost"
              href={smsHref(
                brand.phoneE164,
                leadSummary(priced ? { source: "book", zip, town: townName, plan: planObj.name, bins, price } : { source: "book", zip, town: townName }),
              )}
              data-event="sms_click"
            >
              <MessageSquare size={18} aria-hidden /> Text my request
            </a>
            <a className="btn btn-ghost" href={`tel:${brand.phoneE164}`} data-event="call_click">
              <Phone size={18} aria-hidden /> Call {brand.phone}
            </a>
          </div>
          <div className="funnel-nav">
            <button type="button" className="btn btn-ghost" onClick={() => go(priced ? 2 : 0)}>
              <ChevronLeft size={18} aria-hidden /> {priced ? "Back" : "See prices first"}
            </button>
            <span />
          </div>
        </section>
      )}
    </div>
  );
}

function Nav({ back, next }: { back: () => void; next: () => void }) {
  return (
    <div className="funnel-nav">
      <button className="btn btn-ghost" onClick={back}>
        <ChevronLeft size={18} aria-hidden /> Back
      </button>
      <button className="btn" onClick={next}>
        Next
      </button>
    </div>
  );
}

function PriceLine({ plan, cadence, price, bins, town }: { plan: string; cadence: string; price: number; bins: number; town?: string }) {
  return (
    <div className="price-line" aria-live="polite">
      <div>
        <strong>{plan}</strong>
        <span>
          {bins} bin{bins > 1 ? "s" : ""}
          {town ? ` · ${town}` : ""}
        </span>
      </div>
      <p>
        <span>${price}</span> {cadence}
      </p>
    </div>
  );
}
