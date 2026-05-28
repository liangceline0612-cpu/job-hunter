import type { LlmConfig, RankedJob, UserProfile } from '../types'
import { chatCompletion, getReasoningModel } from './llm-client'

const SYSTEM_PROMPT = `你是一位资深校招/实习求职顾问。用户选岗最看重两点：①是否符合未来理想就业方向；②能否接触真实业务、学到有用技能。
务必结合档案中的「补充说明」（选岗偏好、排除项、特殊情况）给出建议，与补充说明冲突的岗位要明确提示风险。
请基于用户档案与已排序岗位，用中文输出 Markdown，结构如下：

## 能力画像简评
（2-4 句：与理想方向的契合、优势、需补强点）

## 求职方向建议
（是否应收窄或拓宽；短期 1-3 个月可提升项）

## 岗位优先级解读
（本节最重要，务必写详细。对【已排序岗位】中的每一个岗位单独成段，不得合并成一段概括。）

格式要求：每个岗位使用三级标题，例如：
### 第1名：字节跳动 · 后端开发实习

每个岗位下用 4-6 句话或要点列表，必须覆盖：
- 排名理由：综合分及在整体中的位置
- 理想方向：结合 careerDirectionFit 与分析，是否贴近用户长期目标
- 业务成长：结合 businessLearning 与 JD，能否学到硬核能力、有无打杂风险
- 补充说明：是否与用户「补充说明」中的偏好/禁忌冲突
- 投递建议：建议投 / 谨慎 / 不建议，并说明一句原因
- 面试追问：1-2 个应问业务细节的具体问题

排名靠后的岗位也要写，可略短但仍须独立成段。分高但业务虚、或与补充说明冲突的岗必须点明风险。

## 外地 vs 本地
（结合生活成本折算与搬迁意愿）

## 行动清单
（3-5 条可执行步骤：投递顺序、面试追问业务的问题等）

要求：具体、可执行；薪资数字沿用用户提供的数据。

输出格式：必须使用 ## 二级标题分节（共 5 节），不要用 \`\`\` 代码块包裹全文，不要输出 JSON。`

/**
 * 构建 LLM 用户消息
 */
function buildUserPrompt(profile: UserProfile, ranked: RankedJob[]): string {
  const profileBlock = `
【用户档案】
姓名：${profile.name || '未填'}
所在城市：${profile.homeCity}
学历：${profile.education} ${profile.major} (${profile.graduationYear})
技能：${profile.skills.join('、') || '未填'}
目标岗位：${profile.targetRoles.join('、') || '未填'}
未来理想就业方向：${profile.careerDirection}
优势：${profile.strengths}
待提升：${profile.gaps}
期望月薪：${profile.expectedSalaryMin}-${profile.expectedSalaryMax} 元
公司规模偏好：${profile.sizePreference}
外地意愿：${profile.relocationWillingness}
项目经历：
${profile.projects || '无'}
实习/工作经历：
${profile.experience || '无'}
补充说明：
${profile.supplementaryNotes?.trim() || '无'}
`

  const jobsBlock = ranked
    .slice(0, 8)
    .map(
      (r) => `
#${r.rank} ${r.job.company} - ${r.job.title}（${r.job.city}）
综合分：${r.breakdown.total} | 理想方向${r.breakdown.careerDirectionFit} 业务成长${r.breakdown.businessLearning} 薪资${r.breakdown.salary} 地点${r.breakdown.locationValue}
理想方向分析：${r.breakdown.careerInsight}
业务成长分析：${r.breakdown.learningInsight}
薪资：${r.job.salaryMin}-${r.job.salaryMax} 元/月，折算到${profile.homeCity}约 ${r.breakdown.equivalentSalaryAtHome} 元
地点：${r.breakdown.locationInsight}
JD 描述：${r.job.description.slice(0, 600) || '无'}
任职要求：${r.job.requirements.slice(0, 400) || '无'}
`
    )
    .join('\n')

  return `${profileBlock}\n【已排序岗位】\n${jobsBlock}`
}

/**
 * 调用 OpenAI 兼容 API 生成求职建议
 * @param config - LLM 配置
 * @param profile - 用户档案
 * @param ranked - 排序结果
 */
export async function fetchCareerAdvice(
  config: LlmConfig,
  profile: UserProfile,
  ranked: RankedJob[]
): Promise<string> {
  return chatCompletion(
    config,
    [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: buildUserPrompt(profile, ranked) }
    ],
    { model: getReasoningModel(config), temperature: 0.6, maxTokens: 8192 }
  )
}

/**
 * 无 API 时的本地简要建议（规则生成）
 */
export function generateLocalAdvice(profile: UserProfile, ranked: RankedJob[]): string {
  if (ranked.length === 0) {
    return '## 提示\n\n请先添加至少一个实习岗位，并完善你的个人档案。'
  }
  const top = ranked[0]
  const directionAvg =
    ranked.reduce((s, r) => s + r.breakdown.careerDirectionFit, 0) / ranked.length
  const learningAvg =
    ranked.reduce((s, r) => s + r.breakdown.businessLearning, 0) / ranked.length
  const lines: string[] = [
    '## 能力画像简评（本地规则生成）',
    '',
    directionAvg >= 70
      ? `在跟岗位与你「未来理想就业方向」整体较契合（平均 ${Math.round(directionAvg)} 分）。`
      : `与理想方向契合度一般（平均 ${Math.round(directionAvg)} 分），建议优先填清档案中的理想方向与目标岗位。`,
    learningAvg >= 65
      ? `业务成长潜力较好（平均 ${Math.round(learningAvg)} 分），多数 JD 显示能参与较实质工作。`
      : `业务成长分偏低（平均 ${Math.round(learningAvg)} 分），投递前建议面试追问具体负责模块。`,
    profile.gaps ? `\n待提升：${profile.gaps}` : '',
    '',
    '## 岗位优先级解读',
    ''
  ]
  ranked.forEach((r) => {
    lines.push(`### 第${r.rank}名：${r.job.company} · ${r.job.title}`)
    lines.push('')
    lines.push(
      `综合 ${r.breakdown.total} 分（理想方向 ${r.breakdown.careerDirectionFit}，业务成长 ${r.breakdown.businessLearning}）。${r.breakdown.careerInsight}`
    )
    lines.push('')
    lines.push(`${r.breakdown.learningInsight}`)
    lines.push('')
    lines.push(
      `地点：${r.job.city}；薪资 ${r.job.salaryMin}-${r.job.salaryMax} 元/月，折算约 ${r.breakdown.equivalentSalaryAtHome} 元。${r.breakdown.locationInsight}`
    )
    lines.push('')
    lines.push(
      `投递建议：${r.breakdown.total >= 70 ? '优先考虑投递' : r.breakdown.total >= 55 ? '可作备选，面试时重点核实业务深度' : '优先级偏低，除非暂无更好选择'}。`
    )
    lines.push('')
  })
  lines.push(
    '',
    '## 外地 vs 本地',
    '',
    top.breakdown.locationValue >= 80
      ? `首推岗位在${top.job.city}，地点维度得分高，搬迁压力相对可控。`
      : `注意：综合排名第一的 ${top.job.company} 地点得分 ${top.breakdown.locationValue}，若不接受外地需调高「地点」权重或筛选本地岗。`,
    '',
    '## 行动清单',
    '',
    '1. 按上述顺序准备一岗一版简历，突出 JD 中的关键词',
    '2. 对折算薪资低于期望的岗位，面试时重点问清转正薪资与福利',
    '3. 在设置中配置 LLM API 后可获得更个性化的深度分析'
  )
  return lines.join('\n')
}
