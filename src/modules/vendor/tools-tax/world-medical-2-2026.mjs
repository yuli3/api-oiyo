// GENERATED from tools-oiyo src/lib/world-medical-2-2026.ts by scripts/sync-tools-tax.mjs. Do not edit here.
// Medical cost caps, batch 2 (2026-12-25). AU Medicare Safety Nets, calendar year 2026.
// Source: MBS Online news "1 January 2026" (Department of Health, updated 28 Nov 2025).
export const MEDICAL2_AS_OF = "2026-12-25";
                                     
                                                               
const AU_CITE = "MBS Online, Medicare Safety Net thresholds from 1 January 2026";
export const AU_MSN_2026 = { original: 594.4, extendedGeneral: 2699.1, extendedConcession: 861.2 }         ;
const z = (v         ) => Math.max(0, Number(v) || 0);
const r2 = (v        ) => Math.round(v * 100) / 100;
const aud = (v        ) => `A$${v.toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** gapSoFar = schedule-fee gap counted for the Original safety net; outOfPocketSoFar = out-of-pocket counted for the Extended one. */
export function auMedicareSafetyNet(x                                                                                                ) {
  const gap = z(x.gapSoFar);
  const oop = z(x.outOfPocketSoFar);
  const emsn = x.concession ? AU_MSN_2026.extendedConcession : AU_MSN_2026.extendedGeneral;
  const omsnReached = gap >= AU_MSN_2026.original;
  const emsnReached = oop >= emsn;
  const next = z(x.nextOutOfPocket);
  // Above the EMSN threshold Medicare pays back 80 % of further out-of-pocket costs, up to item benefit caps (not computed).
  const above = Math.max(0, oop + next - Math.max(oop, emsn));
  const extraBack = r2(above * 0.8);
  const items          = [
    { tone: omsnReached ? "good" : "info", text: omsnReached ? `Original safety net reached (${aud(AU_MSN_2026.original)} of gap amounts): out-of-hospital services are paid at 100 % of the schedule fee for the rest of 2026.` : `Original safety net: ${aud(r2(AU_MSN_2026.original - gap))} of gap amounts to go (threshold ${aud(AU_MSN_2026.original)}, everyone in Medicare).`, cite: AU_CITE },
    { tone: emsnReached ? "good" : "info", text: emsnReached ? `Extended safety net reached (${aud(emsn)} of out-of-pocket costs): you get 80 % of further out-of-hospital out-of-pocket costs back, or the item's benefit cap.` : `Extended safety net: ${aud(r2(emsn - oop))} of out-of-pocket costs to go (threshold ${aud(emsn)}${x.concession ? ", concession card or Family Tax Benefit Part A" : ", general"}).`, cite: AU_CITE },
    ...(next > 0 ? [{ tone: "info"         , text: `Of a further ${aud(next)} out of pocket, about ${aud(extraBack)} would come back through the extended safety net (before item caps).`, cite: AU_CITE }] : []),
    { tone: "warn", text: "Thresholds are per calendar year and reset on 1 January. Families and couples register to combine their costs. In-hospital care, item benefit caps and the PBS safety net are not computed. 2027 thresholds were not yet published when checked.", cite: AU_CITE },
  ];
  return { asOf: MEDICAL2_AS_OF, year: 2026, thresholds: { original: AU_MSN_2026.original, extended: emsn }, omsnReached, emsnReached, originalRemaining: r2(Math.max(0, AU_MSN_2026.original - gap)), extendedRemaining: r2(Math.max(0, emsn - oop)), extraBack, items };
}
