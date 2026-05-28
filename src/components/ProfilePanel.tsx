import type { LlmConfig, UserProfile } from '../types'
import { ResumeUpload } from './ResumeUpload'
import { SectionTitle } from './SectionTitle'
import { TagInput } from './TagInput'

interface ProfilePanelProps {
  profile: UserProfile
  llm: LlmConfig
  onLlmChange: (llm: LlmConfig) => void
  onChange: (profile: UserProfile) => void
}

const SIZE_OPTIONS = [
  { value: 'startup', label: '偏好初创/小团队' },
  { value: 'balanced', label: '均衡' },
  { value: 'large', label: '偏好大厂' }
] as const

const RELOC_OPTIONS = [
  { value: 'local_only', label: '仅本地' },
  { value: 'nearby', label: '邻近城市可接受' },
  { value: 'tier1', label: '一线/New一线可接受' },
  { value: 'anywhere', label: '全国均可' }
] as const

/**
 * 用户求职档案表单
 */
export function ProfilePanel({ profile, llm, onLlmChange, onChange }: ProfilePanelProps) {
  const set = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    onChange({ ...profile, [key]: value })
  }

  const setWeight = (key: keyof UserProfile['weights'], val: number) => {
    onChange({ ...profile, weights: { ...profile.weights, [key]: val } })
  }

  const weightSum = Object.values(profile.weights).reduce((a, b) => a + b, 0)

  return (
    <div className="space-y-4">
      <ResumeUpload
        profile={profile}
        llm={llm}
        onLlmChange={onLlmChange}
        onProfileExtracted={onChange}
      />
      <div className="card">
        <SectionTitle badge="02" title="基本信息" description="用于排序折算与 AI 分析" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <div>
          <label>姓名</label>
          <input value={profile.name} onChange={(e) => set('name', e.target.value)} />
        </div>
        <div>
          <label>所在城市（用于外地性价比折算）</label>
          <input
            value={profile.homeCity}
            onChange={(e) => set('homeCity', e.target.value)}
            placeholder="如：武汉"
          />
        </div>
        <div>
          <label>学历</label>
          <input
            value={profile.education}
            onChange={(e) => set('education', e.target.value)}
            placeholder="本科 / 硕士"
          />
        </div>
        <div>
          <label>专业</label>
          <input value={profile.major} onChange={(e) => set('major', e.target.value)} />
        </div>
        <div>
          <label>毕业年份</label>
          <input
            value={profile.graduationYear}
            onChange={(e) => set('graduationYear', e.target.value)}
            placeholder="2026"
          />
        </div>
        <div className="md:col-span-2">
          <label>未来理想就业方向（排序核心①）</label>
          <input
            value={profile.careerDirection}
            onChange={(e) => set('careerDirection', e.target.value)}
            placeholder="示例：互联网产品经理 / Java 后端开发 / 数据分析师"
          />
        </div>
        </div>
      </div>

      <TagInput
        label="技能栈（与 JD 匹配）"
        tags={profile.skills}
        onChange={(skills) => set('skills', skills)}
        placeholder="示例：Java、React、Python"
      />
      <TagInput
        label="目标岗位类型"
        tags={profile.targetRoles}
        onChange={(targetRoles) => set('targetRoles', targetRoles)}
        placeholder="示例：后端实习、产品实习"
      />

      <div>
        <label>项目经历</label>
        <textarea
          rows={4}
          value={profile.projects}
          onChange={(e) => set('projects', e.target.value)}
          placeholder="简述 1-3 个与求职方向相关的项目"
        />
      </div>
      <div>
        <label>实习 / 工作经历</label>
        <textarea
          rows={3}
          value={profile.experience}
          onChange={(e) => set('experience', e.target.value)}
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label>核心优势</label>
          <textarea rows={2} value={profile.strengths} onChange={(e) => set('strengths', e.target.value)} />
        </div>
        <div>
          <label>待提升点</label>
          <textarea rows={2} value={profile.gaps} onChange={(e) => set('gaps', e.target.value)} />
        </div>
      </div>

      <div className="highlight-box">
        <SectionTitle
          badge="03"
          title="补充说明"
          description="智能排序与 AI 建议会重点参考：选岗偏好、排除项、时间限制等"
        />
        <div className="mt-3">
        <textarea
          rows={4}
          value={profile.supplementaryNotes ?? ''}
          onChange={(e) => set('supplementaryNotes', e.target.value)}
          placeholder="示例：更倾向能写进简历的核心业务，不接受纯行政打杂；希望 6 个月以上；暂不考虑外包岗位……"
          className="w-full"
        />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <label>期望月薪下限（元）</label>
          <input
            type="number"
            value={profile.expectedSalaryMin || ''}
            onChange={(e) => set('expectedSalaryMin', Number(e.target.value) || 0)}
          />
        </div>
        <div>
          <label>期望月薪上限（元）</label>
          <input
            type="number"
            value={profile.expectedSalaryMax || ''}
            onChange={(e) => set('expectedSalaryMax', Number(e.target.value) || 0)}
          />
        </div>
        <div>
          <label>公司规模偏好</label>
          <select
            value={profile.sizePreference}
            onChange={(e) => set('sizePreference', e.target.value as UserProfile['sizePreference'])}
          >
            {SIZE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>外地意愿</label>
          <select
            value={profile.relocationWillingness}
            onChange={(e) =>
              set('relocationWillingness', e.target.value as UserProfile['relocationWillingness'])
            }
          >
            {RELOC_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <h3 className="text-sm font-medium mb-1">智能排序权重（合计 {weightSum}%，建议 100%）</h3>
        <p className="text-xs text-slate-500 mb-3">
          ①② 由大模型推理打分；下方权重仅影响与薪资、地点等的综合排序
        </p>
        <div className="space-y-3">
          {(
            [
              ['careerDirectionFit', '① 理想就业方向'],
              ['businessLearning', '② 业务与成长'],
              ['salary', '薪资（次要）'],
              ['locationValue', '地点（次要）'],
              ['companySize', '公司规模（次要）']
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="flex items-center gap-3">
              <span className="w-28 text-xs text-slate-500">{label}</span>
              <input
                type="range"
                min={0}
                max={50}
                value={profile.weights[key]}
                onChange={(e) => setWeight(key, Number(e.target.value))}
                className="flex-1 weight-range shadow-none"
                style={{ ['--range-pct' as string]: `${(profile.weights[key] / 50) * 100}%` }}
              />
              <span className="w-10 text-right text-sm">{profile.weights[key]}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
