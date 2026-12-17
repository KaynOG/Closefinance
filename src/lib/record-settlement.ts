export function allInstallmentsSettled<T extends { paid?: boolean; received?: boolean }>(installments: readonly T[]): boolean {
  return installments.length > 0 && installments.every(installment => installment.paid === true || installment.received === true);
}
