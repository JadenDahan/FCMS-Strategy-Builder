"use strict";
/* ════════════════════════════════════════════════════════════════════════
   FCMS STRATEGY ALLOCATION BUILDER — engine + one-question wizard
   Follows "FCMS Strategy Allocation Builder Settings" (Front End / Back End / Product).
   ════════════════════════════════════════════════════════════════════════ */

/* ─── BASE INFORMATION (Back End rows 2-28) ─── */
const SETTINGS = {
  // Account-value minimums per series (Back End rows 2-18)
  seriesMinimum:{
    "Absolute Return Strategy":5000, "Real Assets Strategy":5000,
    "Global Allocation Series":10000, "Protected Growth Series":10000,
    "Institutional Equity Series":50000, "Managed Risk Series":10000,
    "Tactical Allocation Series":10000, "Core Series":0, "Core ETF Series":10000,
    "Sustainable Investing Series":0, "Tax-Aware Series":10000, "Accumulation Series":5000,
    "Multi-Asset Income Series":5000, "Growth & Income Series":5000, "Real Income Series":50000,
  },
  customPortfolioMinimum:50000,          // row 18
  esgPreciseFpMinimum:250000,            // Front End row 57: Q8 = ESG/Sustainable AND Acc_Val >= 250,000 → Precise FP
  alternativesMinimum:5000, dynamicMinimum:10000, dynamicStockMinimum:50000,
  maxRiskDeviation:15, realAssetsMinNitrogen:60, absoluteReturnMaxNitrogen:59,
  preciseFpUrl:"https://app.precisefp.com/w/cdk2zn",
};
/* Map a resolved strategy name → its series account minimum (rows 2-18) */
function seriesMinOf(name){
  const n=canon(name);
  if(/^Alternative Real Assets/.test(n))        return SETTINGS.seriesMinimum["Real Assets Strategy"];      // 5k
  if(/^Alternative Absolute Return/.test(n))    return SETTINGS.seriesMinimum["Absolute Return Strategy"];  // 5k
  if(/^Dynamic Inst/.test(n))                   return SETTINGS.seriesMinimum["Institutional Equity Series"]; // 50k
  if(/Global (Conservative|Focused|Growth|Moderate|Equity)/.test(n)) return SETTINGS.seriesMinimum["Global Allocation Series"]; // 10k
  if(/Protected Growth/.test(n))                return SETTINGS.seriesMinimum["Protected Growth Series"];   // 10k
  if(/Managed Risk/.test(n))                    return SETTINGS.seriesMinimum["Managed Risk Series"];       // 10k
  if(/Tactical/.test(n))                        return SETTINGS.seriesMinimum["Tactical Allocation Series"];// 10k
  if(/Real Income/.test(n))                     return SETTINGS.seriesMinimum["Real Income Series"];        // 50k
  if(/Income$/.test(n)||/Multi-Asset Income/.test(n)) return SETTINGS.seriesMinimum["Multi-Asset Income Series"]; // 5k
  if(/Accumulation/.test(n))                    return SETTINGS.seriesMinimum["Accumulation Series"];       // 5k
  if(/Growth & Income/.test(n))                 return SETTINGS.seriesMinimum["Growth & Income Series"];    // 5k
  if(/Sustainable/.test(n))                     return SETTINGS.seriesMinimum["Sustainable Investing Series"]; // 0
  if(/Tax-Aware/.test(n))                       return SETTINGS.seriesMinimum["Tax-Aware Series"];          // 10k
  if(/ETF$/.test(n)||/US Core ETF/.test(n))     return SETTINGS.seriesMinimum["Core ETF Series"];           // 10k
  if(/^Foundation/.test(n))                     return SETTINGS.seriesMinimum["Core Series"];               // 0 (mutual-fund Core)
  return 0;
}

/* ─── RISK LABEL → SCORE (Back End rows 29-33) ─── */
function riskLabelToScore(level, objective){
  if(level==="High") return 75;
  if(level==="Moderate Plus") return 65;
  if(level==="Moderate") return 55;
  if(level==="Low") return objective==="Capital Preservation" ? 20 : 40; // Cap-Pres + Low → 20
  return null;
}

/* ─── ALLOWED SCORE / LEVEL BANDS BY OBJECTIVE (Front End rows 40-46) ─── */
function objBand(obj, intent, realPct){
  switch(obj){
    case "Aggressive Growth": return {min:70, max:90, levels:["High"]};
    case "Growth":            return {min:60, max:80, levels:["High","Moderate Plus","Moderate"]};
    case "Growth & Income":   return {min:40, max:75, levels:["Moderate Plus","Moderate","Low"]};
    case "Income":
      if(intent==="Total Return"){                                        // Real Income 4% / 5% / 6%
        if(realPct===0.06) return {min:50, max:80, levels:["Moderate Plus","Moderate"]};
        if(realPct===0.05) return {min:45, max:75, levels:["Moderate Plus","Moderate"]};
        return {min:40, max:70, levels:["Moderate Plus","Moderate"]};
      }
      return {min:25, max:65, levels:["Moderate","Low"]};                 // Current Yield
    case "Capital Preservation": return {min:0, max:25, levels:["Low"]};
  }
  return {min:0, max:100, levels:["High","Moderate Plus","Moderate","Low"]};
}

/* ─── PRODUCT: risk scores ─── */
const STRATEGY_SCORE = {
  "Alternative Absolute Return":30,"Liberty Aggressive Accumulation":80,"Liberty Growth Accumulation":70,
  "Liberty Risk Mitigated Accumulation":60,"Cash Model":null,"Foundation Aggressive ETF":80,
  "Foundation Balanced ETF":50,"Foundation Conservative ETF":40,"Foundation Defensive ETF":30,
  "Foundation Growth ETF":70,"Foundation Moderate Growth ETF":60,"Foundation US Core ETF":80,
  "Foundation Aggressive":80,"Foundation Balanced":50,"Foundation Conservative":40,"Foundation Defensive":30,
  "Foundation Growth":70,"Foundation Moderate Growth":60,"Dynamic Global Conservative ETF":50,
  "Dynamic Global Equity Allocation ETF":85,"Dynamic Global Growth ETF":75,"Dynamic Global Moderate ETF":65,
  "Liberty Balanced Growth & Income":50,"Liberty Moderate Growth & Income":60,"Liberty Risk Mitigated Growth & Income":50,
  "Dynamic Inst Global Value Dividend":75,"Dynamic Inst U.S. Core Dividend":75,
  "Dynamic Inst U.S. Growth Equity":85,"Dynamic Managed Risk Conservative Growth":45,
  "Dynamic Managed Risk Growth":60,"Dynamic Managed Risk Moderate Growth":52,"Liberty Aggressive Income":40,
  "Liberty Conservative Income":30,"Liberty Moderate Income":35,"Liberty Short Term Income":15,
  "Dynamic Global Protected Growth Moderate":50,"Dynamic US Protected Growth":60,"Dynamic US Protected Growth Conservative":40,
  "Dynamic US Protected Growth Moderate":45,"Alternative Real Assets":75,"Liberty Real Income 4%":50,
  "Liberty Real Income 5%":55,"Liberty Real Income 6%":60,"Foundation Sustainable Aggressive":80,
  "Foundation Sustainable Balanced":50,"Foundation Sustainable Conservative":40,"Foundation Sustainable Growth":70,
  "Foundation Sustainable Moderate Growth":60,"Dynamic Tactical Allocation ETF":55,"Dynamic Tactical Fixed Income ETF":40,
  "Dynamic Tactical U.S. Sector Equity ETF":75,"Dynamic Tactical US Sec Equity Stop Loss":65,"Foundation Tax-Aware Aggressive":80,
  "Foundation Tax-Aware Balanced":50,"Foundation Tax-Aware Conservative":40,"Foundation Tax-Aware Defensive":30,
  "Foundation Tax-Aware Growth":70,"Foundation Tax-Aware Moderate Growth":60,
};

/* ─── PRODUCT: descriptions (full fact-sheet copy, verbatim from the Product sheet; obvious typos corrected) ─── */
const STRATEGY_DESC = {
  "Alternative Absolute Return":"Alternative Absolute Return seeks to generate consistent returns and limit downside risk through diversified exposure to non-traditional investments, such as hedged equity, event-driven/arbitrage, global macro, and opportunistic credit. These alternative strategies have historically demonstrated reduced correlation to equity and fixed income markets.",
  "Liberty Aggressive Accumulation":"Liberty Aggressive Accumulation is designed for investors in the accumulation phase of financial planning who seek long-term growth and appreciation potential. The portfolio is comprised of a core allocation providing broadly diversified exposure to global equity markets and a satellite allocation to a selection of high-conviction, actively managed equity funds.",
  "Liberty Growth Accumulation":"Liberty Growth Accumulation is designed for investors in the accumulation phase of financial planning who seek long-term growth and appreciation potential. The portfolio is comprised of a core allocation providing broadly diversified exposure to global equity and fixed income markets and a satellite allocation to a selection of high-conviction, actively managed equity funds.",
  "Liberty Risk Mitigated Accumulation":"Liberty Risk Mitigated Accumulation is designed for investors in the accumulation phase of financial planning who seek long-term, risk-mitigated growth and appreciation potential. The portfolio is comprised of a core allocation providing broadly diversified exposure to global equity and fixed income markets and a satellite allocation to a selection of risk-mitigated equity funds.",
  "Cash Model":"Cash.",
  "Foundation Aggressive ETF":"The Foundation Aggressive ETF strategy seeks to maximize long-term growth and appreciation potential through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles and is invested in exchange traded funds.",
  "Foundation Balanced ETF":"The Foundation Balanced ETF strategy seeks to balance long-term growth potential and current income through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles and is invested in exchange traded funds.",
  "Foundation Conservative ETF":"The Foundation Conservative ETF strategy seeks consistent current income and limited long-term growth potential through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles and is invested in exchange traded funds.",
  "Foundation Defensive ETF":"The Foundation Defensive ETF strategy seeks consistent current income without consideration for long-term growth potential through investments in fixed income assets. The strategy is diversified across government, corporate, securitized, and cash-like income-producing investments and is invested in both active and passive exchange traded funds.",
  "Foundation Growth ETF":"The Foundation Growth ETF strategy seeks long-term growth and appreciation potential through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles and is invested in exchange traded funds.",
  "Foundation Moderate Growth ETF":"The Foundation Moderate Growth ETF strategy seeks moderate long-term growth potential and current income through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles and is invested in exchange traded funds.",
  "Foundation US Core ETF":"The Foundation U.S. Core Equity ETF strategy seeks to maximize long-term growth and appreciation potential through a U.S.-centric strategic asset allocation process. The strategy is diversified across sectors, size, and investment styles and is invested in exchange traded funds.",
  "Foundation Aggressive":"The Foundation Aggressive strategy seeks to maximize long-term growth and appreciation potential through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles and is invested in a combination of active and passive mutual funds.",
  "Foundation Balanced":"The Foundation Balanced strategy seeks to balance long-term growth potential and current income through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles and is invested in a combination of active and passive mutual funds.",
  "Foundation Conservative":"The Foundation Conservative strategy seeks consistent current income and limited long-term growth potential through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles and is invested in a combination of active and passive mutual funds.",
  "Foundation Defensive":"The Foundation Defensive strategy seeks consistent current income without consideration for long-term growth potential through investments in fixed income assets. The strategy is diversified across government, corporate, securitized, and cash-like income-producing investments and is allocated to a combination of active and passive mutual funds.",
  "Foundation Growth":"The Foundation Growth strategy seeks long-term growth and appreciation potential through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles and is invested in a combination of active and passive mutual funds.",
  "Foundation Moderate Growth":"The Foundation Moderate Growth strategy seeks moderate long-term growth potential and current income through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles and is invested in a combination of active and passive mutual funds.",
  "Dynamic Global Conservative ETF":"The Dynamic Global Conservative Allocation strategy seeks current income and modest long-term growth potential through an active, global asset allocation process that dynamically invests in exchange traded funds across asset classes, geographies, and investment styles.",
  "Dynamic Global Equity Allocation ETF":"The Dynamic Global Equity Allocation strategy seeks to maximize long-term growth potential through an active, global asset allocation process that dynamically invests in exchange traded funds across asset classes, geographies, and investment styles.",
  "Dynamic Global Growth ETF":"The Dynamic Global Growth Allocation strategy seeks long-term growth potential through an active, global asset allocation process that dynamically invests in exchange traded funds across asset classes, geographies, and investment styles.",
  "Dynamic Global Moderate ETF":"The Dynamic Global Moderate Allocation strategy seeks moderate long-term growth potential through an active, global asset allocation process that dynamically invests in exchange traded funds across asset classes, geographies, and investment styles.",
  "Liberty Balanced Growth & Income":"Liberty Balanced Growth & Income is designed for investors in the growth and income phase of financial planning who seek a balance of capital appreciation potential and current income over the long term. The portfolio is comprised of a core allocation providing broadly diversified exposure to global equity and fixed income markets and a satellite allocation to a selection of high-conviction, actively managed funds.",
  "Liberty Moderate Growth & Income":"Liberty Moderate Growth & Income is designed for investors in the growth and income phase of financial planning who seek moderate long-term capital appreciation potential and current income. The portfolio is comprised of a core allocation providing broadly diversified exposure to global equity and fixed income markets and a satellite allocation to a selection of high-conviction, actively managed funds.",
  "Liberty Risk Mitigated Growth & Income":"Liberty Risk Mitigated Growth & Income is designed for investors in the growth and income phase of financial planning who seek moderate, long-term, risk-mitigated capital appreciation potential and current income. The portfolio is comprised of a core allocation providing broadly diversified exposure to global equity and fixed income markets and a satellite allocation to a selection of risk-mitigated equity funds.",
  "Dynamic Inst Global Value Dividend":"Dynamic Global Value Equity is a total return strategy focused on global franchise companies that are market leaders in their industries, have historically paid consistent dividends, and trade at attractive valuations.",
  "Dynamic Inst U.S. Core Dividend":"Dynamic U.S. Core Dividend seeks to create long-term value through in-depth company research and security selection. The strategy focuses on large capitalization, high-quality companies in the U.S. that pay attractive dividends, have the ability to grow their dividends, and provide a potential source of ballast in challenging markets.",
  "Dynamic Inst U.S. Growth Equity":"Dynamic U.S. Growth Equity is a growth strategy focused on leadership companies with secular tailwinds to support multi-year investment opportunities where the market price underestimates the magnitude of future growth potential.",
  "Dynamic Managed Risk Conservative Growth":"The Dynamic Managed Risk Conservative Growth strategy seeks conservative long-term growth potential with an enhanced emphasis on downside protection by allocating to a diversified mix of risk mitigated equity strategies, including low volatility equity, hedged equity, stop loss equity, long/short equity, and tactical allocation, and fixed income.",
  "Dynamic Managed Risk Growth":"The Dynamic Managed Risk Growth strategy seeks long-term growth potential with an enhanced emphasis on downside protection by allocating to a diversified mix of risk mitigated equity strategies, including low volatility equity, hedged equity, stop loss equity, long/short equity, and tactical allocation.",
  "Dynamic Managed Risk Moderate Growth":"The Dynamic Managed Risk Moderate Growth strategy seeks moderate long-term growth potential with an enhanced emphasis on downside protection by allocating to a diversified mix of risk mitigated equity strategies, including low volatility equity, hedged equity, stop loss equity, long/short equity, and tactical allocation, and fixed income.",
  "Liberty Aggressive Income":"Liberty Aggressive Income is designed for investors in the income phase of financial planning who seek a high level of current income. The portfolio is comprised of a core allocation providing broadly diversified exposure to fixed income markets and a satellite allocation to a selection of high-conviction, actively managed funds that opportunistically allocate to income-producing assets across equity and credit markets.",
  "Liberty Conservative Income":"Liberty Conservative Income is designed for investors in the income phase of financial planning who seek consistent current income through a conservative allocation. The portfolio is comprised of a core allocation providing broadly diversified exposure to fixed income markets and a satellite allocation to a selection of high-conviction, actively managed funds that opportunistically allocate to income-producing assets across equity and credit markets.",
  "Liberty Moderate Income":"Liberty Moderate Income is designed for investors in the income phase of financial planning who seek moderate current income. The portfolio is comprised of a core allocation providing broadly diversified exposure to fixed income markets and a satellite allocation to a selection of high-conviction, actively managed funds that opportunistically allocate to income-producing assets across equity and credit markets.",
  "Liberty Short Term Income":"Liberty Short-Term Income is designed for investors in the income phase of financial planning that are seeking current income with a low level of risk. The portfolio is comprised of short-term fixed income funds that primarily invest in government, corporate, and securitized bonds with investment grade ratings and short maturities in an effort to generate current income and preserve capital.",
  "Dynamic Global Protected Growth Moderate":"The Dynamic Global Protected Growth Moderate strategy seeks moderate long-term growth potential through exposure to global equity markets while attempting to reduce downside risk by allocating to target outcome/buffer ETFs that employ option-based strategies designed to provide a level of downside protection and capped upside potential over a defined time period.",
  "Dynamic US Protected Growth":"The Dynamic U.S. Protected Growth strategy seeks long-term growth potential through exposure to U.S. equity markets while attempting to reduce downside risk by allocating to target outcome/buffer ETFs that employ option-based strategies designed to provide a level of downside protection and capped upside potential over a defined time period.",
  "Dynamic US Protected Growth Conservative":"The Dynamic U.S. Protected Growth Conservative strategy seeks conservative long-term growth potential through exposure to U.S. equity markets while attempting to reduce downside risk by allocating to target outcome/buffer ETFs that employ option-based strategies designed to provide a level of downside protection and capped upside potential over a defined time period.",
  "Dynamic US Protected Growth Moderate":"The Dynamic U.S. Protected Growth Moderate strategy seeks moderate long-term growth potential through exposure to U.S. equity markets while attempting to reduce downside risk by allocating to target outcome/buffer ETFs that employ option-based strategies designed to provide a level of downside protection and capped upside potential over a defined time period.",
  "Alternative Real Assets":"Alternative Real Assets seeks long-term, inflation-adjusted appreciation potential and current income through allocations to asset classes, such as real estate, global infrastructure, and natural resources. These asset classes have historically offered income generation, inflation protection, and/or reduced correlation to equity and fixed income markets.",
  "Liberty Real Income 4%":"Liberty Real Income 4% is an equity-based strategy designed to support a 4% annual income distribution that grows with inflation over the long term. The portfolio is comprised of three key components: Income Reserve, Investment Allocation, and Risk Mitigation Overlay.",
  "Liberty Real Income 5%":"Liberty Real Income 5% is an equity-based strategy designed to support a 5% annual income distribution that grows with inflation over the long term. The portfolio is comprised of three key components: Income Reserve, Investment Allocation, and Risk Mitigation Overlay.",
  "Liberty Real Income 6%":"Liberty Real Income 6% is an equity-based strategy designed to support a 6% annual income distribution that grows with inflation over the long term. The portfolio is comprised of three key components: Income Reserve, Investment Allocation, and Risk Mitigation Overlay.",
  "Foundation Sustainable Aggressive":"The Foundation Sustainable Aggressive strategy seeks to maximize long-term growth and appreciation potential through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles and is invested in mutual funds.",
  "Foundation Sustainable Balanced":"The Foundation Sustainable Balanced strategy seeks to balance long-term growth potential and current income through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles and is invested in mutual funds.",
  "Foundation Sustainable Conservative":"The Foundation Sustainable Conservative strategy seeks consistent current income and limited long-term growth potential through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles and is invested in mutual funds.",
  "Foundation Sustainable Growth":"The Foundation Sustainable Growth strategy seeks long-term growth and appreciation potential through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles and is invested in mutual funds.",
  "Foundation Sustainable Moderate Growth":"The Foundation Sustainable Moderate Growth strategy seeks moderate long-term growth potential and current income through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles and is invested in mutual funds.",
  "Dynamic Tactical Allocation ETF":"The Dynamic Tactical Allocation ETF strategy employs an aggressive but balanced approach to tactically investing in exchange traded funds across global equity, fixed income, and cash markets based on a top-down process and developed around a loss-avoidance framework.",
  "Dynamic Tactical Fixed Income ETF":"The Dynamic Tactical Fixed Income ETF strategy combines macroeconomic and technical indicators in a weight of the evidence approach to allocate across nine fixed income sectors and geographies.",
  "Dynamic Tactical U.S. Sector Equity ETF":"The Dynamic Tactical U.S. Sector Equity ETF combines trend, behavioral, fundamental, and macroeconomic indicators in a weight of the evidence approach to tactically allocate to exchange traded funds across the eleven sectors within U.S. large-capitalization equities.",
  "Dynamic Tactical US Sec Equity Stop Loss":"The Dynamic Tactical U.S. Sector Equity ETF w/Stop Loss strategy combines trend, behavioral, fundamental, and macroeconomic indicators in a weight of the evidence approach to tactically allocate to exchange traded funds across the eleven sectors within U.S. large-capitalization equities while seeking to mitigate major portfolio losses through a catastrophic stop-loss model that moves to 50% cash when triggered.",
  "Foundation Tax-Aware Aggressive":"The Foundation Tax-Aware Aggressive strategy seeks to maximize long-term growth and appreciation potential in a tax-aware manner through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles.",
  "Foundation Tax-Aware Balanced":"The Foundation Tax-Aware Balanced strategy seeks to balance long-term growth potential and current income in a tax-aware manner through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles.",
  "Foundation Tax-Aware Conservative":"The Foundation Tax-Aware Conservative strategy seeks consistent current income and limited long-term growth potential in a tax-aware manner through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles.",
  "Foundation Tax-Aware Defensive":"The Foundation Tax-Aware Defensive strategy seeks consistent current income without consideration for long-term growth potential through investments in municipal bond funds that are generally tax-free at the federal level. The strategy is diversified across the investable universe of municipal bonds.",
  "Foundation Tax-Aware Growth":"The Foundation Tax-Aware Growth strategy seeks long-term growth and appreciation potential in a tax-aware manner through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles.",
  "Foundation Tax-Aware Moderate Growth":"The Foundation Tax-Aware Moderate Growth strategy seeks moderate long-term growth potential and current income in a tax-aware manner through a global, strategic asset allocation process. The strategy is diversified across asset classes, geographies, and investment styles.",
};

const ALIAS = {
  "Dynamic Institutional US Growth Equity":"Dynamic Inst U.S. Growth Equity",
  "Dynamic US Institutional Core Dividend":"Dynamic Inst U.S. Core Dividend",
  "Dynamic US Core Dividend":"Dynamic Inst U.S. Core Dividend",
  "US Protected Growth Conservative":"Dynamic US Protected Growth Conservative",
  "Dynamic Global Value Equity":"Dynamic Inst Global Value Dividend",
  "Dynamic Global Focused ETF":"Dynamic Global Equity Allocation ETF",
  "Dynamic Global Equity Allocation":"Dynamic Global Equity Allocation ETF",
};
const canon=n=>ALIAS[n]||n;
/* Names shown on the Strategy Allocation page / PDF — Product sheet (STRATEGY_DESC column A) naming */
const DISPLAY_NAME = {                 // internal key → Product sheet column A name
  "Foundation US Core ETF":"Foundation US Core Equity ETF",
  "Dynamic US Protected Growth":"Dynamic U.S. Protected Growth",
  "Dynamic US Protected Growth Moderate":"Dynamic U.S. Protected Growth Moderate",
  "Dynamic US Protected Growth Conservative":"Dynamic U.S. Protected Growth Conservative",
  "Dynamic Global Equity Allocation ETF":"Dynamic Global Equity ETF",
  "Dynamic Tactical US Sec Equity Stop Loss":"Dynamic Tactical U.S. Sector Equity ETF w/ Stop Loss",
  "Dynamic Inst U.S. Core Dividend":"Dynamic Instl. U.S. Core Dividend",
  "Dynamic Inst U.S. Growth Equity":"Dynamic Instl. U.S. Growth Equity",
  "Dynamic Inst Global Value Dividend":"Dynamic Instl. Global Value Equity",
  "Liberty Short Term Income":"Liberty Short-Term Income",
};
/* ─── PRODUCT: asset-class mix (Product sheet columns D-O) ─── */
const ASSET_CLASSES=["U.S. Equity","International Equity","Fixed Income","Cash","Risk Mitigated Equity","Tactical Allocation","Alternative",
  "Satellite Equity","Satellite Growth & Income","Satellite Income (Credit)","Satellite Income (Equity)","Income Reserve"];
const ASSET_MIX={
  "Foundation Aggressive":[0.7,0.3,0,0,0,0,0,0,0,0,0,0],
  "Foundation Growth":[0.56,0.24,0.2,0,0,0,0,0,0,0,0,0],
  "Foundation Moderate Growth":[0.45,0.2,0.35,0,0,0,0,0,0,0,0,0],
  "Foundation Balanced":[0.35,0.15,0.5,0,0,0,0,0,0,0,0,0],
  "Foundation Conservative":[0.21,0.09,0.7,0,0,0,0,0,0,0,0,0],
  "Foundation Defensive":[0,0,1,0,0,0,0,0,0,0,0,0],
  "Foundation Aggressive ETF":[0.7,0.3,0,0,0,0,0,0,0,0,0,0],
  "Foundation Growth ETF":[0.56,0.24,0.2,0,0,0,0,0,0,0,0,0],
  "Foundation Moderate Growth ETF":[0.45,0.2,0.35,0,0,0,0,0,0,0,0,0],
  "Foundation Balanced ETF":[0.35,0.15,0.5,0,0,0,0,0,0,0,0,0],
  "Foundation Conservative ETF":[0.21,0.09,0.7,0,0,0,0,0,0,0,0,0],
  "Foundation Defensive ETF":[0,0,1,0,0,0,0,0,0,0,0,0],
  "Foundation US Core ETF":[1,0,0,0,0,0,0,0,0,0,0,0],
  "Foundation Sustainable Aggressive":[0.7,0.3,0,0,0,0,0,0,0,0,0,0],
  "Foundation Sustainable Growth":[0.56,0.24,0.2,0,0,0,0,0,0,0,0,0],
  "Foundation Sustainable Moderate Growth":[0.45,0.2,0.35,0,0,0,0,0,0,0,0,0],
  "Foundation Sustainable Balanced":[0.35,0.15,0.5,0,0,0,0,0,0,0,0,0],
  "Foundation Sustainable Conservative":[0.21,0.09,0.7,0,0,0,0,0,0,0,0,0],
  "Foundation Tax-Aware Aggressive":[0.7,0.3,0,0,0,0,0,0,0,0,0,0],
  "Foundation Tax-Aware Growth":[0.56,0.24,0.2,0,0,0,0,0,0,0,0,0],
  "Foundation Tax-Aware Moderate Growth":[0.45,0.2,0.35,0,0,0,0,0,0,0,0,0],
  "Foundation Tax-Aware Balanced":[0.35,0.15,0.5,0,0,0,0,0,0,0,0,0],
  "Foundation Tax-Aware Conservative":[0.21,0.09,0.7,0,0,0,0,0,0,0,0,0],
  "Foundation Tax-Aware Defensive":[0,0,1,0,0,0,0,0,0,0,0,0],
  "Dynamic Managed Risk Growth":[0,0,0,0,0.8,0.2,0,0,0,0,0,0],
  "Dynamic Managed Risk Moderate Growth":[0,0,0.15,0,0.68,0.17,0,0,0,0,0,0],
  "Dynamic Managed Risk Conservative Growth":[0,0,0.3,0,0.56,0.14,0,0,0,0,0,0],
  "Dynamic US Protected Growth":[0,0,0,0,1,0,0,0,0,0,0,0],
  "Dynamic US Protected Growth Moderate":[0,0,0,0,1,0,0,0,0,0,0,0],
  "Dynamic US Protected Growth Conservative":[0,0,0,0,1,0,0,0,0,0,0,0],
  "Dynamic Global Protected Growth Moderate":[0,0,0,0,1,0,0,0,0,0,0,0],
  "Dynamic Global Conservative ETF":[0.28,0.12,0.6,0,0,0,0,0,0,0,0,0],
  "Dynamic Global Moderate ETF":[0.42,0.18,0.4,0,0,0,0,0,0,0,0,0],
  "Dynamic Global Growth ETF":[0.56,0.24,0.2,0,0,0,0,0,0,0,0,0],
  "Dynamic Global Equity Allocation ETF":[0.7,0.3,0,0,0,0,0,0,0,0,0,0],
  "Dynamic Tactical Fixed Income ETF":[0,0,1,0,0,0,0,0,0,0,0,0],
  "Dynamic Tactical Allocation ETF":[0,0,0,0,0,1,0,0,0,0,0,0],
  "Dynamic Tactical U.S. Sector Equity ETF":[1,0,0,0,0,0,0,0,0,0,0,0],
  "Dynamic Tactical US Sec Equity Stop Loss":[0,0,0,0,1,0,0,0,0,0,0,0],
  "Dynamic Inst U.S. Core Dividend":[1,0,0,0,0,0,0,0,0,0,0,0],
  "Dynamic Inst U.S. Growth Equity":[1,0,0,0,0,0,0,0,0,0,0,0],
  "Dynamic Inst Global Value Dividend":[0.7,0.3,0,0,0,0,0,0,0,0,0,0],
  "Alternative Absolute Return":[0,0,0,0,0,0,1,0,0,0,0,0],
  "Alternative Real Assets":[0,0,0,0,0,0,1,0,0,0,0,0],
  "Liberty Aggressive Accumulation":[0.52,0.2,0,0,0,0,0,0.28,0,0,0,0],
  "Liberty Growth Accumulation":[0.45,0.17,0.15,0,0,0,0,0.23,0,0,0,0],
  "Liberty Moderate Growth & Income":[0.3,0.1,0.2,0,0,0,0,0,0.4,0,0,0],
  "Liberty Balanced Growth & Income":[0.22,0.08,0.3,0,0,0,0,0,0.4,0,0,0],
  "Liberty Risk Mitigated Accumulation":[0.31,0.16,0.15,0,0.38,0,0,0,0,0,0,0],
  "Liberty Risk Mitigated Growth & Income":[0.23,0.12,0.3,0,0.35,0,0,0,0,0,0,0],
  "Liberty Aggressive Income":[0,0,0.2,0,0,0,0,0,0,0.5,0.3,0],
  "Liberty Moderate Income":[0,0,0.4,0,0,0,0,0,0,0.35,0.25,0],
  "Liberty Conservative Income":[0,0,0.6,0,0,0,0,0,0,0.25,0.15,0],
  "Liberty Short Term Income":[0,0,1,0,0,0,0,0,0,0,0,0],
  "Liberty Real Income 4%":[0.44,0.18,0.26,0,0,0,0,0,0,0,0,0.12],
  "Liberty Real Income 5%":[0.48,0.2,0.17,0,0,0,0,0,0,0,0,0.15],
  "Liberty Real Income 6%":[0.52,0.22,0.08,0,0,0,0,0,0,0,0,0.18],
  "Cash Model":[0,0,1,0,0,0,0,0,0,0,0,0],
};
/* Roll the holdings up into asset classes → [{label, weight}] (only classes > 0) */
function aggregateAssetClasses(holdings){
  const tot=ASSET_CLASSES.map(()=>0);
  holdings.forEach(h=>{ const m=ASSET_MIX[canon(h.name)]; if(m) m.forEach((f,i)=>tot[i]+=f*h.weight); });
  return ASSET_CLASSES.map((label,i)=>({label, weight:tot[i]})).filter(s=>s.weight>0.00001);
}
const displayName=n=>{const k=canon(n);return DISPLAY_NAME[k]||k;};
const scoreOf=n=>{const k=canon(n);return (k in STRATEGY_SCORE)?STRATEGY_SCORE[k]:null;};
const descOf =n=>{const k=canon(n);return STRATEGY_DESC[k]||"[description pending]";};

/* ─── FOUNDATION TIER by score (Back End rows 68-73) ─── */
function foundationTier(s){
  if(s>=75) return "Aggressive"; if(s>=65) return "Growth"; if(s>=55) return "Moderate Growth";
  if(s>=45) return "Balanced"; if(s>=31) return "Conservative"; return "Defensive"; // Risk Score<=30 → Defensive
}
const FOUNDATION_NAME={
  "Tax-Aware":  t=>`Foundation Tax-Aware ${t}`,
  "Core ETF":   t=>({ "Aggressive":"Foundation Aggressive ETF","Growth":"Foundation Growth ETF","Moderate Growth":"Foundation Moderate Growth ETF","Balanced":"Foundation Balanced ETF","Conservative":"Foundation Conservative ETF","Defensive":"Foundation Defensive ETF"}[t]),
  "Core":       t=>({ "Aggressive":"Foundation Aggressive","Growth":"Foundation Growth","Moderate Growth":"Foundation Moderate Growth","Balanced":"Foundation Balanced","Conservative":"Foundation Conservative","Defensive":"Foundation Defensive"}[t]),
  "Sustainable":t=>({ "Aggressive":"Foundation Sustainable Aggressive","Growth":"Foundation Sustainable Growth","Moderate Growth":"Foundation Sustainable Moderate Growth","Balanced":"Foundation Sustainable Balanced","Conservative":"Foundation Sustainable Conservative","Defensive":"Foundation Sustainable Conservative"}[t]),
};

/* ─── DYNAMIC STRATEGY DETERMINATION (Back End rows 76-102) ─── */
function dynamicStrategy(series, score, objective){
  switch(series){
    case "Global Allocation Series":
      if(score<50) return "Dynamic Global Conservative ETF";       // Back End rows 82-85
      if(score<60) return "Dynamic Global Moderate ETF";
      if(score<70) return "Dynamic Global Growth ETF";
      return "Dynamic Global Equity Allocation ETF";
    case "Institutional Equity Series":
      if(objective==="Aggressive Growth" || (objective==="Growth" && score>=75)) return "Dynamic Inst U.S. Growth Equity";
      return "Dynamic Inst U.S. Core Dividend";                     // Growth 65-74, Growth <65, Growth & Income
    case "Managed Risk Series":
      if(score<45) return "Dynamic Managed Risk Conservative Growth";
      if(score<55) return "Dynamic Managed Risk Moderate Growth";
      return "Dynamic Managed Risk Growth";
    case "Protected Growth Series":
      if(score<45) return "Dynamic US Protected Growth Conservative";
      if(score<60) return "Dynamic US Protected Growth Moderate";
      return "Dynamic US Protected Growth";
    case "Tactical Allocation Series":
      if(score<45) return "Dynamic Tactical Fixed Income ETF";
      if(score<60) return "Dynamic Tactical Allocation ETF";        // Back End rows 104-107
      if(score<70) return "Dynamic Tactical US Sec Equity Stop Loss";
      return "Dynamic Tactical U.S. Sector Equity ETF";
  }
  return null;
}
/* Preference (Q5 rank) → Dynamic series, by account tax status (Back End rows 51-65) */
function prefToSeries(pref, qualified){
  if(qualified) return {mitigation:"Managed Risk Series",   dynamic:"Tactical Allocation Series", stock:"Institutional Equity Series"}[pref];
  return          {mitigation:"Protected Growth Series", dynamic:"Global Allocation Series",    stock:"Institutional Equity Series"}[pref];
}

/* ─── LIBERTY strategy selection (Back End rows 116-140) ─── */
function libertyStrategy(series, score, riskMit){
  switch(series){
    case "Accumulation Series":
      if(riskMit==="No"){                                           // exclude risk-mitigated funds (rows 141-144)
        return score>=75 ? "Liberty Aggressive Accumulation" : "Liberty Growth Accumulation";
      }
      if(score>=75) return "Liberty Aggressive Accumulation";       // No Preference (rows 136-139)
      if(score>=60) return "Liberty Growth Accumulation";
      return "Liberty Risk Mitigated Accumulation";
    case "Growth & Income Series":
      if(score>=55) return "Liberty Moderate Growth & Income";      // rows 145-148
      return riskMit==="No" ? "Liberty Balanced Growth & Income" : "Liberty Risk Mitigated Growth & Income";
    case "Risk Mitigated Series":                                    // rows 150-152
      if(score>=60) return "Liberty Risk Mitigated Accumulation";
      return "Liberty Risk Mitigated Growth & Income";
  }
  return null;
}
/* Multi-Asset Income Series (Back End rows 117-123). Returns [ [name, fraction], ... ] */
function multiAssetIncome(score, v){
  if(score>=50 && v>=100000) return [["Liberty Aggressive Income",0.5],["Dynamic Inst U.S. Core Dividend",0.5]];
  if(score>=50)              return [["Liberty Moderate Growth & Income",1]];   // 50+, acc val < 100k
  if(score>=40)              return [["Liberty Aggressive Income",1]];
  if(score>=30)              return [["Liberty Moderate Income",1]];
  if(score>=20)              return [["Liberty Conservative Income",1]];
  return                            [["Liberty Short Term Income",1]];
}

/* ─── GEOGRAPHY (Back End rows 159-231) ───
   Two phases:
   (1) FILL — when Dynamic-2 is unfilled or the two dynamics double-count, fill Dynamic-2
       from Dynamic-1 (blocks A-G, keyed by rank-1 preference / geography / objective).
   (2) REPLACE — when no fill was triggered, replace existing dynamics with the
       domestic (block I) / global (block J) equivalent. */
const FILL_MITIGATION_DOM = {                                        // block A (Domestic / No Preference)
  "Dynamic Managed Risk Conservative Growth":"Dynamic US Protected Growth Conservative",
  "Dynamic Managed Risk Growth":"Dynamic US Protected Growth",
  "Dynamic Managed Risk Moderate Growth":"Dynamic US Protected Growth Moderate",
  "Dynamic US Protected Growth Conservative":"Dynamic Managed Risk Conservative Growth",
  "Dynamic US Protected Growth":"Dynamic Managed Risk Growth",
  "Dynamic US Protected Growth Moderate":"Dynamic Managed Risk Moderate Growth",
};
const FILL_MITIGATION_GLOBAL = {                                     // block B (Global)
  "Dynamic Managed Risk Conservative Growth":"Dynamic Global Protected Growth Moderate",
  "Dynamic Managed Risk Growth":"Dynamic Global Protected Growth Moderate",
  "Dynamic Managed Risk Moderate Growth":"Dynamic Global Protected Growth Moderate",
};
/* Stock Selection ranked #1 (Back End rows 185-189): split the Dynamic sleeve between two Institutional strategies */
function stockFill(obj, score){
  if(obj==="Growth" && score>=65 && score<75)
    return [["Dynamic Inst Global Value Dividend",0.50],["Dynamic Inst U.S. Growth Equity",0.50]];
  if(obj==="Aggressive Growth" || (obj==="Growth" && score>=75))
    return [["Dynamic Inst U.S. Growth Equity",0.65],["Dynamic Inst Global Value Dividend",0.35]];
  return [["Dynamic Inst Global Value Dividend",0.50],["Dynamic Inst U.S. Core Dividend",0.50]];   // Growth < 65, or Growth & Income
}
const FILL_ALLOC = {                                                 // blocks F/G (active asset allocation rank 1)
  "Dynamic Tactical Allocation ETF":"Dynamic Global Moderate ETF",
  "Dynamic Tactical Fixed Income ETF":"Dynamic Global Conservative ETF",
  "Dynamic Tactical U.S. Sector Equity ETF":"Dynamic Global Equity Allocation ETF",  // sheet rows 186/192
  "Dynamic Tactical US Sec Equity Stop Loss":"Dynamic Global Growth ETF",
};
const GEO_DOMESTIC = {                                               // block I (replace, Domestic)
  "Dynamic Managed Risk Conservative Growth":"Dynamic US Protected Growth Conservative",
  "Dynamic Managed Risk Growth":"Dynamic US Protected Growth",
  "Dynamic Managed Risk Moderate Growth":"Dynamic US Protected Growth Moderate",
  "Dynamic Tactical Allocation ETF":"Dynamic Tactical US Sec Equity Stop Loss",
};
const GEO_GLOBAL = {                                                 // block J (replace, Global)
  "Dynamic Inst U.S. Growth Equity":"Dynamic Inst Global Value Dividend",
  "Dynamic Inst U.S. Core Dividend":"Dynamic Inst Global Value Dividend",
  "Dynamic US Protected Growth":"Dynamic Global Protected Growth Moderate",
  "Dynamic US Protected Growth Conservative":"Dynamic Global Protected Growth Moderate",
  "Dynamic US Protected Growth Moderate":"Dynamic Global Protected Growth Moderate",
  "Dynamic Tactical U.S. Sector Equity ETF":"Dynamic Global Equity Allocation ETF",       // rows 238/245
  "Dynamic Tactical US Sec Equity Stop Loss":"Dynamic Global Growth ETF",
};
/* Domestic Foundation sleeve (Back End rows 205-221): US Core Equity ETF / Defensive split, six levels.
   Level index: 0 = most aggressive … 5 = 100% Defensive (so the risk step-down can move one level at a time). */
const DOMESTIC_SPLITS=[1.0, 0.80, 0.65, 0.50, 0.30, 0];          // US Core share; remainder is Defensive
function domesticLevel(score){
  if(score>=75) return 0; if(score>=65) return 1; if(score>=55) return 2;
  if(score>=45) return 3; if(score>=30) return 4; return 5;
}
function domesticFoundationSleeve(level, nq){
  const def = nq ? "Foundation Tax-Aware Defensive" : "Foundation Defensive ETF";   // NQ uses the Tax-Aware defensive sleeve
  const core=DOMESTIC_SPLITS[level];
  return [["Foundation US Core ETF",core],[def,1-core]].filter(([,f])=>f>0);
}
const FOUNDATION_TIERS=["Aggressive","Growth","Moderate Growth","Balanced","Conservative","Defensive"];

/* ════════════════════════ MAIN ENGINE ════════════════════════ */
function buildProposal(c){
  const flags=[]; const flag=m=>{if(!flags.includes(m))flags.push(m);};
  const qualified=c.acctype==="Qualified", nonqual=c.acctype==="Non-Qualified";
  const v=c.accVal, score=c.riskScore, obj=c.obj;

  /* ── Precise FP hard redirect (Front End row 32: Non-Qualified with unrealized gains, $50k+) ── */
  if(nonqual && c.gains==="Yes" && v>=50000)
    return {redirect:true, reason:"Non-Qualified account with unrealized capital gains and value of $50,000 or more.", url:SETTINGS.preciseFpUrl};
  /* ── Q8 = ESG/Sustainable (Front End rows 57-58) ──
     >= $250k → Precise FP; otherwise 100% Foundation Sustainable Series */
  if(c.style==="ESG"){
    if(v>=SETTINGS.esgPreciseFpMinimum)
      return {redirect:true, reason:"ESG/Sustainable strategy type with account value of $250,000 or more.", url:SETTINGS.preciseFpUrl};
    const tier=foundationTier(score);
    if(tier==="Defensive") flag("No Sustainable Defensive strategy exists — using Sustainable Conservative for the defensive tier.");
    const nm=FOUNDATION_NAME["Sustainable"](tier);
    return finalize({c, route:"Freedom", holdings:[{sleeve:"Foundation", name:nm, weight:1, riskScore:scoreOf(nm)}], flags});
  }

  /* ── DEFAULT STRATEGY TYPE (Back End rows 36-54) ── */
  const q=qualified, nq=nonqual;
  let defaultType;                                     // Liberty / Freedom
  if(q) defaultType = (v>=5000 && v<125000) ? "LIBERTY" : "FREEDOM";
  else  defaultType = "FREEDOM";                       // Non-Qualified always defaults to Freedom

  /* Q8 Preferred FCMS Strategy Type overrides the default; No Preference keeps it */
  let route = c.style==="Liberty" ? "LIBERTY" : c.style==="Freedom" ? "FREEDOM" : defaultType;
  if(obj==="Capital Preservation") route="LIBERTY";

  /* Accounts under $5,000 → 100% Foundation Core Series */
  if(v<5000 && obj!=="Capital Preservation"){
    const nm=FOUNDATION_NAME["Core"](foundationTier(score));
    return finalize({c, route:"Freedom", holdings:[{sleeve:"Foundation", name:nm, weight:1, riskScore:scoreOf(nm)}], flags});
  }

  /* ── OVERRIDE: Q8 = Freedom but the base route was Liberty (Back End rows 161-162) ──
     $10k-$125k → 100% Foundation Core ETF; under $10k → 100% Foundation Core */
  if(defaultType==="LIBERTY" && c.style==="Freedom" && obj!=="Capital Preservation"){
    const tier=foundationTier(score);
    const nm = v>=10000 ? FOUNDATION_NAME["Core ETF"](tier) : FOUNDATION_NAME["Core"](tier);
    return finalize({c, route:"Freedom", holdings:[{sleeve:"Foundation", name:nm, weight:1, riskScore:scoreOf(nm)}], flags});
  }

  /* ═══ LIBERTY ROUTE ═══ */
  if(route==="LIBERTY"){
    const H=[];
    if(obj==="Income"){
      if(c.intent==="Current Yield"){
        multiAssetIncome(score, v).forEach(([nm,f])=> H.push({sleeve:"Liberty", name:nm, weight:f, riskScore:scoreOf(nm)}));
      } else {                                                       // Total Return → Real Income
        const nm = c.realPct===0.06?"Liberty Real Income 6%" : c.realPct===0.05?"Liberty Real Income 5%" : "Liberty Real Income 4%";
        H.push({sleeve:"Liberty", name:nm, weight:1, riskScore:scoreOf(nm)});
      }
    } else if(obj==="Capital Preservation"){
      H.push({sleeve:"Liberty", name:"Liberty Short Term Income", weight:1, riskScore:scoreOf("Liberty Short Term Income")});
    } else {                                                          // Aggressive Growth / Growth / Growth & Income
      const series = (c.riskMit==="Yes") ? "Risk Mitigated Series"    // Q9 Include Risk Mitigation = Yes (rows 120/150)
                   : (obj==="Growth & Income") ? "Growth & Income Series" : "Accumulation Series";
      const nm=libertyStrategy(series, score, c.riskMit);
      H.push({sleeve:"Liberty", name:nm, weight:1, riskScore:scoreOf(nm)});
    }
    H.forEach(h=>{ if(h.riskScore==null) flag(`Risk score for "${h.name}" is not specified in the product table.`); });
    if(c.alts!=="No") flag("Alternatives were requested, but they do not change a Liberty (goal-based) portfolio.");
    const label = obj==="Income" ? "Liberty — Income" : obj==="Capital Preservation" ? "Liberty — Capital Preservation" : "Liberty";
    return finalize({c, route:label, holdings:H, flags});
  }

  /* ═══ FREEDOM ROUTE (Foundation + Dynamic) ═══ */
  const dynNone = c.dynNone===true;                     // "Do not include any Dynamic Strategies"
  let foundationSeries, nDyn;
  if(q){
    foundationSeries="Core ETF";
    nDyn = v>=250000 ? 2 : 1;                            // 50k-250k → 1 dynamic; >=250k → 2 (rows 51-54)
  } else {                                              // Non-Qualified, Freedom
    foundationSeries="Tax-Aware";
    if(v<50000) nDyn=0;                                  // 5k-50k Tax-Aware only (row 41)
    else nDyn = v>=250000 ? 2 : 1;                       // 50k-250k → 1; >=250k → 2 (rows 43-45)
  }
  if(dynNone) nDyn=0;                                    // route 100% to the Foundation Series (row 65)

  const prefsRanked=(c.ranksOrdered||[]).filter(Boolean).slice(0,nDyn);
  let dynSleeve=prefsRanked.map(pref=>{ const s=prefToSeries(pref,q); return {name:dynamicStrategy(s,score,obj), series:s, pref}; });

  /* ── GEOGRAPHY (Back End rows 172-250) ──
     Step 1 FILL: when Dynamic-2 is unfilled (two slots, one preference) or the two dynamics double-count,
                  fill from Dynamic-1 (rows 172-204).
     Step 2 REPLACE: only when no fill was triggered — Domestic (rows 222-231) / Global (rows 232-247).
     A replacement that makes the two dynamics identical triggers the fill from the replaced Dynamic-1. */
  const geoDom = c.geo!=="Global";                          // Domestic OR No Preference use the domestic fill maps
  const noStopLoss = q && obj==="Growth & Income" && score<60;   // Front End row 70
  function tryFill(doubleOnly){
    if(!dynSleeve.length) return false;
    const doubleCount = dynSleeve.length===2 && canon(dynSleeve[0].name)===canon(dynSleeve[1].name);
    const d2Unfilled  = !doubleOnly && nDyn===2 && dynSleeve.length===1;
    if(!doubleCount && !d2Unfilled) return false;
    if(c.rank1==="stock"){                                  // rows 185-189: split between two Institutional strategies
      dynSleeve=stockFill(obj, score).map(([nm,sh])=>({name:nm, series:"Institutional Equity Series", pref:"stock", share:sh}));
      return true;
    }
    const d1=canon(dynSleeve[0].name); let d2=null;
    if(c.rank1==="mitigation")   d2 = geoDom ? FILL_MITIGATION_DOM[d1] : FILL_MITIGATION_GLOBAL[d1];
    else if(c.rank1==="dynamic") d2 = FILL_ALLOC[d1];
    if(!d2) return false;
    dynSleeve=[dynSleeve[0], {name:d2, series:null, pref:"filled"}];
    return true;
  }
  if(!tryFill(false) && c.geo!=="No Preference"){
    const map = c.geo==="Domestic" ? GEO_DOMESTIC : GEO_GLOBAL;
    dynSleeve.forEach(d=>{
      const r=map[canon(d.name)]; if(!r) return;
      if(noStopLoss && canon(r)==="Dynamic Tactical US Sec Equity Stop Loss") return;   // row 70
      d.name=r;
    });
    tryFill(true);
  }

  /* ── CONSTRUCTION WEIGHTS (rows 110-113) + management-style override (rows 252-256) ──
     Dynamic sleeves split the Dynamic total equally (row 268) unless a stock split set their shares. */
  const dynCount=dynSleeve.length;
  const dynamicMgmt=c.mgmt==="Dynamic";
  const slotW = dynCount===0 ? 0 : dynamicMgmt ? (dynCount===2?0.30:0.60) : (dynCount===2?0.20:0.40);
  const wDynTotal = slotW*dynCount, wFound = 1-wDynTotal;
  dynSleeve.forEach(d=>{ if(d.share==null) d.share=1/dynCount; });

  const altW = c.alts==="Low"?0.05 : c.alts==="Med"?0.10 : c.alts==="High"?0.20 : 0;
  const altName = (score>=SETTINGS.realAssetsMinNitrogen || obj==="Growth" || obj==="Aggressive Growth") ? "Alternative Real Assets" : "Alternative Absolute Return";

  /* Build the portfolio at a given Foundation level (0 = most aggressive … 5 = Defensive) */
  function build(level){
    let foundation;
    if(c.geo==="Domestic") foundation = domesticFoundationSleeve(level, nq);
    else                   foundation = [[FOUNDATION_NAME[foundationSeries](FOUNDATION_TIERS[level]), 1]];
    const H=[];
    foundation.forEach(([nm,f])=> H.push({sleeve:"Foundation", name:nm, weight:wFound*f, riskScore:scoreOf(nm)}));
    dynSleeve.forEach((d,i)=> H.push({sleeve:dynCount>1?`Dynamic ${i+1}`:"Dynamic", name:d.name, weight:wDynTotal*d.share, riskScore:scoreOf(d.name)}));
    /* ALTERNATIVES (rows 259-261): weight taken pro-rata from Foundation + Dynamic */
    if(altW>0){
      H.forEach(h=> h.weight*=(1-altW));
      H.push({sleeve:"Alternatives", name:altName, weight:altW, riskScore:scoreOf(altName)});
    }
    /* Row 264: a sleeve below its minimum is raised to the minimum; the shortfall comes out of Foundation */
    H.filter(h=>h.sleeve!=="Foundation").forEach(h=>{
      const min=seriesMinOf(h.name);
      if(min>0 && h.weight*v<min){
        const short=min/v-h.weight;
        const fh=H.filter(x=>x.sleeve==="Foundation"), fTot=fh.reduce((s,x)=>s+x.weight,0);
        if(fTot-short<=0){ flag(`${displayName(h.name)} cannot be raised to its ${money(min)} minimum — not enough Foundation allocation to draw from.`); return; }
        fh.forEach(x=> x.weight-=short*x.weight/fTot);
        h.weight=min/v;
      }
    });
    return H;
  }
  const blendOf=H=>{ let n=0,d=0; H.forEach(h=>{ if(h.riskScore!=null){ n+=h.weight*h.riskScore; d+=h.weight; } }); return d>0?n/d:null; };

  /* Row 266: proposed score more than 15 above the client score → step Foundation down one level, repeat */
  const startLevel = c.geo==="Domestic" ? domesticLevel(score) : FOUNDATION_TIERS.indexOf(foundationTier(score));
  let level=startLevel, holdings=build(level);
  while(level<5 && blendOf(holdings)!=null && blendOf(holdings)-score>SETTINGS.maxRiskDeviation){ level++; holdings=build(level); }
  if(level>startLevel) flag(`Foundation stepped down ${level-startLevel} level(s) to keep the proposed risk score within ${SETTINGS.maxRiskDeviation} of the client's score.`);

  return finalize({c, route:"Freedom", holdings, flags});
}

function finalize({c, route, holdings, flags}){
  const v=c.accVal;
  // Merge identical holdings (e.g., a geography replacement that collides two dynamics)
  const merged=[];
  holdings.forEach(h=>{
    const ex=merged.find(m=>canon(m.name)===canon(h.name));
    if(ex) ex.weight+=h.weight; else merged.push({...h});
  });
  holdings=merged.filter(h=>h.weight>0.000001);
  /* Row 267: whole-number percentages; the residual goes to Foundation (largest Foundation holding,
     or the largest holding when there is no Foundation sleeve). A sleeve that was raised to its minimum
     is rounded up, never down below that minimum. */
  const fh=holdings.filter(h=>h.sleeve==="Foundation");
  const sink=(fh.length?fh:holdings).reduce((a,b)=>b.weight>a.weight?b:a, (fh.length?fh:holdings)[0]);
  holdings.forEach(h=>{
    let p=Math.round(h.weight*100);
    if(h.sleeve!=="Foundation"){
      const min=seriesMinOf(h.name);
      if(min>0 && h.weight*v>=min-0.5 && p*v/100<min) p=Math.ceil(min*100/v);
    }
    h.pct=p;
  });
  if(sink) sink.pct+=100-holdings.reduce((s,h)=>s+h.pct,0);
  holdings.forEach(h=>{ h.weight=h.pct/100; h.dollars=Math.round(h.weight*v); });
  if(sink) sink.dollars+=v-holdings.reduce((s,h)=>s+h.dollars,0);   // dollars total exactly the account value
  holdings=holdings.filter(h=>h.pct>0);
  // Per-series account-minimum checks (Back End rows 2-18) — every route, every funded holding
  holdings.forEach(h=>{
    const min=seriesMinOf(h.name);
    if(min>0 && h.dollars<min){
      const m=`${h.name} — funded amount $${fmt(h.dollars)} is below its $${fmt(min)} series minimum.`;
      if(!flags.includes(m)) flags.push(m);
    }
  });
  const wsum=holdings.reduce((s,h)=>s+h.weight,0);
  let num=0,den=0; holdings.forEach(h=>{ if(h.riskScore!=null){num+=h.weight*h.riskScore;den+=h.weight;} });
  const blended=den>0?num/den:null;
  const deviation=blended==null?null:Math.abs(blended-c.riskScore);
  return {redirect:false, route, accountValue:v, holdings, flags, blended, deviation, recordedRiskScore:c.riskScore, weightSum:wsum};
}

/* ════════════════════════ RENDER — Strategy Allocation & Precise FP pages ════════════════════════ */
const PALETTE=["#1b305a","#74ae9d","#4e81be","#c07a1e","#8a6fb0","#3f8a6e","#c0432f","#5a97c9","#a8862f","#2f6b8f"];
const ASSET_PALETTE=["#1b305a","#4e81be","#74ae9d","#9aa7b8","#8a6fb0","#c07a1e","#3f8a6e","#c0432f","#5a97c9","#a8862f","#2f6b8f","#6b7891"];
const fmt=x=>(x==null?"":Number(x).toLocaleString("en-US"));
const money=x=>"$"+fmt(x);
const pct=w=>Math.round(w*100)+"%";
const esc=s=>String(s).replace(/[&<>"]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[m]));
const round1=x=>Math.round(x*10)/10;
const fmtDate=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d||""); return m?`${m[2]}/${m[3]}/${m[1]}`:(d||"");};   // yyyy-mm-dd → mm/dd/yyyy
/* split a label into lines of at most `max` characters (word-wrapped) */
function wrapWords(s, max){
  const lines=[]; let cur="";
  String(s).split(/\s+/).forEach(w=>{ if(cur && (cur+" "+w).length>max){ lines.push(cur); cur=w; } else cur=cur?cur+" "+w:w; });
  if(cur) lines.push(cur);
  return lines;
}

/* ─── Compliance / disclosure copy ─── */
const USE_ONLY_SHORT="Internal Advisor Use Only — Not Approved for Client Facing Use";
const USE_ONLY_PDF_TITLE="Internal Advisor Use Only — Not Client Facing";
const DISCLOSURES=[
  {h:"", b:["This output is generated by the FCMS Strategy Selection tool as an initial allocation framework based on information entered by the advisor and the tool rules/settings in effect as of the generation date shown. It is for internal advisor analysis only and is not a client recommendation, investment advice to the client, or a substitute for the advisor's professional judgment. This output may not be shown or distributed to clients, copied into client-facing materials, or relied upon as client-facing disclosure unless separately reviewed and approved for that use. The advisor is responsible for reviewing the client's full investment profile and determining whether any recommendation is suitable and in the client's best interest."]},
  {h:"Advisor Responsibility", b:["The advisor must review and, where appropriate, modify this proposed allocation before making any recommendation to a client. Relevant considerations include, but are not limited to, investment objective, risk tolerance, time horizon, liquidity needs, tax status, account type, current holdings, concentration, unrealized gains or losses, costs, available alternatives, and any client-specific restrictions or preferences."]},
  {h:"Model / Platform", b:["Freedom Capital Management Strategies is a proprietary asset management platform available through Founders Financial Securities LLC. The strategies shown involve costs, including but not limited to, advisory fees, manager or strategist fees, platform fees, fund expenses, transaction costs, custodial charges, or other costs. Lower-cost or otherwise different alternatives may be available. Advisors must consider costs, conflicts, and reasonably available alternatives before recommending a strategy. The allocation framework is based on predefined model assumptions, constraints, strategy minimums, and selection methodology, which may materially affect the output and may not account for all client-specific facts or circumstances."]},
  {h:"Risk", b:["The risk score comparison shown is a tool-based estimate offered through Nitrogen Wealth, Inc., which is not affiliated with Founders Financial Securities LLC. The risk score and blended risk comparison do not ensure that the proposed allocation is suitable or aligned with the client's complete risk profile. A blended risk score is based on model-level assumptions and may differ from actual portfolio risk, market behavior, downside exposure, liquidity, concentration risk, or the client's experience during stressed market conditions. Risk scores may rely on historical information, assumptions, or methodologies that may not accurately predict future results or future client experience."]},
  {h:"Tax", b:["This tool does not provide tax advice and does not calculate the tax consequences of implementing the proposed allocation. This material is not written or intended as tax advice and may not be relied on for purposes of avoiding or minimizing taxes. Tax-aware or tax-efficient strategies do not guarantee tax savings. Clients should consult a qualified tax professional regarding their specific tax situation."]},
  {h:"Alternatives", b:["Alternative investment strategies may involve additional risks, including reduced liquidity, higher fees, complex strategies, leverage, derivatives, valuation risk, limited transparency, and different tax treatment. Inclusion of an alternatives sleeve should be reviewed for consistency with the client's liquidity needs, risk tolerance, investment objective, time horizon, and overall portfolio."]},
  {h:"ESG", b:["ESG or sustainable investment preferences may limit available investment options and may cause performance, risk, sector exposure, or diversification characteristics to differ from non-ESG strategies. Advisors should confirm the client's ESG preference and document the basis for any related recommendation."]},
  {h:"No Guarantee", b:["The proposed allocation does not guarantee investment results, income, downside protection, tax efficiency, or achievement of any client objective. All investments involve risk, including possible loss of principal. Any information generated by the tool depend on the information entered and the assumptions used, may vary with each use and over time, and are not guarantees of future results. Founders Financial Securities LLC and the Freedom Capital Management Strategies investment strategies are subject to risks, including general market risk, currency fluctuations, economic conditions, and strategy-specific risks."]},
];
/* "Internal Advisor Use Only" line — bold, directly above the compliance disclaimer in the footer (every page) */
function ensureFooterNote(){
  const disc=document.querySelector(".doc-footer .disc"); if(!disc) return;
  let n=document.getElementById("useonly");
  if(!n){ n=document.createElement("p"); n.id="useonly"; n.className="useonly-foot"; n.textContent=USE_ONLY_SHORT; disc.parentNode.insertBefore(n, disc); }
}
/* Standalone print-ready page (opens in a new tab) — carries the full disclosures */
function buildPrintableHTML(p, client){
  const segs=p.holdings.filter(h=>h.weight>0.0001);
  const proposed=p.blended==null?null:Math.round(p.blended);
  const rows=segs.map(h=>`<tr><td>${esc(displayName(h.name))}</td><td class="n">${money(h.dollars)}</td></tr>`).join("");
  const assetRows=aggregateAssetClasses(segs).map(s=>`<tr><td>${esc(s.label)}</td><td class="n">${pctLabel(s.weight)}</td></tr>`).join("");
  const rvw=reviewRows().map(([k,v])=>`<tr><td class="k">${esc(k)}</td><td class="v">${esc(String(v))}</td></tr>`).join("");
  const descs=segs.map(h=>`<div class="d"><div class="dh">${esc(displayName(h.name))}</div><div class="db">${esc(descOf(h.name))}</div></div>`).join("");
  const disc=DISCLOSURES.map(s=>`<div class="sec">${s.h?`<div class="sh">${esc(s.h)}</div>`:""}${s.b.map(par=>`<p>${esc(par)}</p>`).join("")}</div>`).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Strategy Allocation — ${esc(client.clientName||"")}</title>
  <style>
   *{box-sizing:border-box} body{font-family:Arial,'Segoe UI',sans-serif;color:#1b2436;margin:0;background:#fff}
   .useonly{background:#c0432f;color:#fff;text-align:center;font-weight:700;font-size:12px;letter-spacing:.04em;padding:8px 12px}
   .wrap{max-width:760px;margin:0 auto;padding:22px 34px 40px}
   .toolbar{text-align:right;margin-bottom:10px}
   .pbtn{background:#061d39;color:#fff;border:0;border-radius:8px;padding:10px 18px;font-size:13px;font-weight:700;cursor:pointer}
   .hint{color:#6b7891;font-size:11px;margin-left:10px}
   .brand{font-weight:800;color:#061d39;font-size:22px;margin:6px 0 0} .brandsub{color:#061d39;font-size:11px;margin-bottom:14px}
   h1{color:#061d39;font-size:20px;margin:14px 0 2px}
   .client{color:#061d39;font-weight:700;font-size:16px;margin:16px 0 2px} .meta{color:#6b7891;font-size:12px;margin:0}
   .sec-title{color:#061d39;font-size:15px;font-weight:700;margin:20px 0 6px;border-top:1px solid #d8e2ec;padding-top:12px}
   table{width:100%;border-collapse:collapse;font-size:13px}
   th{text-align:left;color:#6b7891;font-size:10px;text-transform:uppercase;letter-spacing:.05em;border-bottom:1px solid #d8e2ec;padding:6px}
   td{padding:7px 6px;border-bottom:1px solid #eef2f7} td.n,th.n{text-align:right} td.ctr,th.ctr{text-align:center}
   .rvw{width:100%;border-collapse:collapse;font-size:12px} .rvw td{padding:6px 6px;border-bottom:1px solid #eef2f7;vertical-align:top}
   .rvw td.k{color:#6b7891;width:44%;font-weight:600} .rvw td.v{color:#1b2436}
   tr.tot td{font-weight:700;color:#061d39;border-top:2px solid #6b7891}
   .tiles{display:flex;gap:14px;margin-top:6px} .tile{flex:1;border:1px solid #d8e2ec;border-radius:8px;padding:12px;text-align:center}
   .tlabel{color:#425068;font-size:11px;font-weight:600} .tval{color:#061d39;font-weight:800;font-size:30px}
   .d{margin:0 0 10px} .dh{font-weight:700;color:#061d39;font-size:13px} .db{color:#425068;font-size:12px;line-height:1.5}
   .reco{font-style:italic;color:#6b7891;font-size:12px;margin:12px 0}
   .disc{margin-top:20px;border-top:2px solid #061d39;padding-top:12px}
   .disc .dtitle{font-weight:800;color:#c0432f;font-size:13px;margin-bottom:8px}
   .disc .sec{margin:0 0 10px} .disc .sh{font-weight:700;color:#061d39;font-size:12px;margin-bottom:2px}
   .disc p{font-size:10.5px;line-height:1.5;color:#425068;margin:0 0 6px}
   .wm{position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:0;display:flex;align-items:center;justify-content:center;overflow:hidden}
   .wm span{transform:rotate(-32deg);font-size:52px;font-weight:800;color:rgba(192,67,47,.10);letter-spacing:.06em;white-space:nowrap;text-align:center;line-height:1.5}
   .wrap{position:relative;z-index:1}
   @media print{.toolbar{display:none} .useonly,.wm span{-webkit-print-color-adjust:exact;print-color-adjust:exact} .disc{break-inside:auto}}
  </style></head><body>
   <div class="wm"><span>Internal Advisor Use Only<br>Not Approved for Client Facing Use</span></div>
   <div class="useonly">${esc(USE_ONLY_PDF_TITLE)}</div>
   <div class="wrap">
     <div class="toolbar"><button class="pbtn" onclick="window.print()">Print / Save as PDF</button><span class="hint">or use your browser's Print (Ctrl&#8209;P)</span></div>
     <div class="brand">FCMS</div><div class="brandsub">Freedom Capital Management Strategies</div>
     <div class="client">${esc(client.clientName||"—")}</div>
     <p class="meta">Advisor: ${esc(client.advisorName||"—")}</p>
     <p class="meta">Date: ${esc(fmtDate(client.date)||"—")}</p>
     <h1>Strategy Allocation</h1>
     <table><thead><tr><th>Strategy</th><th class="n">$ Allocation</th></tr></thead>
       <tbody>${rows}<tr class="tot"><td>Total</td><td class="n">${money(p.accountValue)}</td></tr></tbody></table>
     <div class="sec-title">Asset Allocation Breakdown</div>
     <table><thead><tr><th>Asset Class</th><th class="n">% Allocation</th></tr></thead><tbody>${assetRows}</tbody></table>
     <div class="sec-title">Risk Alignment</div>
     <div class="tiles"><div class="tile"><div class="tlabel">Client Risk Score</div><div class="tval">${p.recordedRiskScore==null?"—":esc(String(p.recordedRiskScore))}</div></div>
       <div class="tile"><div class="tlabel">Proposed Portfolio Risk Score</div><div class="tval">${proposed==null?"—":proposed}</div></div></div>
     <div class="sec-title">Strategy Description(s)</div>${descs}
     <div class="sec-title">Review &amp; Generate Strategy Allocation</div>
     <table class="rvw"><tbody>${rvw}</tbody></table>
     <p class="reco">This is a recommendation only and can be adjusted based on the preferences of you and your client.</p>
     <div class="disc"><div class="dtitle">${esc(USE_ONLY_PDF_TITLE)}</div>${disc}</div>
   </div>
  </body></html>`;
}

/* Download PDF hand-off: fcms-print.html (opened by the Download PDF link) posts "fcms-print-ready"
   with the one-time token from its URL hash; we reply to that window only with the printable HTML. */
const PRINT_JOB={token:"", html:""};
function newPrintToken(){
  const b=new Uint8Array(16); (window.crypto||window.msCrypto).getRandomValues(b);
  return Array.prototype.map.call(b,x=>("0"+x.toString(16)).slice(-2)).join("");
}
window.addEventListener("message",e=>{
  const d=e.data;
  if(!d||d.type!=="fcms-print-ready"||!PRINT_JOB.token||d.token!==PRINT_JOB.token||!PRINT_JOB.html||!e.source) return;
  e.source.postMessage({type:"fcms-print-html", token:PRINT_JOB.token, html:PRINT_JOB.html},"*");
});

function render(p, client){
  const R=document.getElementById("result");
  if(p.redirect){
    R.innerHTML=`<div class="card">
      <h2 class="saTitle">Custom Portfolio Solutions is recommended for this account</h2>
      <p class="saLede">Click on the link below or copy and paste the URL into your browser to request a custom proposal.</p>
      <p class="urlline"><a href="${p.url}" target="_blank" rel="noopener">${esc(p.url)}</a></p>
    </div>
    <div class="sa-actions"><button type="button" class="btn ghost" id="saBack">◀ Back</button></div>`;
    return;
  }
  const segs=p.holdings.filter(h=>h.weight>0.0001);
  const proposed = p.blended==null ? null : Math.round(p.blended);   // whole number, no decimals
  let html=`<div class="card saHead">
    <h2 class="saClient">${esc(client.clientName||"—")}</h2>
    <p class="meta">Advisor: ${esc(client.advisorName||"—")}</p>
    <p class="meta">Date: ${esc(fmtDate(client.date)||"—")}</p>
    <p class="saPageTitle">Strategy Allocation</p></div>`;

  // TOP: Proposed Strategy Allocation (left) | Asset Allocation Breakdown (right)
  const stratSegs=segs.map(h=>({label:displayName(h.name), weight:h.weight}));
  const assetSegs=aggregateAssetClasses(segs);
  html+=`<div class="card"><div class="sa-grid">
    <div class="sa-col"><h2>Proposed Strategy Allocation</h2>${pieBlock(stratSegs, PALETTE)}</div>
    <div class="sa-col"><h2>Asset Allocation Breakdown</h2>${pieBlock(assetSegs, ASSET_PALETTE)}</div>
  </div></div>`;

  // MIDDLE: Strategy Allocation table (left) | Risk Alignment, tiles stacked (right)
  html+=`<div class="card"><div class="sa-grid">
    <div class="sa-col"><h2>Strategy Allocation</h2><table><thead><tr><th>Strategy</th><th class="num">$ Allocation</th></tr></thead><tbody>${
      segs.map(h=>`<tr><td>${esc(displayName(h.name))}</td><td class="num">${money(h.dollars)}</td></tr>`).join("")
    }<tr class="total"><td>Total</td><td class="num">${money(p.accountValue)}</td></tr></tbody></table></div>
    <div class="sa-col"><h2>Risk Alignment</h2><div class="tiles tiles-stack">
      <div class="tile"><div class="tlabel">Client Risk Score</div><div class="tval">${p.recordedRiskScore==null?"—":esc(String(p.recordedRiskScore))}</div></div>
      <div class="tile"><div class="tlabel">Proposed Portfolio Risk Score</div><div class="tval">${proposed==null?"—":proposed}</div></div>
    </div></div>
  </div></div>`;

  // Strategy Description(s) — name only + full description
  html+=`<div class="card"><h2>Strategy Description(s)</h2>${
    segs.map(h=>`<div class="rat"><div class="rh">${esc(displayName(h.name))}</div><div class="rb">${esc(descOf(h.name))}</div></div>`).join("")
  }</div>`;

  html+=`<p class="saFoot">This is a recommendation only and can be adjusted based on the preferences of you and your client.</p>`;
  // Download PDF is a real link (like the Investment Team link) to the companion print page;
  // the printable HTML is handed over by postMessage (see PRINT_JOB below).
  html+=`<div class="sa-actions"><button type="button" class="btn ghost" id="saBack">◀ Back</button><a class="btn primary" id="saPrint" href="fcms-print.html#t=${PRINT_JOB.token}" target="_blank" rel="opener">Download PDF ↗</a></div>`;
  R.innerHTML=html;
}
/* segs = [{label, weight}] → SVG pie. One segment draws a full circle labelled "name (100%)". */
function pieSVG(segs, pal){
  pal=pal||PALETTE;
  const total=segs.reduce((s,h)=>s+h.weight,0)||1;
  if(segs.length===1){
    const lines=wrapWords(segs[0].label+" (100%)", 18), lh=15, y0=95-((lines.length-1)*lh)/2+4;
    const tspans=lines.map((l,i)=>`<tspan x="95" y="${(y0+i*lh).toFixed(1)}">${esc(l)}</tspan>`).join("");
    return `<svg width="190" height="190" viewBox="0 0 190 190"><circle cx="95" cy="95" r="85" fill="${pal[0]}"/><text text-anchor="middle" fill="#fff" font-size="12" font-weight="700" font-family="Montserrat">${tspans}</text></svg>`;
  }
  let a=-Math.PI/2, paths="";
  segs.forEach((h,i)=>{
    const frac=h.weight/total, a2=a+frac*2*Math.PI;
    const x1=95+85*Math.cos(a),y1=95+85*Math.sin(a),x2=95+85*Math.cos(a2),y2=95+85*Math.sin(a2), large=frac>0.5?1:0;
    paths+=`<path d="M95,95 L${x1.toFixed(2)},${y1.toFixed(2)} A85,85 0 ${large} 1 ${x2.toFixed(2)},${y2.toFixed(2)} Z" fill="${pal[i%pal.length]}" stroke="#fff" stroke-width="2"/>`;
    a=a2;
  });
  return `<svg width="190" height="190" viewBox="0 0 190 190">${paths}</svg>`;
}
/* percent label for a breakdown slice: whole numbers, "<1%" for tiny slices */
const pctLabel=w=>{ const r=Math.round(w*100); return (r===0 && w>0) ? "<1%" : r+"%"; };
/* pie + legend (colour ▸ name ▸ percent) */
function pieBlock(segs, pal){
  return `<div class="pieWrap pieStack">${pieSVG(segs,pal)}<div class="legend">${
    segs.map((s,i)=>`<div class="li"><span class="sw" style="background:${pal[i%pal.length]}"></span>${esc(s.label)}<span class="pct">${pctLabel(s.weight)}</span></div>`).join("")
  }</div></div>`;
}

/* ════════════════════════ WELCOME PAGE ════════════════════════ */
const INVESTMENT_TEAM_URL="https://foundersfinancial.sharepoint.com/sites/MVO/SitePages/FCMS.aspx?csf=1&web=1&share=EYY2nI1zH9lPtXE2R2eOQLoB0AfqYMOagd1mDv2Pc42CFg&e=Dnt92Y#your-investment-team";
function introHTML(){
  return `<div class="welcome">
    <h1 class="intro-title">Strategy Allocation Builder</h1>
    <p class="intro-body">If you have any questions or would like to discuss strategy allocations in more detail, contact a member of the <a href="${INVESTMENT_TEAM_URL}" target="_blank" rel="noopener">FCMS Investment Team</a>.</p>
    <div class="welcome-actions"><button class="btn primary" id="beginBuild" type="button">Begin ▶</button></div>
  </div>`;
}
function injectAppStyles(){
  if(document.getElementById("app-css")) return;
  const s=document.createElement("style"); s.id="app-css";
  s.textContent=`
  @media screen{
    .page-bg{padding:14px;min-height:100vh;box-sizing:border-box}
    .doc{max-width:none;margin:0;min-height:calc(100vh - 28px);padding-bottom:120px}
    .doc-header{padding-top:42px}
    .doc-header .logo{height:98px}
    .doc-title{margin:22px 6% 8px}
    .doc-title h1{font-size:44px}
    .doc-body{padding:32px 6% 18px;font-size:20px}
    .wizard{max-width:none;margin:0}
    .results{max-width:none;margin:0}
    .progress{margin:0 0 26px}
    .progress .track{height:8px}
    .qcard{min-height:52vh}
    .qtitle{font-size:32px}
    .qhelp{font-size:19px}
    .qsub2{font-size:16px}
    input,select,textarea{font-size:23px;padding:17px 20px;border-radius:12px}
    .opt{font-size:21px;padding:20px 24px;border-radius:12px}
    .opt .ttl{font-size:22px}
    .opt .sub{font-size:16px}
    .opt input{width:24px;height:24px}
    .lvlbtn{font-size:19px;padding:14px 18px}
    .rankitem{padding:18px 24px}
    .rankitem .lbl{font-size:20px}
    .rankitem .lbl small{font-size:16px}
    .rankitem select{width:180px}
    .band{font-size:17px}
    .err{font-size:18px}
    .nav{margin-top:30px;gap:18px}
    button.btn{font-size:21px;padding:17px 32px;border-radius:12px}
    button.link{font-size:18px}
    .review dl{gap:14px 30px}
    .review dt{font-size:18px}
    .review dd{font-size:20px}
    .card{padding:26px 0}
    .card h2{font-size:27px}
    .card .meta{font-size:18px}
    table{font-size:19px}
    th{font-size:14px}
    td,th{padding:13px 12px}
    .legend{font-size:18px;min-width:300px}
    .tile .tval{font-size:54px}
    .tile .tlabel{font-size:18px}
    .saClient{font-size:32px}
    .saPageTitle{font-size:24px}
    .saTitle{font-size:30px}
    .saLede{font-size:19px}
    .intro-title{font-size:46px}
    .intro-body{font-size:24px}
    .optintro{font-size:20px}
    .rankrow{font-size:20px;padding:16px 20px}
    .rankrow .rnum{width:34px;height:34px;font-size:16px}
    .useonly-foot{font-size:15px;padding:0 6% 4px}
  }
  @media print{.doc{max-width:none}}
  .qsub2{color:var(--ink-soft);font-size:12.5px;margin:2px 0 18px}
  .infoicon{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;background:var(--blue-light);color:var(--navy);font-size:12px;font-weight:700;margin-left:10px;cursor:help;vertical-align:middle;font-family:var(--sans)}
  .riskrow{display:flex;gap:20px;align-items:stretch;flex-wrap:wrap}
  .riskcol{flex:1 1 240px}
  .rlab{font-weight:600;color:var(--ink-mid);margin-bottom:8px}
  .riskor{align-self:center;color:var(--ink-soft);font-weight:600}
  .levelbtns{display:flex;flex-direction:column;gap:8px}
  .lvlbtn{background:#fff;border:1.5px solid var(--rule);border-radius:9px;padding:11px 14px;cursor:pointer;font-family:var(--sans);color:var(--ink);text-align:left}
  .lvlbtn:hover{border-color:var(--blue)}
  .lvlbtn.on{border-color:var(--blue);background:var(--blue-light);font-weight:600}
  .tiles{display:flex;gap:18px;flex-wrap:wrap}
  .tiles.tiles-stack{flex-direction:column}
  .tiles.tiles-stack .tile{flex:0 0 auto}
  .sa-grid{display:grid;grid-template-columns:1fr 1fr;gap:34px;align-items:start}
  .sa-col h2{margin-bottom:14px}
  .pieStack{flex-direction:column;align-items:flex-start}
  .pieStack .legend{min-width:0;width:100%}
  @media screen and (max-width:900px){.sa-grid{grid-template-columns:1fr}}
  .tile{flex:1 1 220px;border:1.5px solid var(--rule);border-radius:12px;padding:20px;text-align:center;background:#fff}
  .tile .tlabel{color:var(--ink-mid);font-size:13px;font-weight:600}
  .tile .tval{font-family:var(--serif);font-weight:700;color:var(--navy);font-size:42px;line-height:1.1;margin-top:8px}
  .saHead .meta{margin-top:6px}
  .saClient{font-family:var(--serif);font-weight:700;color:var(--navy);margin:0}
  .saPageTitle{font-family:var(--serif);font-weight:700;color:var(--navy);margin-top:12px}
  .saTitle{font-family:var(--serif);font-weight:700;color:var(--navy);margin:0 0 6px}
  .saLede{color:var(--ink-mid);margin:6px 0}
  .urlline a{color:var(--blue);font-weight:700;word-break:break-all}
  .saFoot{color:var(--ink-soft);font-style:italic;font-size:12.5px;margin-top:12px}
  .rat{margin:0 0 16px}
  .rat .rh{font-family:var(--serif);font-weight:700;color:var(--navy);font-size:15px}
  .rat .rb{color:var(--ink-mid);font-size:13px;margin-top:3px;line-height:1.55}
  .welcome{max-width:780px;margin:0 auto;text-align:center;padding:26px 0;min-height:45vh;display:flex;flex-direction:column;justify-content:center}
  .intro-title{font-family:var(--serif);font-weight:700;color:var(--navy);font-size:34px;margin:14px 0 26px}
  .intro-body{color:var(--ink-mid);font-size:18px;line-height:1.6;margin:26px auto 0;max-width:720px}
  .intro-body a{color:var(--blue);font-weight:700}
  .welcome-actions{display:flex;justify-content:center;margin-top:36px}
  .optintro{color:var(--ink-mid);line-height:1.6}
  .useonly-foot{text-align:right;font-weight:700;font-style:normal;color:var(--navy);font-size:11.5px;line-height:1.5;margin:0;padding:0 46px 4px}
  .sa-actions{display:flex;justify-content:space-between;align-items:center;gap:14px;margin-top:26px}
  .ranklist{display:flex;flex-direction:column;gap:10px}
  .rankrow{display:flex;align-items:center;gap:14px;padding:14px 16px;border:1.5px solid var(--rule);border-radius:10px;background:#fff;cursor:grab;user-select:none}
  .rankrow:hover{border-color:var(--blue)}
  .rankrow.dragging{opacity:.5;border-color:var(--blue);background:var(--blue-light)}
  .rankrow .rnum{flex:0 0 auto;width:28px;height:28px;border-radius:50%;background:var(--navy);color:#fff;font-weight:700;display:flex;align-items:center;justify-content:center;font-size:14px}
  .rankrow .rgrip{color:var(--ink-soft);font-size:18px;line-height:1}
  .rankrow .rlbl{font-weight:600;color:var(--ink)}
  .riskinput{margin-top:2px}
  a.btn{display:inline-block;text-decoration:none;text-align:center;font-family:var(--sans);font-weight:600;font-size:15px;padding:12px 22px;border-radius:9px;border:1.5px solid transparent;cursor:pointer}
  a.btn.primary{background:var(--navy);color:#fff} a.btn.primary:hover{background:var(--navy-mid)}
  @media screen{a.btn{font-size:21px;padding:17px 32px;border-radius:12px}}
  @media print{.sa-actions{display:none}}
  .intro{animation:introFade .3s ease}
  @keyframes introFade{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
  @media print{.welcome-actions{display:none}}
  `;
  document.head.appendChild(s);
}
function showIntro(){
  injectAppStyles();
  const body=document.querySelector(".doc-body"); if(!body) return;
  let host=document.getElementById("intro");
  if(!host){ host=document.createElement("div"); host.id="intro"; host.className="intro"; body.appendChild(host); }
  host.innerHTML=introHTML();
  host.style.display="block";
  document.getElementById("wizard").style.display="none";
  document.getElementById("results").style.display="none";
  const dt=document.querySelector(".doc-title"); if(dt) dt.style.display="none";
  const bb=document.getElementById("beginBuild"); if(bb) bb.addEventListener("click",startWizard);
  ensureFooterNote();
  window.scrollTo(0,0);
}
function startWizard(){
  const host=document.getElementById("intro"); if(host) host.style.display="none";
  const dt=document.querySelector(".doc-title"); if(dt) dt.style.display="";
  document.getElementById("docTitle").textContent="Strategy Allocation Builder";
  document.getElementById("wizard").style.display="block";
  ensureFooterNote();
  idx=0; draw(); window.scrollTo(0,0);
}

/* ════════════════════════ WIZARD ════════════════════════ */
const A={ // answers
  clientName:"", advisorName:"", date:new Date().toISOString().slice(0,10),
  accVal:null, acctype:"", gains:"", obj:"", intent:"", realPct:0.04,
  risktype:"", riskScore:null, riskLevel:"",
  style:"No Preference",                                    // Q8  Preferred FCMS Strategy Type
  riskMit:"",                                               // Q9  Include Risk Mitigation? (No Preference/Yes/No)
  include:{mitigation:false, stock:false, dynamic:false},   // Q10 dynamic types to include
  dynNone:false,                                            // Q10 "Do not include any Dynamic Strategies"
  rankOrder:[],                                             // Q10A drag order (index 0 = rank 1)
  mgmt:"No Preference", geo:"No Preference", alts:"No",
};

/* ── routing predicates (Front End routing table) ── */
function vAcc(){ return +A.accVal||0; }
function isQ(){ return A.acctype==="Qualified"; }
function isNQ(){ return A.acctype==="Non-Qualified"; }
function growthObj(){ return A.obj==="Aggressive Growth"||A.obj==="Growth"||A.obj==="Growth & Income"; }
function q5aVisible(){ return isNQ() && vAcc()>=50000; }                 // Q5A Tax Transition — NQ >= $50k only
function gainsYes(){ return q5aVisible() && A.gains==="Yes"; }           // → Precise FP
function defaultType(){ if(isQ()) return (vAcc()>=5000 && vAcc()<125000)?"LIBERTY":"FREEDOM"; return "FREEDOM"; }
/* Q8 answer only counts while Q8 is shown; otherwise "No Preference" (keeps stale answers out) */
function effStyle(){ return showQ8() ? A.style : "No Preference"; }
function finalRoute(){
  if(A.obj==="Capital Preservation") return "LIBERTY";
  const st=effStyle();
  if(st==="ESG") return "ESG";                  // Front End rows 57-58: ESG ends the flow (Precise FP or 100% Sustainable)
  if(st==="Liberty") return "LIBERTY";
  if(st==="Freedom") return defaultType()==="LIBERTY" ? "FOUNDATION_ONLY" : "FREEDOM";   // Back End row 161 override
  return defaultType();
}
function showQ8(){    // Preferred FCMS Strategy Type (Front End rows 47-53)
  if(gainsYes()||A.obj==="Capital Preservation"||!A.obj) return false;
  const v=vAcc(); if(v<5000) return false;
  if(isNQ() && A.obj==="Income") return false;  // rows 48/53: Non-Qualified Income does not see Q8
  return v>=50000;                              // Q/NQ 5k-50k skip Q8 (Liberty→Q9, or NQ ends)
}
function showQ9(){    // Include Risk Mitigation? (Liberty route, growth objectives)
  if(!growthObj()||gainsYes()) return false;
  const v=vAcc(); if(v<5000) return false;
  if(v<50000) return false;                     // row 49: Qualified 5k-50k (Liberty) skips Q9; NQ < 50k never reaches it
  if(showQ8() && A.obj==="Aggressive Growth") return false;   // row 54: Q8 → Liberty with Aggressive Growth goes straight to Review
  return finalRoute()==="LIBERTY";
}
function showQ10(){   // Dynamic Allocation Preference (Freedom route)
  if(A.obj==="Capital Preservation"||gainsYes()||!A.obj) return false;
  const v=vAcc(); if(v<5000) return false;
  if(isNQ() && v<50000) return false;
  return finalRoute()==="FREEDOM";
}
function showFreedomOptionals(){ return showQ10(); }   // Q11-14
/* Resolved client risk score (Nitrogen score, or the score a Risk Level maps to) */
function clientScore(){
  if(A.obj==="Capital Preservation") return 20;
  if(A.risktype==="score") return A.riskScore;
  if(A.risktype==="level") return riskLabelToScore(A.riskLevel, A.obj);
  return null;
}
/* dynamic types SHOWN on Q10: account tier (rows 62-67) minus score/objective exclusions (rows 68-69) */
function offeredDynTypes(){
  const v=vAcc(), s=clientScore();
  let t;
  if(isQ()) t = v>=125000 ? ["mitigation","stock","dynamic"] : ["mitigation","dynamic"];
  else      t = v>=125000 ? ["mitigation","stock"] : ["mitigation"];
  if(A.obj==="Aggressive Growth" || (s!=null && s>=80)) t=t.filter(k=>k!=="mitigation");   // row 68
  if(s!=null && s<50) t=t.filter(k=>k!=="stock");                                           // row 69
  return t;
}
/* row 71: gray out an option when Acc_Val × intended % allocation < that strategy's minimum.
   Intended % = default Dynamic sleeve weight: 40% with one Dynamic, 20% each with two (accounts ≥ $250k). */
function dynTypeMinimum(k){
  const series=prefToSeries(k, isQ());
  return Math.max(SETTINGS.seriesMinimum[series]||0, k==="stock"?SETTINGS.dynamicStockMinimum:SETTINGS.dynamicMinimum);
}
function dynTypeBlocked(k){
  const v=vAcc(), intended = v>=250000 ? 0.20 : 0.40;
  return v*intended < dynTypeMinimum(k);
}
/* dynamic types that can actually be selected */
function allowedDynTypes(){ return offeredDynTypes().filter(k=>!dynTypeBlocked(k)); }

/* Q6 objective option descriptions (Front End column I) */
const OBJ_DESC={
  "Aggressive Growth":"Seeks greater than average potential gains or rapid growth of capital through securities and investment techniques involving substantial risks and generally higher transaction costs.",
  "Growth":"Investment portfolio primarily focused on capital appreciation with little emphasis on income through dividends and interest.",
  "Growth & Income":"Investment portfolio that seeks both capital appreciation as well as dividend and interest income.",
  "Income":"Investment portfolio focused on the continued receipt and steady stream of income through dividends and interest with little emphasis on capital appreciation.",
  "Capital Preservation":"Investment portfolio focused on maintaining the accounts value through investments techniques involving minimal risk.",
};
const INTENT_DESC={
  "Current Yield":"Diversified portfolios of income producing assets focused on generating current yield.",
  "Total Return":"Equity-biased strategies designed to support annual portfolio distributions to meet income needs over the long-term.",
};
const REAL_INCOME_DESC={
  "0.04":"An equity-biased strategy designed to support a 4% annual portfolio distribution rate over the long-term.",
  "0.05":"An equity-biased strategy designed to support a 5% annual portfolio distribution rate over the long-term.",
  "0.06":"An equity-biased strategy designed to support a 6% annual portfolio distribution rate over the long-term.",
};
const FREEDOM_STYLE_DESC={
  "Foundation":"Long-term, strategically managed portfolios providing globally diversified exposure to capital markets.",
  "Dynamic":"Active strategies seeking to add value through enhanced risk mitigation, dynamic asset allocation, or active stock selection.",
};
/* Q10 dynamic preference options (descriptions from Front End column I) */
const PREF_ORDER=["mitigation","stock","dynamic"];
const PREF_META={
  mitigation:{label:"Risk Mitigation",           sub:"These strategies allocate to funds that employ hedging techniques with an enhanced emphasis on reducing downside risk."},
  stock:     {label:"Individual Stock Selection", sub:"These strategies seek to add value through an active process for selecting individual stocks."},
  dynamic:   {label:"Dynamic Asset Allocation",   sub:"These strategies seek to add value through a dynamic asset allocation process that responds to changing market conditions."},
};

/* STEP DEFINITIONS (title/subtitle/sub-subtitle verbatim from Front End) */
const STEPS=[
  {k:"clientName", title:"Client Name",
   body:()=>textInput("clientName","Client name"), get:el=>A.clientName=el.value.trim(),
   valid:()=>A.clientName?"":"Please answer this question to continue."},
  {k:"advisorName", title:"Advisor Name",
   body:()=>textInput("advisorName","Advisor name"), get:el=>A.advisorName=el.value.trim(),
   valid:()=>A.advisorName?"":"Please answer this question to continue."},
  {k:"date", title:"Proposal Date",
   body:()=>`<input type="date" id="i" value="${A.date}">`, get:el=>A.date=el.value,
   valid:()=>A.date?"":"Please answer this question to continue."},
  {k:"accVal", title:"Estimated Account Value",
   body:()=>`<div class="prefix"><span>$</span><input type="text" inputmode="numeric" id="i" placeholder="e.g. 250,000" value="${A.accVal!=null?fmt(A.accVal):""}"></div>`,
   get:el=>{const n=el.value.replace(/[^0-9]/g,""); A.accVal=n?+n:null;}, valid:()=>(A.accVal>0)?"":"Please answer this question to continue."},
  {k:"acctype", title:"Account Type",
   body:()=>optList("acctype",[["Qualified"],["Non-Qualified"]]),
   valid:()=>A.acctype?"":"Please answer this question to continue."},
  {k:"gains", title:"Tax Transition",
   sub:"Is this an existing account with unrealized capital gains that should be transitioned tax efficiently?",
   visible:()=>q5aVisible(),
   body:()=>optList("gains",[["Yes"],["No"]]), valid:()=>A.gains?"":"Please answer this question to continue."},
  {k:"obj", title:"Investment Objective",
   visible:()=>!gainsYes(),
   body:()=>optList("obj",[["Aggressive Growth"],["Growth"],["Growth & Income"],["Income"],["Capital Preservation"]].map(o=>[o[0],o[0],OBJ_DESC[o[0]]]),null,true,true),
   valid:()=>A.obj?"":"Please answer this question to continue."},
  {k:"intent", title:"Income Strategy Focus",
   visible:()=>A.obj==="Income" && !gainsYes(),
   body:()=>optList("intent",[["Current Yield","Current Yield",INTENT_DESC["Current Yield"]],["Total Return","Total Return",INTENT_DESC["Total Return"]]]),
   valid:()=>A.intent?"":"Please answer this question to continue."},
  {k:"pct", title:"Select Real Income Portfolio",
   visible:()=>A.obj==="Income" && A.intent==="Total Return" && !gainsYes(),
   body:()=>optList("realPct",[["0.04","Real Income 4%",REAL_INCOME_DESC["0.04"]],["0.05","Real Income 5%",REAL_INCOME_DESC["0.05"]],["0.06","Real Income 6%",REAL_INCOME_DESC["0.06"]]],x=>parseFloat(x)),
   valid:()=>A.realPct?"":"Please answer this question to continue."},
  {k:"risk", title:"Client Risk Score",
   sub:"Enter a nitrogen score OR choose a risk level",
   visible:()=>!gainsYes() && A.obj!=="Capital Preservation" && !!A.obj,
   body:()=>riskBody(), get:()=>{}, valid:()=>riskValid()},
  {k:"style", title:"Preferred FCMS Strategy Type",
   visible:()=>showQ8(),
   body:()=>optList("style",[["No Preference"],["Freedom","Freedom Strategies"],["Liberty","Liberty Portfolios"],["ESG","ESG/Sustainable"]]), valid:()=>""},
  {k:"riskMit", title:"Include Risk Mitigation?",
   sub:"Allocate to funds that employ hedging techniques with an enhanced emphasis on reducing risk.",
   visible:()=>showQ9(),
   body:()=>optList("riskMit",[["No Preference"],["Yes"],["No"]]), valid:()=>A.riskMit?"":"Please answer this question to continue."},
  {k:"dynpref", title:"Dynamic Allocation Preference",
   sub:"Indicate which of the following Dynamic strategy types you would like to include",
   sub2:"You must select at least one of the options below",
   visible:()=>showQ10(), body:()=>dynPrefBody(), get:()=>{}, valid:()=>dynPrefValid()},
  {k:"rankinc", title:"Rank Your Dynamic Selections",
   visible:()=>showQ10() && !A.dynNone && includedPrefs().length>=2, body:()=>rankIncBody(), get:()=>{}, valid:()=>rankIncValid()},
  {k:"optintro", title:"Optional Preferences",                // breakpoint page before the optional questions (Q11-14)
   visible:()=>showFreedomOptionals(), body:()=>optIntroBody(), get:()=>{}, valid:()=>""},
  {k:"mgmt", title:"Preferred Allocation Style",
   visible:()=>showFreedomOptionals(),
   body:()=>optList("mgmt",[["No Preference"],["Foundation","Freedom Foundation",FREEDOM_STYLE_DESC["Foundation"]],["Dynamic","Freedom Dynamic",FREEDOM_STYLE_DESC["Dynamic"]]]), valid:()=>""},
  {k:"geo", title:"Geographic Exposure Preference",
   visible:()=>showFreedomOptionals(),
   body:()=>optList("geo",[["No Preference"],["Global"],["Domestic"]]), valid:()=>""},
  {k:"alts", title:"Include Alternatives?",
   visible:()=>showFreedomOptionals(),
   body:()=>optList("alts",[["No"],["Low","Yes- Low (5% Allocation)"],["Med","Yes- Medium (10% Allocation)"],["High","Yes- High (20% Allocation)"]]), valid:()=>""},
  {k:"review", title:"Review and Generate Strategy Allocation",
   body:()=>reviewBody(), get:()=>{}, valid:()=>""},
];

/* body builders */
function textInput(key,ph){ return `<input type="text" id="i" placeholder="${esc(ph)}" value="${esc(A[key]||"")}">`; }
function optList(key, opts, xform, info, hideSub){
  return `<div class="opts" data-key="${key}"${xform?' data-xform="1"':''}>`+opts.map(o=>{
    const val=o[0], label=o[1]||o[0], sub=o[2]||"";
    const cur=String(A[key]);
    const sel=(cur===val || (xform&&parseFloat(cur)===parseFloat(val)))?"sel":"";
    const ico=(info&&sub)?`<span class="infoicon" title="${esc(sub)}">i</span>`:"";
    return `<label class="opt ${sel}"><input type="radio" name="opt" value="${esc(val)}" ${sel?"checked":""}><span><span class="ttl">${esc(label)}${ico}</span>${(sub&&!hideSub)?`<span class="sub">${esc(sub)}</span>`:""}</span></label>`;
  }).join("")+`</div>`;
}
const LEVEL_LABEL={High:"High",  "Moderate Plus":"Moderate Plus", Moderate:"Moderate", Low:"Low"};
function riskBody(){
  const band=objBand(A.obj, A.intent, A.realPct);
  const levels=band.levels;
  if(A.riskLevel && !levels.includes(A.riskLevel)) A.riskLevel="";
  const mode=A.risktype==="level"?"level":"score";   // toggle view; defaults to Nitrogen Score
  const input = mode==="score"
    ? `<input type="number" id="i" min="${band.min}" max="${band.max}" step="1" placeholder="${band.min}–${band.max}" value="${A.risktype==="score"?(A.riskScore??""):""}">`
    : `<div class="levelbtns" id="levelbtns">${levels.map(l=>`<button type="button" class="lvlbtn ${A.risktype==="level"&&A.riskLevel===l?"on":""}" data-l="${esc(l)}">${esc(LEVEL_LABEL[l])}</button>`).join("")}</div>`;
  const sub = mode==="score"
    ? `Valid Range For ${esc(A.obj)} Investment Objective: ${band.min}–${band.max}`
    : `Valid Levels For ${esc(A.obj)} Investment Objective: ${esc(levels.join(", "))}`;
  return `<div class="seg" id="rtseg">
      <button type="button" data-t="score" class="${mode==="score"?"on":""}">Nitrogen Score</button>
      <button type="button" data-t="level" class="${mode==="level"?"on":""}">Risk Level</button></div>
    <div class="riskinput">${input}</div>
    <div class="band">${sub}</div>`;
}
/* Back End row 265 — printed verbatim */
const RISK_RANGE_MSG="Risk score falls outside of approved range for the selected investment objective. Please either update the investment objective on the prior screen or change the risk score to a number within the approved range.";
function riskValid(){
  const band=objBand(A.obj, A.intent, A.realPct);
  if(A.risktype==="score"){
    if(!(A.riskScore>=0)) return "Enter a Nitrogen Score or choose a Risk Level.";
    if(A.riskScore<band.min||A.riskScore>band.max) return RISK_RANGE_MSG;
  } else if(A.risktype==="level"){
    if(!A.riskLevel) return "Enter a Nitrogen Score or choose a Risk Level.";
    if(!band.levels.includes(A.riskLevel)) return RISK_RANGE_MSG;
  } else {
    return "Enter a Nitrogen Score or choose a Risk Level.";
  }
  return "";
}
function includedPrefs(){ return allowedDynTypes().filter(k=>A.include[k]); }   // only currently-offered, checked types
/* Q10 Dynamic Allocation Preference — tier-restricted types + "Do not include any Dynamic Strategies" */
function dynPrefBody(){
  let html=`<div class="opts inclist" id="inclist">`;
  html+=offeredDynTypes().map(k=>{ const m=PREF_META[k]; const blocked=dynTypeBlocked(k); const on=(!A.dynNone && !blocked && A.include[k]);
    const note=blocked?`<span class="sub">Not available — below the ${money(dynTypeMinimum(k))} strategy minimum for this account value.</span>`:"";
    return `<label class="opt incopt ${on?"sel":""}${blocked?" disabled":""}" data-k="${k}"${blocked?' style="opacity:.45;cursor:not-allowed"':""}><input type="checkbox" ${on?"checked":""}${blocked?" disabled":""}><span><span class="ttl">${esc(m.label)}<span class="infoicon" title="${esc(m.sub)}">i</span></span>${note}</span></label>`;
  }).join("");
  html+=`<label class="opt incopt ${A.dynNone?"sel":""}" data-k="__none"><input type="checkbox" ${A.dynNone?"checked":""}><span><span class="ttl">Do not include any Dynamic Strategies</span></span></label>`;
  return html+`</div>`;
}
function dynPrefValid(){ if(A.dynNone) return ""; return includedPrefs().length>=1 ? "" : "You must select at least one of the options below"; }
/* keep A.rankOrder in sync with the included options (prune removed, append new) */
function syncRankOrder(){
  const inc=includedPrefs();
  A.rankOrder=(A.rankOrder||[]).filter(k=>inc.includes(k));
  inc.forEach(k=>{ if(!A.rankOrder.includes(k)) A.rankOrder.push(k); });
  return A.rankOrder;
}
/* Q8A — drag-to-rank; top of the list is most important (1) */
function rankIncBody(){
  const order=syncRankOrder();
  return `<div class="ranklist" id="ranklist">`+order.map((k,i)=>{
    const m=PREF_META[k];
    return `<div class="rankrow" draggable="true" data-k="${k}"><span class="rnum">${i+1}</span><span class="rgrip" aria-hidden="true">⠿</span><span class="rlbl">${esc(m.label)}</span></div>`;
  }).join("")+`</div><div class="band">Drag the options to reorder — the option at the top is most important (1).</div>`;
}
function rankIncValid(){ return ""; }   // order always defined once options are included
function orderedRanks(){
  const inc=includedPrefs();
  if(inc.length<=1) return inc;
  return syncRankOrder().slice();
}
function getDragAfterElement(container, y){
  const els=[].slice.call(container.querySelectorAll(".rankrow:not(.dragging)"));
  let best={offset:-Infinity, el:null};
  els.forEach(child=>{ const box=child.getBoundingClientRect(); const offset=y-box.top-box.height/2; if(offset<0 && offset>best.offset) best={offset, el:child}; });
  return best.el;
}
function optIntroBody(){
  return `<div class="optintro">
    <p>The following questions provide you the opportunity to fine-tune the strategy allocation based on the preferences of you and your client.</p>
  </div>`;
}

/* Display helpers for the Review summary (labels verbatim from Front End titles) */
const STYLE_LABEL={"No Preference":"No Preference","Freedom":"Freedom Strategies","Liberty":"Liberty Portfolios","ESG":"ESG/Sustainable"};
const ALTS_LABEL={"No":"No","Low":"Yes- Low (5% Allocation)","Med":"Yes- Medium (10% Allocation)","High":"Yes- High (20% Allocation)"};
function riskAnswerText(){
  if(A.obj==="Capital Preservation") return "20";
  if(A.risktype==="score") return A.riskScore!=null?String(A.riskScore):"—";
  if(A.risktype==="level") return `${A.riskLevel} (${riskLabelToScore(A.riskLevel,A.obj)})`;
  return "—";
}
const MGMT_LABEL={"No Preference":"No Preference","Foundation":"Freedom Foundation","Dynamic":"Freedom Dynamic"};
function reviewRows(){
  const rk=orderedRanks();
  const dynText = A.dynNone ? "Do not include any Dynamic Strategies"
                : rk.length ? rk.map((k,i)=>(rk.length>1?`${i+1}. `:"")+PREF_META[k].label).join("  ·  ") : "None";
  return [
    ["Client Name",A.clientName],["Advisor Name",A.advisorName],["Proposal Date",fmtDate(A.date)],
    ["Estimated Account Value",A.accVal!=null?money(A.accVal):"—"],["Account Type",A.acctype],
    ...(q5aVisible()?[["Tax Transition",A.gains]]:[]),
    ...(!gainsYes()?[["Investment Objective",A.obj]]:[]),
    ...(A.obj==="Income"?[["Income Strategy Focus",A.intent],...(A.intent==="Total Return"?[["Select Real Income Portfolio","Real Income "+(A.realPct*100)+"%"]]:[])]:[]),
    ...((!gainsYes() && A.obj!=="Capital Preservation")?[["Client Risk Score",riskAnswerText()]]:[]),
    ...(showQ8()?[["Preferred FCMS Strategy Type",STYLE_LABEL[A.style]||A.style]]:[]),
    ...(showQ9()?[["Include Risk Mitigation?",A.riskMit||"No Preference"]]:[]),
    ...(showQ10()?[["Dynamic Allocation Preference",dynText]]:[]),
    ...(showFreedomOptionals()?[
        ["Preferred Allocation Style",MGMT_LABEL[A.mgmt]||A.mgmt],
        ["Geographic Exposure Preference",A.geo],
        ["Include Alternatives?",ALTS_LABEL[A.alts]||A.alts]]:[]),
  ];
}
function reviewBody(){
  return `<div class="review"><dl>${reviewRows().map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(String(v))}</dd>`).join("")}</dl></div>`;
}

/* wizard controller */
let idx=0;
function visibleSteps(){ return STEPS.filter(s=> !s.visible || s.visible()); }
function currentStep(){ return visibleSteps()[idx]; }
function evalMaybe(x){ return typeof x==="function"?x():x; }

function draw(){
  const vs=visibleSteps();
  if(idx>=vs.length) idx=vs.length-1;
  const s=vs[idx];
  document.getElementById("qnum").textContent="";
  document.getElementById("qtitle").textContent=s.title;
  const sub=evalMaybe(s.sub), sub2=evalMaybe(s.sub2);
  const help=document.getElementById("qhelp");
  help.innerHTML=(sub?`<span class="qsub">${esc(sub)}</span>`:"")+(sub2?`<span class="qsub2" style="display:block">${esc(sub2)}</span>`:"");
  help.style.display=(sub||sub2)?"block":"none";
  document.getElementById("qbody").innerHTML=s.body();
  document.getElementById("qerr").textContent="";
  wireStep(s);
  const isLast=s.k==="review";
  document.getElementById("next").textContent=isLast?"Generate Allocation ▶":s.k==="optintro"?"Continue ▶":"Next ▶";
  document.getElementById("back").style.visibility=idx===0?"hidden":"visible";
  const fill=vs.length>1?((idx)/(vs.length-1))*100:0;
  document.getElementById("pfill").style.width=fill+"%";
  document.getElementById("pstep").textContent="";
  document.getElementById("pcount").textContent="";
  const first=document.querySelector("#qbody #i"); if(first) first.focus();
}
function wireStep(s){
  const body=document.getElementById("qbody");
  body.querySelectorAll(".opts").forEach(g=>{
    const key=g.dataset.key, xf=g.dataset.xform;
    g.addEventListener("change",e=>{
      const val=e.target.value; A[key]= xf?parseFloat(val):val;
      g.querySelectorAll(".opt").forEach(o=>o.classList.toggle("sel",o.querySelector("input").checked));
      document.getElementById("qerr").textContent="";
    });
  });
  // account value — live thousands separators
  if(s.k==="accVal"){
    const el=body.querySelector("#i");
    if(el) el.addEventListener("input",()=>{ const n=el.value.replace(/[^0-9]/g,""); A.accVal=n?+n:null; el.value=n?fmt(+n):""; });
  }
  // Q7 risk — toggle between Nitrogen Score box and Risk Level buttons
  if(s.k==="risk"){
    const seg=document.getElementById("rtseg");
    if(seg) seg.querySelectorAll("button").forEach(b=> b.addEventListener("click",()=>{
      A.risktype=b.dataset.t;
      if(A.risktype==="score") A.riskLevel=""; else A.riskScore=null;
      draw();
    }));
    const si=body.querySelector("#i");
    if(si){
      // No auto-correction: an out-of-range score is caught on Next with the Back End row 265 message
      si.addEventListener("input",()=>{
        if(si.value===""){ A.riskScore=null; return; }
        A.risktype="score"; A.riskLevel="";
        A.riskScore=Math.round(+si.value); document.getElementById("qerr").textContent="";
      });
    }
    body.querySelectorAll(".lvlbtn").forEach(b=> b.addEventListener("click",()=>{
      A.risktype="level"; A.riskLevel=b.dataset.l; A.riskScore=null;
      body.querySelectorAll(".lvlbtn").forEach(x=>x.classList.toggle("on",x===b));
      document.getElementById("qerr").textContent="";
    }));
  }
  // Q10 dynamic-preference toggles ("Do not include" is mutually exclusive with the strategy types)
  body.querySelectorAll("#inclist .incopt input").forEach(inp=> inp.addEventListener("change",e=>{
    const k=e.target.closest(".incopt").dataset.k, on=e.target.checked;
    if(k==="__none"){ A.dynNone=on; if(on){ A.include={mitigation:false,stock:false,dynamic:false}; A.rankOrder=[]; } }
    else { A.include[k]=on; if(on) A.dynNone=false; }
    body.innerHTML=s.body(); wireStep(s);
    document.getElementById("qerr").textContent="";
  }));
  // Q8A drag-to-rank
  const list=document.getElementById("ranklist");
  if(list){
    list.querySelectorAll(".rankrow").forEach(row=>{
      row.addEventListener("dragstart",()=>{ row.classList.add("dragging"); });
      row.addEventListener("dragend",()=>{
        row.classList.remove("dragging");
        A.rankOrder=[].slice.call(list.querySelectorAll(".rankrow")).map(r=>r.dataset.k);
        body.innerHTML=s.body(); wireStep(s);   // refresh the 1/2/3 badges
      });
    });
    list.addEventListener("dragover",e=>{
      e.preventDefault();
      const dragging=list.querySelector(".dragging"); if(!dragging) return;
      const after=getDragAfterElement(list, e.clientY);
      if(after==null) list.appendChild(dragging); else list.insertBefore(dragging, after);
    });
  }
}
function captureCurrent(s){
  const el=document.querySelector("#qbody #i");
  if(el && s.k==="risk"){ /* handled live */ }
  else if(el && s.get!==undefined) s.get(el);
}
function next(){
  const vs=visibleSteps(); const s=vs[idx];
  captureCurrent(s);
  const err=s.valid?s.valid():"";
  if(err){ document.getElementById("qerr").textContent=err; return; }
  if(s.k==="review"){ generate(); return; }
  idx++; draw();
}
function back(){ if(idx>0){ const s=visibleSteps()[idx]; captureCurrent(s); idx--; draw(); } }

function collectClient(){
  const risk = A.obj==="Capital Preservation" ? 20
             : A.risktype==="score" ? A.riskScore
             : riskLabelToScore(A.riskLevel, A.obj);
  const rk = A.dynNone ? [] : orderedRanks();
  return {clientName:A.clientName, advisorName:A.advisorName, date:A.date, accVal:A.accVal, acctype:A.acctype,
    gains: q5aVisible() ? A.gains : "No",
    obj:A.obj, intent:A.intent, realPct:A.realPct, riskScore:risk,
    style:effStyle(), riskMit:(showQ9()&&A.riskMit)||"No Preference", dynNone:A.dynNone,
    ranksOrdered:rk, rank1:rk[0], rank2:rk[1], rank3:rk[2],
    mgmt:A.mgmt, geo:A.geo, alts:A.alts};
}
function backToReview(){
  document.getElementById("results").style.display="none";
  document.getElementById("wizard").style.display="block";
  document.getElementById("docTitle").textContent="Strategy Allocation Builder";
  ensureFooterNote(); draw();
}
function generate(){
  const c=collectClient();
  const prop=buildProposal(c);
  PRINT_JOB.token=newPrintToken();
  PRINT_JOB.html=prop.redirect?"":buildPrintableHTML(prop,c);
  render(prop, c);
  // Back bottom-left; Download PDF is a plain link to fcms-print.html (no script needed to open it)
  const back=document.getElementById("saBack"); if(back) back.addEventListener("click",backToReview);
  document.getElementById("wizard").style.display="none";
  document.getElementById("results").style.display="block";
  document.getElementById("docTitle").textContent="Strategy Allocation Builder";
  ensureFooterNote();
  window.scrollTo(0,0);
}
document.getElementById("next").addEventListener("click",next);
document.getElementById("back").addEventListener("click",back);
(function(){ var hdr=document.querySelector(".doc-header"); if(hdr){ hdr.style.cursor="pointer"; hdr.setAttribute("title","Back to start"); hdr.addEventListener("click",showIntro); } })();
document.addEventListener("keydown",e=>{ if(e.key==="Enter" && document.getElementById("wizard").style.display!=="none"){ e.preventDefault(); next(); } });


showIntro();
