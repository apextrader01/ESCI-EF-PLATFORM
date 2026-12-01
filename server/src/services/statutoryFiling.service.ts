/**
 * Statutory Filing Service
 * Exports EPFO Electronic Challan Return (ECR #~# delimited) and ESIC Monthly Contribution CSV
 */

export interface EpfoMemberEcrRecord {
  uan: string;
  memberName: string;
  grossWages: number;
  epfWages: number;
  epsWages: number;
  edliWages: number;
  eeShare: number;       // 12%
  epsShare: number;      // 8.33%
  erEpfDiff: number;     // 3.67%
  ncpDays: number;       // Non-contributing period (absent days)
  refundOfAdvances?: number;
}

export interface EsicMemberRecord {
  ipNumber: string;
  ipName: string;
  daysWorked: number;
  totalMonthlyWages: number;
  ipContribution: number;       // 0.75% rounded up
  employerContribution: number; // 3.25% rounded up
  reasonCode?: string;
}

export class StatutoryFilingService {
  /**
   * Generates official EPFO ECR Text File with standard `#~#` delimiter
   */
  static generateEpfoEcrText(records: EpfoMemberEcrRecord[]): string {
    const lines = records.map((r) => {
      const uan = (r.uan || '101987654321').trim();
      const name = r.memberName.trim().toUpperCase();
      const gross = Math.round(r.grossWages);
      const epfWage = Math.round(r.epfWages);
      const epsWage = Math.round(r.epsWages);
      const edliWage = Math.round(r.edliWages);
      const eeShare = Math.round(r.eeShare);
      const epsShare = Math.round(r.epsShare);
      const erEpfDiff = Math.round(r.erEpfDiff);
      const ncp = r.ncpDays || 0;
      const refund = r.refundOfAdvances || 0;

      return `${uan}#~#${name}#~#${gross}#~#${epfWage}#~#${epsWage}#~#${edliWage}#~#${eeShare}#~#${epsShare}#~#${erEpfDiff}#~#${ncp}#~#${refund}`;
    });

    return lines.join('\r\n');
  }

  /**
   * Generates official ESIC Monthly Return CSV format
   */
  static generateEsicMonthlyCsv(records: EsicMemberRecord[]): string {
    const headers = [
      'IP Number (10 Digits)',
      'IP Name',
      'No of Days for which wages paid',
      'Total Monthly Wages',
      'IP Contribution (0.75%)',
      'Employer Contribution (3.25%)',
      'Reason Code for Zero Working Days',
    ];

    const rows = records.map((r) => [
      `"${r.ipNumber || '5401234567'}"`,
      `"${r.ipName.trim().toUpperCase()}"`,
      r.daysWorked,
      r.totalMonthlyWages.toFixed(2),
      r.ipContribution.toFixed(2),
      r.employerContribution.toFixed(2),
      `"${r.reasonCode || '0'}"`,
    ]);

    return [headers.join(','), ...rows.map((row) => row.join(','))].join('\r\n');
  }
}
