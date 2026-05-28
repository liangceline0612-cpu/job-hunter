/**
 * 主要城市生活成本指数（以全国平均为 100）
 * 数据来源为公开统计的近似值，用于相对比较，非精确 CPI
 */
export const CITY_COL_INDEX: Record<string, number> = {
  北京: 118,
  上海: 115,
  深圳: 112,
  广州: 98,
  杭州: 95,
  南京: 88,
  成都: 82,
  武汉: 80,
  西安: 75,
  重庆: 78,
  苏州: 92,
  天津: 85,
  长沙: 76,
  郑州: 72,
  青岛: 84,
  厦门: 90,
  合肥: 74,
  无锡: 86,
  宁波: 88,
  东莞: 80,
  佛山: 78,
  大连: 82,
  沈阳: 76,
  哈尔滨: 70,
  济南: 78,
  福州: 82,
  昆明: 72,
  贵阳: 68,
  南昌: 72,
  石家庄: 70,
  太原: 68,
  兰州: 65,
  乌鲁木齐: 68,
  海口: 75,
  珠海: 88,
  常州: 82,
  温州: 85,
  嘉兴: 84,
  全国平均: 100
}

/**
 * 获取城市生活成本指数，未知城市按全国平均
 * @param city - 城市名（可含「市」后缀，会尝试模糊匹配）
 */
export function getColIndex(city: string): number {
  const normalized = city.replace(/市$/, '').trim()
  if (CITY_COL_INDEX[normalized] !== undefined) return CITY_COL_INDEX[normalized]
  for (const [name, index] of Object.entries(CITY_COL_INDEX)) {
    if (normalized.includes(name) || name.includes(normalized)) return index
  }
  return CITY_COL_INDEX['全国平均']
}

/**
 * 将目标城市薪资折算为用户所在城市的等效购买力
 * @param salary - 月薪（元）
 * @param fromCity - 岗位城市
 * @param toCity - 用户所在城市
 */
export function adjustSalaryToCity(salary: number, fromCity: string, toCity: string): number {
  const fromIndex = getColIndex(fromCity)
  const toIndex = getColIndex(toCity)
  if (fromIndex === 0) return salary
  return Math.round((salary * fromIndex) / toIndex)
}

/**
 * 判断两城是否同城或邻近（简化：同省关键词或距离感知的城市群）
 * @param home - 用户城市
 * @param jobCity - 岗位城市
 */
export function isSameOrNearbyCity(home: string, jobCity: string): boolean {
  const h = home.replace(/市$/, '').trim()
  const j = jobCity.replace(/市$/, '').trim()
  if (h === j || h.includes(j) || j.includes(h)) return true
  const clusters: string[][] = [
    ['北京', '天津', '廊坊'],
    ['上海', '苏州', '昆山', '嘉兴', '杭州'],
    ['广州', '深圳', '东莞', '佛山', '珠海'],
    ['成都', '重庆'],
    ['南京', '无锡', '常州', '苏州'],
    ['武汉', '长沙']
  ]
  for (const cluster of clusters) {
    const inHome = cluster.some((c) => h.includes(c) || c.includes(h))
    const inJob = cluster.some((c) => j.includes(c) || c.includes(j))
    if (inHome && inJob) return true
  }
  return false
}
