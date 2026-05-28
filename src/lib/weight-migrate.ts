import type { ScoreWeights } from '../types'

/** 新版默认权重：方向 50% + 业务成长 40% + 其他 10% */
export const DEFAULT_WEIGHTS: ScoreWeights = {
  careerDirectionFit: 50,
  businessLearning: 40,
  salary: 5,
  locationValue: 5,
  companySize: 0
}

/** 旧版权重字段（兼容迁移） */
interface LegacyWeights {
  skillMatch?: number
  directionFit?: number
  salary?: number
  locationValue?: number
  companySize?: number
}

/**
 * 将旧版权重迁移为新版字段
 */
export function migrateWeights(raw?: Partial<ScoreWeights> & LegacyWeights): ScoreWeights {
  if (!raw) return { ...DEFAULT_WEIGHTS }
  if (typeof raw.careerDirectionFit === 'number') {
    return { ...DEFAULT_WEIGHTS, ...raw }
  }
  const skill = raw.skillMatch ?? 0
  const direction = raw.directionFit ?? 0
  return {
    careerDirectionFit: Math.min(60, direction + Math.round(skill * 0.4)),
    businessLearning: Math.min(50, Math.round(skill * 0.5) + 20),
    salary: raw.salary ?? 10,
    locationValue: raw.locationValue ?? 10,
    companySize: raw.companySize ?? 5
  }
}
