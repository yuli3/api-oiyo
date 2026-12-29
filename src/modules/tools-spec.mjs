/**
 * OpenAPI & Agent Function Calling Tool Specification for api.oiyo.net
 * Standard tool schemas directly consumable by OpenAI, Anthropic, Gemini, and LangChain agents.
 */
import { BIZ_ENDPOINTS, BIZ_TOOLS } from "./biz-tools-spec.mjs";
import { FINDER_ENDPOINTS, FINDER_TOOLS } from "./tool-finder-spec.mjs";

export const TOOLS_SPEC = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  version: "1.141.1",
  service: "api.oiyo.net",
  description: "Deterministic B2A tool specifications for LLM agent function calling (OpenAI / Claude / Gemini / AutoGen compatible)",
  baseUrl: "https://api.oiyo.net",
  tools: [
    // 2026-11-24: catalog finder first, so a model that reads only the top of the list still finds it.
    ...FINDER_TOOLS,
    {
      type: "function",
      function: {
        name: "get_kr_minimum_wage",
        description: "Verified Korean minimum wage by year, effective dates and 8/209-hour examples. Not a 2027 net-salary calculator; uncollected insurance is unavailable.",
        parameters: { type: "object", properties: { year: { type: "integer", enum: [2026, 2027], description: "Korean applicable year; omission uses Asia/Seoul current year" } } },
      },
    },
    {
      type: "function",
      function: {
        name: "get_kr_holidays",
        description: "Get official South Korea public holidays, substitute holidays, and solar terms for a given year.",
        parameters: {
          type: "object",
          properties: {
            year: { type: "integer", description: "Calendar year (e.g. 2026)" },
          },
          required: ["year"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "check_kr_business_day",
        description: "Determines if a given date is a South Korea working business day or a public holiday/weekend.",
        parameters: {
          type: "object",
          properties: {
            date: { type: "string", description: "Date in YYYY-MM-DD format" },
          },
          required: ["date"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "get_zodiac_daily_fortune",
        description: "Today's fortune for a person's Korean zodiac animal (띠별 오늘의 운세): five scores 5-99 (overall, love, money, work, health), a short reading (opening, focus, advice, caution, keyword), lucky color/number/direction/time/item, today's ranking of the 12 animals, and a 2027 (정미년) note for that animal. Same engine as oiyo.net, so the same birth date and day always give the same answer; it changes at midnight. Entertainment based on traditional symbolism, not a prediction: say so when you relay it. Births on Jan 1 - Feb 3 use the previous year's animal (입춘).",
        parameters: {
          type: "object",
          properties: {
            birthDate: { type: "string", description: "Solar birth date, YYYY-MM-DD (1900-2100)" },
            date: { type: "string", description: "Day to read, YYYY-MM-DD. Defaults to today in Korea." },
            locale: { type: "string", enum: ["ko", "en", "ja", "zh", "fr", "es"], description: "Language of the reading. Default ko. The 2027 note is Korean only." },
          },
          required: ["birthDate"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_saju_astrology",
        description: "Computes Korean saju (사주팔자) Four Pillars and Five Elements (오행) distribution from a SOLAR (양력) birth date and KST time. Year pillar switches at 입춘 and month pillar at each 절입 (solar terms, ~4 min precision vs KASI); day pillar at midnight; no true-solar-time correction. Lunar input is rejected: convert to solar first. Returns calculation_basis so an LLM can state the method before interpreting.",
        parameters: {
          type: "object",
          properties: {
            year: { type: "integer", description: "Birth year" },
            month: { type: "integer", description: "Birth month (1-12)" },
            day: { type: "integer", description: "Birth day (1-31)" },
            hour: { type: "integer", description: "Birth hour (0-23, optional)" },
            minute: { type: "integer", description: "Birth minute (0-59, optional)" },
            isLunar: { type: "boolean", description: "Must be false or omitted. Lunar (음력) dates are not converted yet and return an error." },
            isLeapMonth: { type: "boolean", description: "Unused until lunar input is supported." },
          },
          required: ["year", "month", "day"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_unemployment_benefits",
        description: "Simulates statutory South Korean unemployment benefits (실업급여) duration, daily benefit rate, and total expected payout.",
        parameters: {
          type: "object",
          properties: {
            wage: { type: "number", description: "Pre-tax average monthly wage before dismissal in KRW" },
            age: { type: "string", enum: ["under", "over"], description: "Whether age is under 50 ('under') or 50 and older / disabled ('over')" },
            period: { type: "string", enum: ["p1", "p2", "p3", "p4", "p5"], description: "Insured period band: p1 = under 1 year, p2 = 1 to under 3 years, p3 = 3 to under 5 years, p4 = 5 to under 10 years, p5 = 10 years or more" },
            hours: { type: "number", description: "Daily contractual working hours (default 8)" },
          },
          required: ["wage", "age", "period"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_weekly_allowance",
        description: "Calculates statutory South Korean weekly holiday allowance (주휴수당) for part-time and hourly workers.",
        parameters: {
          type: "object",
          properties: {
            hourlyWage: { type: "number", description: "Hourly wage in KRW (minimum wage: 10,320 KRW in 2026, 10,700 KRW from 2027-01-01)" },
            date: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "Work or pay date YYYY-MM-DD; picks that year's minimum wage (2026 10,320 / 2027 10,700). Default: today in Korea" },
            hours: { type: "number", description: "Contractual working hours per week (must be >= 15 for allowance)" },
            tax: { type: "string", enum: ["none", "income33", "fourMajor"], description: "Tax deduction option" },
            employedWholeWeek: { type: "boolean", description: "Explicitly confirm employment through the entire applicable week" },
            completedScheduledDays: { type: "boolean", description: "Explicitly confirm attendance on all scheduled working days" },
          },
          required: ["hourlyWage", "hours"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_overtime_pay",
        description: "Calculates statutory overtime, night, and holiday allowances under Korean Labor Standards Act.",
        parameters: {
          type: "object",
          properties: {
            hourlyWage: { type: "number", description: "Base ordinary hourly wage in KRW" },
            date: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "Work or pay date YYYY-MM-DD; picks that year's minimum wage (2026 10,320 / 2027 10,700). Default: today in Korea" },
            overtimeHours: { type: "number", description: "Overtime hours exceeding 8h/day or 40h/week (1.5x)" },
            nightHours: { type: "number", description: "Night hours worked between 22:00 and 06:00 (additional 0.5x)" },
            holidayHours8orLess: { type: "number", description: "Holiday hours up to 8 hours (1.5x)" },
            holidayHoursOver8: { type: "number", description: "Holiday hours exceeding 8 hours (2.0x)" },
          },
          required: ["hourlyWage"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_net_salary",
        description: "Calculates net monthly take-home salary after the 4 major social insurances (2026 statutory rates) and the income tax from the NTS simplified withholding table (Income Tax Act Enforcement Decree Annex 2, 2026-02-27 revision, 100%, no child reduction) in South Korea.",
        parameters: {
          type: "object",
          properties: {
            salary: { type: "number", description: "Gross monthly or annual salary in KRW" },
            isAnnual: { type: "boolean", description: "True if salary parameter is annual base pay" },
            nonTaxable: { type: "number", description: "Monthly non-taxable amount (meal subsidy etc., default 200,000 KRW)" },
            dependents: { type: "integer", description: "Number of dependents including self (default 1)" },
            payMonth: { type: "string", pattern: "^\\d{4}-\\d{2}$", description: "Pay month YYYY-MM (default: this month in Korea). Picks the national pension rate (4.75% in 2026, 5.0% from 2027-01) and base bounds" },
          },
          required: ["salary"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_severance_pay",
        description: "South Korean statutory severance arithmetic. Unknown or mixed four-week hours return null eligibility and amount; all-period self-confirmation is required for an estimate.",
        parameters: {
          type: "object",
          properties: {
            weeklyHoursCondition: { type: "string", enum: ["all_at_least_15", "all_below_15", "mixed", "unknown"], description: "Whole service period four-week contractual hours, not hours in the last week" },
            startDate: { type: "string", description: "Enlistment/joining date in YYYY-MM-DD" },
            endDate: { type: "string", description: "Resignation/leaving date in YYYY-MM-DD" },
            threeMonthSalary: { type: "number", description: "Total gross base salary received during last 3 months in KRW" },
            annualBonus: { type: "number", description: "Annual bonus paid during previous year in KRW" },
            annualLeaveAllowance: { type: "number", description: "Annual unused leave cash-out allowance in KRW" },
          },
          required: ["startDate", "endDate", "threeMonthSalary"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_annual_leave",
        description: "Calculates statutory annual paid leave days (연차 휴가) and unused leave cash-out allowance by years of service.",
        parameters: {
          type: "object",
          properties: {
            yearsOfService: { type: "number", description: "Continuous service duration in completed years" },
            hourlyWage: { type: "number", description: "Base ordinary hourly wage in KRW" },
            date: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "Pay date YYYY-MM-DD; picks that year's minimum wage floor (2026 10,320 / 2027 10,700). Default: today in Korea" },
            dailyHours: { type: "number", description: "Daily regular working hours (default 8)" },
            unusedDays: { type: "number", description: "Number of unused leave days to cash out" },
          },
          required: ["yearsOfService"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_military_service",
        description: "Calculates South Korea mandatory military service duration, completion rate, remaining days, and rank promotion dates.",
        parameters: {
          type: "object",
          properties: {
            enlistmentDate: { type: "string", description: "Enlistment date in YYYY-MM-DD" },
            branch: { type: "string", enum: ["army", "marines", "navy", "airforce", "public"], description: "Military branch (default army 18m)" },
            currentDate: { type: "string", description: "Reference evaluation date (default today)" },
          },
          required: ["enlistmentDate"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_gas_bill",
        description: "Calculates South Korea residential city gas invoice amount based on cubic meters used and heating/cooking tariff.",
        parameters: {
          type: "object",
          properties: {
            usageM3: { type: "number", description: "Gas meter volume in cubic meters (m³)" },
            type: { type: "string", enum: ["heating", "cooking"], description: "Usage tariff type (default heating)" },
            calorific: { type: "number", description: "Optional regional average calorific value in MJ/m³ (default 42.8)" },
          },
          required: ["usageM3"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "convert_units",
        description: "Universal deterministic unit conversion for area (pyeong ↔ m², sqft, ha), length, mass, and temperature.",
        parameters: {
          type: "object",
          properties: {
            value: { type: "number", description: "Numeric quantity to convert" },
            from: { type: "string", description: "Source unit (e.g. 'pyeong', 'm2', 'sqft', 'kg', 'lb', 'c', 'f')" },
            to: { type: "string", description: "Target unit (e.g. 'm2', 'pyeong', 'ft', 'inch', 'lb', 'f', 'c')" },
          },
          required: ["value", "from", "to"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_cagr",
        description: "Calculates Compound Annual Growth Rate (CAGR, 연평균 복합 성장률), total ROI, and Rule of 72 milestone.",
        parameters: {
          type: "object",
          properties: {
            initialValue: { type: "number", description: "Initial investment or starting asset amount" },
            finalValue: { type: "number", description: "Final asset value or future valuation" },
            years: { type: "number", description: "Investment or operational time horizon in years" },
          },
          required: ["initialValue", "finalValue", "years"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_compound_interest",
        description: "Simulates compound interest growth with initial principal, annual yield, recurring monthly contributions, and annual balance trajectory.",
        parameters: {
          type: "object",
          properties: {
            principal: { type: "number", description: "Initial lump sum principal investment amount in KRW or local currency" },
            rate: { type: "number", description: "Annual return / interest rate in percent (e.g. 7 for 7%)" },
            years: { type: "number", minimum: 0, maximum: 100, description: "Investment duration in years (maximum 100)" },
            monthlyContribution: { type: "number", description: "Optional monthly recurring savings or investment amount" },
            compoundingFrequency: { type: "string", enum: ["monthly", "annually"], description: "Compounding cycle (default monthly)" },
          },
          required: ["principal", "rate", "years"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_health_insurance",
        description: "Calculates Korean regional insurance premiums and preliminary income/property flags only. dependentEligibility.isEligible is null: family support, spouse/sibling conditions, housing rental income and statutory exceptions require NHIS review.",
        parameters: {
          type: "object",
          properties: {
            businessIncome: { type: "number", description: "Annual business income (사업소득금액) in KRW" },
            financialIncome: { type: "number", description: "Annual financial income (이자/배당소득) in KRW" },
            otherIncome: { type: "number", description: "Other annual income (근로/연금 등) in KRW" },
            propertyTaxBase: { type: "number", description: "Property tax base (재산세 과세표준) in KRW" },
            hasBusinessRegistration: { type: "boolean", description: "Whether registered as a business owner" },
            relationship: { type: "string", enum: ["spouse", "lineal_ascendant", "lineal_descendant", "sibling", "unknown"], description: "Candidate's relationship to the employee (default unknown)" },
            isMarried: { type: "boolean", description: "Candidate is married (both spouses must meet the income test)" },
            spouseMeetsIncomeCriteria: { type: "boolean", description: "For a married candidate: spouse also meets the income test" },
            age: { type: "number", description: "Candidate age (sibling test: under 30 or 65+)" },
            siblingUnmarried: { type: "boolean", description: "Sibling is unmarried (divorced/widowed counts as unmarried)" },
            isDisabledOrMerit: { type: "boolean", description: "Registered disabled person, national merit or veteran-compensation wounded (business income up to 5M allowed regardless of registration)" },
            hasHousingRentalIncome: { type: "boolean", description: "Business income includes housing rental income (treated as registered even without registration)" },
          },
        },
      },
    },
    {
      type: "function",
      function: {
        name: "diagnose_hug_guarantee",
        description: "Diagnoses HUG Jeonse Deposit Return Guarantee eligibility (126% rule, 60% senior debt limit, 90% debt ratio limit) and calculates statutory guarantee fee.",
        parameters: {
          type: "object",
          properties: {
            officialPrice: { type: "number", description: "Publicly declared housing price (공시가격) in KRW" },
            jeonseDeposit: { type: "number", description: "Jeonse deposit amount (전세보증금) in KRW" },
            seniorDebt: { type: "number", description: "Senior lien / mortgage amount (선순위 채권액) in KRW" },
            propertyType: { type: "string", enum: ["apartment", "villa"], description: "Type of property" },
            discountType: { type: "string", enum: ["none", "youth", "newlywed", "multi-child"], description: "Statutory fee discount type" },
            termMonths: { type: "number", description: "Lease term in months (default 24)" },
          },
          required: ["officialPrice", "jeonseDeposit"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_capital_gains_tax",
        description: "Calculates South Korea Real Estate Capital Gains Tax with 1-home 1.2 billion KRW exemption, high-value house apportionment, and up to 80% special long-term holding deduction.",
        parameters: {
          type: "object",
          properties: {
            transferPrice: { type: "number", description: "Selling / transfer price in KRW" },
            acquisitionPrice: { type: "number", description: "Buying / acquisition price in KRW" },
            expenses: { type: "number", description: "Necessary capital expenses (brokerage, remodel, acquisition tax) in KRW" },
            houseType: { type: "string", enum: ["1home_exempt", "1home_non_exempt", "multi_general"], description: "Taxation category" },
            holdingYears: { type: "number", description: "Holding period in years" },
            residenceYears: { type: "number", description: "Actual residence period in years" },
          },
          required: ["transferPrice", "acquisitionPrice"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "compare_vat_tax",
        description: "Compares South Korea Value-Added Tax (VAT) between General Taxpayer (10% with full deduction/refund) and Simplified Taxpayer (15-40% value-added rate, 48M exemption, no refund).",
        parameters: {
          type: "object",
          properties: {
            revenue: { type: "number", description: "Annual gross revenue (공급대가, VAT-inclusive) in KRW" },
            purchase: { type: "number", description: "Annual gross purchases with tax invoices in KRW" },
            industryType: { type: "string", enum: ["food_retail", "manufacturing", "construction_logistics", "service", "real_estate_professional"], description: "Industry classification" },
          },
          required: ["revenue"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_inheritance_gift_tax",
        description: "Calculates South Korea 2026 statutory inheritance and gift tax, progressive tax brackets (10-50%), relationship deductions, and voluntary filing discount.",
        parameters: {
          type: "object",
          properties: {
            mode: { type: "string", enum: ["gift", "inheritance"], description: "Calculation mode" },
            assetValue: { type: "number", description: "Gross market value of assets in KRW" },
            debtValue: { type: "number", description: "Liabilities or debts assumed in KRW" },
            relationship: { type: "string", enum: ["spouse", "child_adult", "child_minor", "parent", "other_relative", "other"], description: "Beneficiary relationship" },
            marriageBirthDeduction: { type: "number", description: "Gift from lineal ascendant only: marriage/birth deduction to apply in KRW (lifetime max 100,000,000)" },
            hasSpouse: { type: "boolean", description: "Whether surviving spouse exists (inheritance mode only)" },
            spouseDeduction: { type: "number", description: "Inheritance mode: spouse deduction in KRW, clamped to 500,000,000-3,000,000,000 (default 500,000,000)" },
            isGenerationSkipping: { type: "boolean", description: "Generation skipping surcharge (30%; 40% when a minor receives over 2,000,000,000 KRW)" },
            isMinorRecipient: { type: "boolean", description: "Recipient is a minor (defaults to relationship child_minor)" },
            hasVoluntaryReporting: { type: "boolean", description: "3% voluntary filing tax credit" },
          },
          required: ["assetValue"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_loan_refinance",
        description: "Calculates loan refinancing savings, prepayment penalty fees with 3-year sliding taper, and break-even point in months.",
        parameters: {
          type: "object",
          properties: {
            loanBalance: { type: "number", description: "Remaining loan balance in KRW" },
            currentRate: { type: "number", description: "Existing loan annual interest rate in %" },
            newRate: { type: "number", description: "New loan annual interest rate in %" },
            penaltyRate: { type: "number", description: "Prepayment penalty rate in % from the loan contract (example default 1.2; actual rates vary by product)" },
            elapsedMonths: { type: "number", description: "Months elapsed since loan origination (0-36)" },
            incidentalCosts: { type: "number", description: "Incidental refinancing fees in KRW" },
          },
          required: ["loanBalance", "currentRate", "newRate"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_card_tax_deduction",
        description: "Calculates South Korea 2026 year-end card tax deduction, 25% threshold, credit (15%) vs check (30%) rates, and golden ratio strategy.",
        parameters: {
          type: "object",
          properties: {
            annualSalary: { type: "number", description: "Gross annual salary (비과세 제외) in KRW" },
            creditCardSpend: { type: "number", description: "Annual credit card spending in KRW" },
            checkCardSpend: { type: "number", description: "Annual check/debit card and cash receipt spending in KRW" },
            cultureSpend: { type: "number", description: "Book, performing arts, museum spending in KRW" },
            traditionalMarketSpend: { type: "number", description: "Traditional market spending in KRW (40%)" },
            publicTransitSpend: { type: "number", description: "Public transit spending in KRW (40%)" },
            children: { type: "number", description: "Number of child/grandchild dependents (2026 base limit rises by child count, 2+ capped)" },
          },
          required: ["annualSalary"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_kr_year_end_settlement",
        description: "South Korea 2026 귀속 year-end tax settlement (연말정산) for a resident wage earner: income deductions, card deduction, special deductions/credits vs the 130,000 KRW standard credit (picks the lower tax), refund or extra payment when withheld tax is given. Same formulas as tools.oiyo.net. Refuses unknown inputs and tax years other than 2026; returns statute basis and what is not covered. Estimate, not tax advice.",
        parameters: {
          type: "object",
          properties: {
            salary: { type: "number", minimum: 0, description: "Gross annual salary excluding non-taxable pay (총급여) in KRW" },
            persons: { type: "integer", minimum: 1, description: "Basic deduction persons including self (기본공제 인원, default 1)" },
            otherIncome: { type: "number", minimum: 0, description: "Other comprehensive income amount (사업·연금·기타소득금액) in KRW; turns this into a May filing approximation" },
            seniors: { type: "integer", minimum: 0, description: "Dependents aged 70+ (경로우대 추가공제 인원)" },
            disabledPersons: { type: "integer", minimum: 0, description: "Disabled dependents including self (장애인 추가공제 인원)" },
            womanHead: { type: "boolean", description: "부녀자 추가공제 (income 30M KRW or less)" },
            singleParent: { type: "boolean", description: "한부모 추가공제" },
            nationalPension: { type: "number", minimum: 0, description: "National pension contributions paid by the employee in KRW" },
            healthEmployment: { type: "number", minimum: 0, description: "Health, long-term care and employment insurance paid by the employee in KRW" },
            creditCardSpend: { type: "number", minimum: 0, description: "Credit card spending in KRW" },
            debitCardSpend: { type: "number", minimum: 0, description: "Debit card and cash receipt spending in KRW" },
            cultureSpend: { type: "number", minimum: 0, description: "Books, performances, museums, movies, sports facilities in KRW" },
            traditionalMarketSpend: { type: "number", minimum: 0, description: "Traditional market spending in KRW" },
            publicTransitSpend: { type: "number", minimum: 0, description: "Public transit spending in KRW" },
            cardChildren: { type: "integer", minimum: 0, description: "Children counted for the raised card deduction limit" },
            creditChildren: { type: "integer", minimum: 0, description: "Children eligible for the child tax credit (자녀세액공제)" },
            birthOrder: { type: "integer", minimum: 0, description: "Birth/adoption this year: 1 for first child, 2 second, 3 third or later; 0 none" },
            leaseLoanRepaid: { type: "number", minimum: 0, description: "Jeonse loan principal and interest repaid (주택임차차입금) in KRW" },
            housingSubscriptionPaid: { type: "number", minimum: 0, description: "Housing subscription savings paid (주택청약종합저축) in KRW" },
            insurancePremium: { type: "number", minimum: 0, description: "Protection-type insurance premiums (보장성 보험료) in KRW" },
            medical: { type: "number", minimum: 0, description: "Medical expenses for general dependents in KRW (7M cap)" },
            medicalSpecific: { type: "number", minimum: 0, description: "Medical expenses for self, 65+, disabled, or children 6 or under in KRW (no cap)" },
            education: { type: "number", minimum: 0, description: "Eligible dependent education expenses after per-person caps in KRW" },
            educationSelf: { type: "number", minimum: 0, description: "Own education expenses in KRW" },
            donation: { type: "number", minimum: 0, description: "Designated (non-religious) donations in KRW" },
            religiousDonation: { type: "number", minimum: 0, description: "Religious donations in KRW" },
            politicalDonation: { type: "number", minimum: 0, description: "Political donations in KRW" },
            hometownDonation: { type: "number", minimum: 0, description: "Hometown love donations (고향사랑기부금) in KRW" },
            pensionSavings: { type: "number", minimum: 0, description: "Pension savings account contributions (연금저축) in KRW" },
            irp: { type: "number", minimum: 0, description: "IRP / DC personal contributions in KRW" },
            isaTransfer: { type: "number", minimum: 0, description: "Matured ISA amount moved to a pension account this year in KRW" },
            rent: { type: "number", minimum: 0, description: "Monthly rent paid for the year in KRW" },
            rentEligible: { type: "boolean", description: "User confirmed the statutory rent credit requirements (homeless household head etc.)" },
            marriage: { type: "boolean", description: "Marriage registered 2024-2026 and the one-time marriage credit not yet used" },
            youthSme: { type: "boolean", description: "Eligible for the SME youth employment income tax reduction" },
            withheld: { type: "number", minimum: 0, description: "Income tax withheld during the year (excluding local tax) in KRW; enables refund calculation" },
            taxYear: { type: "integer", enum: [2026], description: "Tax year (귀속연도). Only 2026 is supported" },
          },
          required: ["salary"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_kr_freelancer_income_tax",
        description: "South Korea freelancer (3.3% withholding, 사업소득) May comprehensive income tax estimate: simple expense rate 940909 (64.1%, 49.7% above 40M KRW) or a given expense ratio, compared with the tax already withheld to show refund or extra payment. Same formulas as tools.oiyo.net. Tax years 2025 and 2026 only; refuses unknown inputs.",
        parameters: {
          type: "object",
          properties: {
            revenue: { type: "number", minimum: 0, description: "Annual gross freelance revenue before 3.3% withholding in KRW" },
            expenseRate: { type: "number", minimum: 0, maximum: 1, description: "Expense ratio between 0 and 1 (e.g. 0.3). Omit to use the 940909 simple expense rate" },
            people: { type: "integer", minimum: 1, description: "Basic deduction persons including self (default 1)" },
            pensionPremium: { type: "number", minimum: 0, description: "National pension contributions paid in KRW" },
            taxYear: { type: "integer", enum: [2025, 2026], description: "Tax year (귀속연도), default 2026" },
          },
          required: ["revenue"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_kr_acquisition_tax",
        description: "South Korea 2026 housing acquisition tax (주택 취득세) with local education tax and rural special tax: 1-3% standard rate (6-900M KRW sliding formula) or 8%/12% multi-home surcharge. Same formulas as tools.oiyo.net. Returns statute basis; does not judge house counts or first-home relief.",
        parameters: {
          type: "object",
          properties: {
            price: { type: "number", minimum: 0, description: "Purchase price in KRW" },
            houses: { type: "integer", enum: [1, 2, 3, 4], description: "Household houses including this one (4 = four or more), default 1" },
            regulated: { type: "boolean", description: "The house is in an adjustment target area (조정대상지역)" },
            temporaryTwo: { type: "boolean", description: "Temporary two-home case: the previous home will be sold within the deadline" },
            over85: { type: "boolean", description: "Exclusive area over 85 square meters (rural special tax applies)" },
            taxYear: { type: "integer", enum: [2026], description: "Only 2026 is supported" },
          },
          required: ["price"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_kr_property_tax",
        description: "South Korea 2026 housing property tax (주택 재산세) from the official price: fair market value ratio (43-45% for one-home households, 60% otherwise), one-home special rate up to 900M KRW, urban area tax and local education tax. Same formulas as tools.oiyo.net. Excludes comprehensive real estate holding tax and the burden cap.",
        parameters: {
          type: "object",
          properties: {
            officialPrice: { type: "number", minimum: 0, description: "Official housing price (공시가격) in KRW" },
            oneHouse: { type: "boolean", description: "One house per household (1세대1주택), default true" },
            urbanArea: { type: "boolean", description: "Inside an urban planning area (도시지역분 0.14%), default true" },
            taxYear: { type: "integer", enum: [2026], description: "Only 2026 is supported" },
          },
          required: ["officialPrice"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "value_kr_unlisted_shares",
        description: "South Korea unlisted share valuation for inheritance/gift tax (상증법 보충적 평가): 3-year weighted (3:2:1) net income value at 10% capitalization and net asset value, blended 3:2 (2:3 when real estate ≥ 50% of assets, net asset value only at ≥ 80% or 시행령 제54조 ④ cases), floored at 80% of net asset value, plus the 20% largest-shareholder premium unless exempt (SMEs, mid-sized firms under 500B KRW revenue). Same formulas as tools.oiyo.net. Inputs are the user's figures; returns statute basis and what is not covered.",
        parameters: {
          type: "object",
          properties: {
            sharesOutstanding: { type: "integer", minimum: 1, description: "Issued shares excluding treasury shares" },
            netIncome1: { type: "number", description: "Net income (순손익액) of the latest fiscal year before the valuation date, whole company, KRW; may be negative" },
            netIncome2: { type: "number", description: "Net income two years before, KRW" },
            netIncome3: { type: "number", description: "Net income three years before, KRW" },
            netAssets: { type: "number", description: "Net asset value at the valuation date under 상증법 market values (assets − liabilities), KRW" },
            goodwill: { type: "number", minimum: 0, description: "Goodwill value to add (시행령 제59조 ②), KRW; default 0" },
            realEstateRatio: { type: "number", minimum: 0, maximum: 1, description: "Real estate and real-estate rights share of total assets, 0-1" },
            netAssetOnlyReason: { type: "boolean", description: "A 시행령 제54조 ④ case applies (under 3 years of business, closure/liquidation, shares ≥ 80% of assets, etc.)" },
            heldShares: { type: "integer", minimum: 0, description: "Shares being valued (held by the person)" },
            isMajorityHolder: { type: "boolean", description: "The holder is a largest shareholder (최대주주 등)" },
            premiumExempt: { type: "boolean", description: "Premium exemption applies (SME, mid-sized firm under 500B KRW 3-year average revenue, 3 straight loss years, etc.). Default true" },
          },
          required: ["sharesOutstanding", "netIncome1", "netIncome2", "netIncome3", "netAssets", "heldShares"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_kr_family_business_deduction",
        description: "South Korea family business inheritance deduction (가업상속공제, 상증법 제18조의2) and inheritance tax with vs without it: cap 30B/40B/60B KRW for 10/20/30+ years of operation, qualifying value = share value × (1 − non-business asset ratio), plus lump-sum 500M, spouse and financial asset deductions and the 3% filing credit. Same formulas as tools.oiyo.net. Does not judge eligibility requirements or post-management; the 2026-08 reform proposal is not applied.",
        parameters: {
          type: "object",
          properties: {
            businessValue: { type: "number", minimum: 0, description: "Value of the family business shares (or sole-proprietor business assets), KRW" },
            unrelatedAssetRatio: { type: "number", minimum: 0, maximum: 1, description: "Non-business assets ÷ total assets of the company, 0-1 (0 for a sole proprietorship)" },
            years: { type: "integer", minimum: 0, description: "Years the deceased operated the business" },
            size: { type: "string", enum: ["sme", "midsize", "ineligible"], description: "sme, midsize (3-year average revenue under 500B KRW) or ineligible" },
            otherEstate: { type: "number", minimum: 0, description: "Other inherited property outside the business, KRW" },
            netFinancial: { type: "number", minimum: 0, description: "Net financial assets among the other property, KRW" },
            debts: { type: "number", minimum: 0, description: "Debts of the deceased, KRW" },
            funeralSpent: { type: "number", minimum: 0, description: "Funeral costs, KRW (5M-10M deduction)" },
            hasSpouse: { type: "boolean", description: "A surviving spouse inherits" },
            spouseInherited: { type: "number", minimum: 0, description: "Amount the spouse actually inherits, KRW" },
          },
          required: ["businessValue", "years", "size"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_kr_incorporation_conversion",
        description: "South Korea sole proprietor to corporation conversion (개인사업자 법인전환): minimum capital (net asset value at market), capital gains tax deferred by 조특법 제32조 이월과세 on business real estate, and the 50% acquisition tax relief (지특법 제57조의2 ④, through 2027-12-31, not for real estate rental) net of the 20% rural special tax. Same formulas as tools.oiyo.net. Houses are excluded from the deferral.",
        parameters: {
          type: "object",
          properties: {
            business: { type: "string", enum: ["general", "realEstateRental", "consumptionService"], description: "Business type; consumption services (lodging, bars) get no deferral or relief" },
            realEstateMarket: { type: "number", minimum: 0, description: "Market value of business real estate (not houses), KRW" },
            realEstateCost: { type: "number", minimum: 0, description: "Acquisition cost plus necessary expenses of that real estate, KRW" },
            holdYears: { type: "number", minimum: 0, description: "Years held" },
            otherAssets: { type: "number", minimum: 0, description: "Other business assets at market value, KRW" },
            liabilities: { type: "number", minimum: 0, description: "Business liabilities including provisions, KRW" },
            acquisitionBase: { type: "number", minimum: 0, description: "Acquisition tax base if different from market value, KRW; 0 uses market value" },
          },
          required: ["realEstateMarket", "realEstateCost", "holdYears"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "calculate_dcf_valuation",
        description: "Discounted cash flow (DCF) enterprise and equity valuation: 3-10 year FCFF forecast with growth fading to the terminal rate, Gordon terminal value, optional mid-year convention, WACC given directly or built with CAPM, plus a WACC × terminal growth sensitivity table. Ratios are decimals (0.1 = 10%). Same engine as tools.oiyo.net.",
        parameters: {
          type: "object",
          properties: {
            revenue0: { type: "number", minimum: 0, description: "Last fiscal year revenue" },
            growth: { type: "number", minimum: -1, maximum: 1, description: "Year-1 revenue growth (e.g. 0.1)" },
            ebitMargin: { type: "number", minimum: -1, maximum: 1, description: "EBIT margin" },
            taxRate: { type: "number", minimum: 0, maximum: 1, description: "Effective tax rate incl. local tax, default 0.22" },
            daRatio: { type: "number", minimum: 0, maximum: 1, description: "Depreciation and amortization ÷ revenue" },
            capexRatio: { type: "number", minimum: 0, maximum: 1, description: "Capital expenditure ÷ revenue" },
            nwcRatio: { type: "number", minimum: -1, maximum: 1, description: "Net working capital increase ÷ revenue increase" },
            wacc: { type: "number", minimum: 0, maximum: 1, description: "WACC; omit to build it from the CAPM inputs" },
            riskFree: { type: "number", minimum: 0, maximum: 1, description: "Risk-free rate for CAPM" },
            beta: { type: "number", minimum: 0, description: "Levered beta for CAPM" },
            marketPremium: { type: "number", minimum: 0, maximum: 1, description: "Market risk premium" },
            sizePremium: { type: "number", minimum: 0, maximum: 1, description: "Size / private company premium, default 0" },
            preTaxCostOfDebt: { type: "number", minimum: 0, maximum: 1, description: "Pre-tax cost of debt" },
            debtWeight: { type: "number", minimum: 0, maximum: 1, description: "Debt weight D/(D+E)" },
            terminalGrowth: { type: "number", minimum: -1, maximum: 1, description: "Perpetual growth rate, below WACC" },
            netDebt: { type: "number", description: "Net debt (debt − cash); negative for net cash" },
            shares: { type: "integer", minimum: 1, description: "Shares outstanding" },
            years: { type: "integer", enum: [3, 4, 5, 6, 7, 8, 9, 10], description: "Forecast years, default 5" },
            midYear: { type: "boolean", description: "Use the mid-year discounting convention" },
          },
          required: ["revenue0", "growth", "ebitMargin", "terminalGrowth", "shares"],
        },
      },
    },
    // 2026-11-15: 경영 도구(의사결정 트리·일정·SWOT·BCG·포지셔닝·단위경제·우선순위·세무 일정)
    ...BIZ_TOOLS,
  ],
};

// 2026-10-25: routing metadata accompanies the schema SSOT; MCP never guesses paths.
export const TOOL_ENDPOINTS = Object.freeze({
  get_kr_holidays: { path: "/v1/kr/calendar/holidays" },
  check_kr_business_day: { path: "/v1/kr/calendar/is-business-day" },
  calculate_saju_astrology: { path: "/v1/astrology/saju/calculate", method: "POST" },
  get_zodiac_daily_fortune: { path: "/v1/astrology/zodiac/today" },
  calculate_unemployment_benefits: { path: "/v1/labor/kr/unemployment-benefits" },
  calculate_weekly_allowance: { path: "/v1/labor/kr/weekly-allowance" },
  calculate_overtime_pay: { path: "/v1/labor/kr/overtime-pay" },
  calculate_net_salary: { path: "/v1/labor/kr/net-salary" },
  calculate_severance_pay: { path: "/v1/labor/kr/severance-pay" },
  calculate_annual_leave: { path: "/v1/labor/kr/annual-leave" },
  calculate_military_service: { path: "/v1/military/kr/service-calculator" },
  calculate_gas_bill: { path: "/v1/energy/kr/gas-bill" },
  convert_units: { path: "/v1/math/units/convert" },
  calculate_cagr: { path: "/v1/finance/cagr" },
  calculate_compound_interest: { path: "/v1/finance/compound-interest" },
  calculate_health_insurance: { path: "/v1/insurance/health" },
  diagnose_hug_guarantee: { path: "/v1/real-estate/hug-guarantee" },
  calculate_capital_gains_tax: { path: "/v1/tax/capital-gains" },
  compare_vat_tax: { path: "/v1/tax/vat-comparison" },
  calculate_inheritance_gift_tax: { path: "/v1/tax/inheritance-gift" },
  calculate_loan_refinance: { path: "/v1/finance/loan-refinance" },
  calculate_card_tax_deduction: { path: "/v1/tax/card-deduction" },
  get_kr_minimum_wage: { path: "/v1/labor/kr/minimum-wage" },
  calculate_kr_year_end_settlement: { path: "/v1/tax/kr/year-end-settlement", method: "POST" },
  calculate_kr_freelancer_income_tax: { path: "/v1/tax/kr/freelancer-income-tax" },
  calculate_kr_acquisition_tax: { path: "/v1/tax/kr/acquisition-tax" },
  calculate_kr_property_tax: { path: "/v1/tax/kr/property-tax" },
  value_kr_unlisted_shares: { path: "/v1/tax/kr/unlisted-share-valuation", method: "POST" },
  calculate_kr_family_business_deduction: { path: "/v1/tax/kr/family-business-inheritance", method: "POST" },
  calculate_kr_incorporation_conversion: { path: "/v1/tax/kr/incorporation-conversion", method: "POST" },
  calculate_dcf_valuation: { path: "/v1/finance/dcf-valuation", method: "POST" },
  ...BIZ_ENDPOINTS,
  ...FINDER_ENDPOINTS,
});
