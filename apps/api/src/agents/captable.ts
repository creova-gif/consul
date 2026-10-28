export interface Shareholder {
  name: string;
  category: 'FOUNDER' | 'ACCELERATOR' | 'SAFE_INVESTOR' | 'OPTION_POOL' | 'SERIES_A_VC';
  shares: number;
  ownershipPercent: number;
  investedAmountUSD: number;
}

export interface SafeNoteRound {
  investorName: string;
  investmentAmountUSD: number;
  valuationCapUSD: number;
  discountRatePercent?: number; // e.g. 20 for 20% discount
  hasMfnClause: boolean;
  hasProRataRights: boolean;
}

export interface CapTableSimulationRequest {
  startupName: string;
  founders: { name: string; initialEquityPercent: number }[];
  acceleratorTerms?: {
    investmentAmountUSD: number;
    equityPercent: number; // e.g. 7%
  };
  esopPoolPercent: number; // typically 10% to 15%
  safeNotes: SafeNoteRound[];
  projectedSeriesARound?: {
    preMoneyValuationUSD: number;
    newCapitalRaiseUSD: number;
  };
}

export interface CapTableSimulationResult {
  startupName: string;
  initialShareCount: number; // e.g. 10,000,000 shares authorized
  currentRoundSharePriceUSD: number;
  totalCapitalRaisedUSD: number;
  effectivePostMoneyValuationUSD: number;
  postSafeOwnership: Shareholder[];
  projectedSeriesAOwnership?: Shareholder[];
  founderDilutionAnalysis: {
    totalFoundersOwnershipPostSafePct: number;
    totalFoundersOwnershipPostSeriesAPct?: number;
    dilutionWarning: string;
  };
  investorRightsSummary: {
    mfnHolders: string[];
    proRataHolders: string[];
  };
}

export class CapTableSimulator {
  simulateCapTable(req: CapTableSimulationRequest): CapTableSimulationResult {
    const initialShares = 10_000_000;
    let totalRaised = 0;

    // 1. Incorporate Accelerator if present
    const acceleratorPct = req.acceleratorTerms?.equityPercent ?? 0;
    const acceleratorCapital = req.acceleratorTerms?.investmentAmountUSD ?? 0;
    totalRaised += acceleratorCapital;

    // 2. Compute Post-Money SAFE Conversions
    let totalSafeCapital = 0;
    const safeOwnerships: { name: string; pct: number; amount: number }[] = [];

    // Lowest cap determines the best effective valuation if MFN triggers
    const minCap = Math.min(...req.safeNotes.map(s => s.valuationCapUSD));

    req.safeNotes.forEach(safe => {
      totalSafeCapital += safe.investmentAmountUSD;
      totalRaised += safe.investmentAmountUSD;

      // In Post-Money SAFE, ownership = Investment Amount / Valuation Cap
      const effectiveCap = safe.hasMfnClause ? minCap : safe.valuationCapUSD;
      const safePct = (safe.investmentAmountUSD / effectiveCap) * 100;
      safeOwnerships.push({
        name: safe.investorName,
        pct: parseFloat(safePct.toFixed(2)),
        amount: safe.investmentAmountUSD,
      });
    });

    const totalSafePct = safeOwnerships.reduce((sum, s) => sum + s.pct, 0);
    const esopPct = req.esopPoolPercent;

    // Remaining equity belongs to founders
    const totalNonFounderPct = acceleratorPct + totalSafePct + esopPct;
    const remainingFounderPoolPct = Math.max(100 - totalNonFounderPct, 15);

    // Build Post-SAFE Shareholder list
    const postSafeShareholders: Shareholder[] = [];

    // Distribute remaining founder pool proportionally
    const initialFounderTotal = req.founders.reduce((acc, f) => acc + f.initialEquityPercent, 0) || 100;
    req.founders.forEach(f => {
      const shareOfFounderPool = f.initialEquityPercent / initialFounderTotal;
      const finalFounderPct = parseFloat((remainingFounderPoolPct * shareOfFounderPool).toFixed(2));
      postSafeShareholders.push({
        name: f.name,
        category: 'FOUNDER',
        shares: Math.round((finalFounderPct / 100) * initialShares),
        ownershipPercent: finalFounderPct,
        investedAmountUSD: 0,
      });
    });

    if (acceleratorPct > 0) {
      postSafeShareholders.push({
        name: 'FounderOS / Accelerator',
        category: 'ACCELERATOR',
        shares: Math.round((acceleratorPct / 100) * initialShares),
        ownershipPercent: acceleratorPct,
        investedAmountUSD: acceleratorCapital,
      });
    }

    postSafeShareholders.push({
      name: 'Unallocated ESOP Pool',
      category: 'OPTION_POOL',
      shares: Math.round((esopPct / 100) * initialShares),
      ownershipPercent: esopPct,
      investedAmountUSD: 0,
    });

    safeOwnerships.forEach(s => {
      postSafeShareholders.push({
        name: s.name,
        category: 'SAFE_INVESTOR',
        shares: Math.round((s.pct / 100) * initialShares),
        ownershipPercent: s.pct,
        investedAmountUSD: s.amount,
      });
    });

    // 3. Optional Series A Projection
    let projectedSeriesAShareholders: Shareholder[] | undefined = undefined;
    let postSeriesAFoundersPct: number | undefined = undefined;

    if (req.projectedSeriesARound) {
      const preMoney = req.projectedSeriesARound.preMoneyValuationUSD;
      const seriesARaise = req.projectedSeriesARound.newCapitalRaiseUSD;
      const postMoneySeriesA = preMoney + seriesARaise;
      const seriesADilutionPct = (seriesARaise / postMoneySeriesA) * 100;
      const existingStakeRetentionFactor = 1 - seriesADilutionPct / 100;

      projectedSeriesAShareholders = postSafeShareholders.map(sh => ({
        ...sh,
        ownershipPercent: parseFloat((sh.ownershipPercent * existingStakeRetentionFactor).toFixed(2)),
      }));

      projectedSeriesAShareholders.push({
        name: 'Series A Lead Investor',
        category: 'SERIES_A_VC',
        shares: Math.round((seriesADilutionPct / 100) * initialShares),
        ownershipPercent: parseFloat(seriesADilutionPct.toFixed(2)),
        investedAmountUSD: seriesARaise,
      });

      postSeriesAFoundersPct = projectedSeriesAShareholders
        .filter(sh => sh.category === 'FOUNDER')
        .reduce((sum, sh) => sum + sh.ownershipPercent, 0);
    }

    const totalPostSafeFoundersPct = postSafeShareholders
      .filter(sh => sh.category === 'FOUNDER')
      .reduce((sum, sh) => sum + sh.ownershipPercent, 0);

    const dilutionWarning =
      totalPostSafeFoundersPct < 60
        ? 'CRITICAL DILUTION: Founders own under 60% post-seed; you will lose operational voting control after Series A.'
        : totalPostSafeFoundersPct < 70
        ? 'MODERATE DILUTION: Founder stake is within typical Seed range (65-75%), ensure disciplined valuation caps.'
        : 'HEALTHY: Founders retain strong controlling equity (>70%) going into Series A.';

    return {
      startupName: req.startupName,
      initialShareCount: initialShares,
      currentRoundSharePriceUSD: parseFloat((minCap / initialShares).toFixed(4)),
      totalCapitalRaisedUSD: totalRaised,
      effectivePostMoneyValuationUSD: minCap,
      postSafeOwnership: postSafeShareholders,
      projectedSeriesAOwnership: projectedSeriesAShareholders,
      founderDilutionAnalysis: {
        totalFoundersOwnershipPostSafePct: parseFloat(totalPostSafeFoundersPct.toFixed(2)),
        totalFoundersOwnershipPostSeriesAPct: postSeriesAFoundersPct
          ? parseFloat(postSeriesAFoundersPct.toFixed(2))
          : undefined,
        dilutionWarning,
      },
      investorRightsSummary: {
        mfnHolders: req.safeNotes.filter(s => s.hasMfnClause).map(s => s.investorName),
        proRataHolders: req.safeNotes.filter(s => s.hasProRataRights).map(s => s.investorName),
      },
    };
  }
}

export const capTableSimulator = new CapTableSimulator();
