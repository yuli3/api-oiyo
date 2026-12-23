import test from "node:test";
import assert from "node:assert/strict";
import { calculateBiz } from "../src/modules/biz-strategy.mjs";

test("law intake: situation → topic, next questions and deadlines", () => {
  const r = calculateBiz("/v1/law/kr/intake", { situation: "회사에서 문자로 해고 통보를 받았어요", answers: { size: "5plus", dismissDate: "2026-10-30" }, today: "2026-11-16" });
  assert.equal(r.matched, true);
  assert.equal(r.topic.id, "labor-dismissal");
  assert.equal(r.nextQuestions[0].key, "written");
  assert.equal(r.deadlines.find((d) => d.id === "remedy").due, "2027-02-01");
  assert.equal(r.page, "https://tools.oiyo.net/ko/labor-law-guide/");
  assert.match(r.disclaimer, /대리/);
});

test("law intake: no match lists topics; bad answers are refused", () => {
  const r = calculateBiz("/v1/law/kr/intake", { situation: "zzz", domain: "court" });
  assert.equal(r.matched, false);
  assert.ok(r.topics.every((t) => t.domain === "court"));
  assert.throws(() => calculateBiz("/v1/law/kr/intake", { topic: "tax-fix", answers: { dueDate: { x: 1 } } }), (e) => e.problems.some((p) => p.startsWith("answers.dueDate")));
  assert.throws(() => calculateBiz("/v1/law/kr/intake", { topic: "nope" }), (e) => e.problems.some((p) => p.startsWith("topic")));
});

test("statutes and professional scope", () => {
  assert.equal(calculateBiz("/v1/law/kr/statutes", { query: "임차권등기" }).results[0].id, "hla-3-3");
  const s = calculateBiz("/v1/law/kr/professional-scope", { domain: "tax" });
  assert.equal(s.professions.length, 1);
  assert.equal(s.professions[0].act, "세무사법");
  assert.ok(s.professions[0].exclusive.some((x) => x.cite.article === "제20조 제3항"));
  assert.equal(calculateBiz("/v1/law/kr/professional-scope", {}).professions.length, 18);
  assert.equal(calculateBiz("/v1/law/kr/intake", { topic: "fin-loan-check", answers: { registered: "yes", fee: "yes" }, today: "2026-12-09" }).flags.some((f) => f.cite === "대부업법 제11조의2"), true);
  assert.match(calculateBiz("/v1/law/kr/professional-scope", { domain: "family" }).professions[0].page, /divorce-family-law-guide\/$/);
  const ins = calculateBiz("/v1/law/kr/professional-scope", { domain: "insurance" });
  assert.equal(ins.professions[0].act, "보험업법");
  assert.match(ins.professions[0].page, /insurance-law-guide\/$/);
  assert.equal(calculateBiz("/v1/law/kr/statutes", { query: "보험 청약철회 15일" }).results[0].id, "fcp-46");
  assert.equal(calculateBiz("/v1/law/kr/statutes", { query: "온라인 쇼핑 청약철회" }).results[0].id, "ecom-17");
  const cu = calculateBiz("/v1/law/kr/professional-scope", { domain: "customs" });
  assert.equal(cu.professions[0].act, "관세사법");
  assert.match(cu.professions[0].page, /customs-law-guide\/$/);
  assert.match(calculateBiz("/v1/law/kr/professional-scope", { domain: "realty" }).professions[0].page, /realty-brokerage-law-guide\/$/);
  const appr = calculateBiz("/v1/law/kr/intake", { topic: "appr-expropriation", answers: { decisionDate: "2026-11-10" }, today: "2026-11-17" });
  assert.equal(appr.deadlines[0].due, "2026-12-10");
  assert.equal(calculateBiz("/v1/law/kr/statutes", { query: "공지예외" }).results[0].id, "pa-30");
});

test("tax case file: new case, continue with receipts, reject a wrong file", () => {
  const path = "/v1/law/kr/tax-case";
  const first = calculateBiz(path, { topic: "tax-estate", title: "어머니 상속", answers: { kind: "inherit", eventDate: "2026-10-05", nope: 1 }, today: "2026-12-23" });
  assert.equal(first.case_file.format, "oiyo-tax-case/1");
  assert.deepEqual(first.dropped, ["nope"]);
  assert.ok(first.summary.deadlines.some((d) => d.due === "2027-04-30"));
  assert.ok(first.summary.missing.length > 0);
  const receipt = { format: "oiyo-receipt/1", kind: "ruling", tool: "get_nts_tax_ruling", madeOn: "2026-12-23", ruling: { docNo: "서면-2020-1", url: "https://taxlaw.nts.go.kr/x" }, changed: true };
  const next = calculateBiz(path, { case_file: { readMe: "x", case: first.case_file }, answers: { value: 1e9 }, receipts: [receipt, { format: "zzz" }], today: "2026-12-24" });
  assert.equal(next.case_file.id, first.case_file.id);
  assert.equal(next.case_file.title, "어머니 상속");
  assert.deepEqual(next.case_file.answers, { kind: "inherit", eventDate: "2026-10-05", value: 1e9 });
  assert.equal(next.case_file.receipts.length, 1);
  assert.deepEqual(next.summary.changedRulings, ["서면-2020-1"]);
  assert.equal(next.dropped.length, 1);
  assert.notEqual(calculateBiz(path, { topic: "tax-fix" }).case_file.id, calculateBiz(path, { topic: "tax-fix" }).case_file.id);
  assert.throws(() => calculateBiz(path, {}), (e) => e.problems[0].startsWith("topic"));
  assert.throws(() => calculateBiz(path, { case_file: { format: "x" } }), (e) => e.problems[0].startsWith("case_file"));
  assert.throws(() => calculateBiz(path, { topic: "labor-wages" }), (e) => e.problems[0].startsWith("topic"));
});

test("tax brief: silent days stay silent, alert days say what to pass on", () => {
  const path = "/v1/tax/kr/brief";
  const quiet = calculateBiz(path, { profile_code: "OB1-IG", today: "2027-01-19" });
  assert.equal(quiet.notify, false);
  assert.equal(quiet.message, "");
  assert.equal(quiet.nextAlertOn, "2027-01-22");
  const alert = calculateBiz(path, { profile_code: "ob1-ig", today: "2027-01-18" });
  assert.equal(alert.notify, true);
  assert.match(alert.message, /2027-01-25.*부가세/);
  assert.match(calculateBiz(path, { profile_code: "OB1-IG" }).today, /^\d{4}-\d{2}-\d{2}$/);
  assert.throws(() => calculateBiz(path, { profile_code: "OB1-IG-E-P32" }), (e) => /브리프 코드/.test(e.problems[0]));
  assert.throws(() => calculateBiz(path, { profile_code: "OB1-IG", today: "2027-01-01", since: "2027-01-02" }), (e) => /since/.test(e.problems[0]));
});
