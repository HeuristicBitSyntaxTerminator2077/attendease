export interface OvertimeConfig { enabled: boolean; dailyThreshold: number; multiplier: number }
export interface OvertimeResult { regularHours: number; overtimeHours: number; totalHours: number; regularPay?: number; overtimePay?: number; totalPay?: number }
const DEFAULT_CONFIG: OvertimeConfig = { enabled: true, dailyThreshold: 8, multiplier: 1.5 }

export function calculateOvertime(workHours: number, config: OvertimeConfig = DEFAULT_CONFIG, hourlyRate?: number): OvertimeResult {
  if (!config.enabled || workHours <= config.dailyThreshold) {
    return { regularHours: workHours, overtimeHours: 0, totalHours: workHours, regularPay: hourlyRate ? workHours * hourlyRate : undefined, overtimePay: hourlyRate ? 0 : undefined, totalPay: hourlyRate ? workHours * hourlyRate : undefined }
  }
  const regularHours = config.dailyThreshold
  const overtimeHours = workHours - config.dailyThreshold
  const result: OvertimeResult = { regularHours, overtimeHours, totalHours: workHours }
  if (hourlyRate) { result.regularPay = regularHours * hourlyRate; result.overtimePay = overtimeHours * hourlyRate * config.multiplier; result.totalPay = (result.regularPay || 0) + (result.overtimePay || 0) }
  return result
}
