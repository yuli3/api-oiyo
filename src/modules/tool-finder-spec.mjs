// Schema for the catalog finder (2026-11-24). Kept apart from tool-finder.mjs so tools-spec.mjs can
// spread it without an import cycle; the logic and its WHY live in tool-finder.mjs.

export const FINDER_TOOL_NAME = "find_oiyo_tools";
export const LIFE_THEMES_TOOL_NAME = "list_kr_life_themes";
export const PUBLIC_JOBS_TOOL_NAME = "get_kr_public_jobs_guide";

export const FINDER_TOOLS = [
  {
    type: "function",
    function: {
      name: FINDER_TOOL_NAME,
      description: "Finds which OIYO tool fits a question when the right one is unclear. Takes the user's question in their own words (Korean or English). Returns the best-matching OIYO tools with their input fields, the terms that matched, and an answerability verdict: 'likely', 'partial' (some parts of the question have no tool) or 'none' (OIYO has no tool for it). Searches tool names and descriptions only; no calculation.",
      parameters: {
        type: "object",
        properties: {
          question: { type: "string", maxLength: 500, description: "The user's question, e.g. '퇴직금이랑 실업급여 얼마나 받을 수 있어요?'" },
          limit: { type: "integer", minimum: 1, maximum: 10, description: "How many tools to return (default 5)" },
        },
        required: ["question"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: LIFE_THEMES_TOOL_NAME,
      description: "Lists OIYO's 7 Korean life themes (노후 대비, 청년 혜택, 연말정산, 내 집 마련, 이직·퇴사, 결혼·출산·육아, 공공 일자리) and recommends bundled web tools and MCP tools for broad life-planning questions. No calculation.",
      parameters: {
        type: "object",
        properties: {
          theme: {
            type: "string",
            enum: ["retirement", "youth-benefits", "year-end-tax", "housing-moving", "career-exit", "family-parenting", "public-jobs"],
            description: "Optional exact theme ID",
          },
          query: { type: "string", maxLength: 200, description: "Optional Korean or English concern, e.g. '노후 대비', '청년 지원금', '연말정산'" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: PUBLIC_JOBS_TOOL_NAME,
      description: "Returns the static JSON feed URLs (17 Korean regions, updated 4x/day), portal URL, and AI assistant search workflow for Korea public-sector job postings on tools.oiyo.net.",
      parameters: {
        type: "object",
        properties: {
          region: { type: "string", maxLength: 40, description: "Optional Korean region name or code (e.g. '서울', 'seoul', '경기', '전국')" },
          keyword: { type: "string", maxLength: 80, description: "Optional job keyword to focus the workflow (e.g. 'AI', '행정', '간호')" },
        },
      },
    },
  },
];

export const FINDER_ENDPOINTS = {
  [FINDER_TOOL_NAME]: { path: "/v1/catalog/find-tools", method: "POST" },
  [LIFE_THEMES_TOOL_NAME]: { path: "/v1/catalog/life-themes", method: "GET" },
  [PUBLIC_JOBS_TOOL_NAME]: { path: "/v1/catalog/public-jobs", method: "GET" },
};
