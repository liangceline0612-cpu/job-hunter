import { useCallback, useEffect, useState } from 'react'
import { AdvicePanel } from './components/AdvicePanel'
import { JobPanel } from './components/JobPanel'
import { ProfilePanel } from './components/ProfilePanel'
import { RankingPanel } from './components/RankingPanel'
import { addJobToList, type AddJobStatus } from './lib/job-dedupe'
import { useLlmRanking } from './hooks/useLlmRanking'
import { loadState, saveState } from './lib/storage'
import type { AppState, JobDraft, JobListing, TabId } from './types'

const TABS: { id: TabId; label: string }[] = [
  { id: 'profile', label: '我的档案' },
  { id: 'jobs', label: '实习岗位' },
  { id: 'ranking', label: '智能排序' },
  { id: 'advice', label: 'AI 建议' }
]

export default function App() {
  const [state, setState] = useState<AppState>(loadState)
  const [tab, setTab] = useState<TabId>('profile')

  useEffect(() => {
    saveState(state)
  }, [state])

  const {
    ranked,
    loading: rankingLoading,
    error: rankingError,
    needsApiKey,
    fromCache: rankingFromCache,
    refresh: refreshRanking
  } = useLlmRanking(state.profile, state.jobs, state.llm)

  const uniqueJobCount = ranked.length > 0 ? ranked.length : state.jobs.length

  const updateProfile = useCallback((profile: AppState['profile']) => {
    setState((s) => ({ ...s, profile }))
  }, [])

  const setJobDrafts = useCallback(
    (next: JobDraft[] | ((prev: JobDraft[]) => JobDraft[])) => {
      setState((s) => {
        const jobDrafts = typeof next === 'function' ? next(s.jobDrafts) : next
        return { ...s, jobDrafts }
      })
    },
    []
  )

  const addJob = useCallback((job: JobListing): AddJobStatus => {
    let status: AddJobStatus = 'added'
    setState((s) => {
      const result = addJobToList(s.jobs, job)
      status = result.status
      return { ...s, jobs: result.jobs }
    })
    return status
  }, [])

  const goRanking = useCallback(() => setTab('ranking'), [])

  const removeJob = useCallback((id: string) => {
    setState((s) => ({ ...s, jobs: s.jobs.filter((j) => j.id !== id) }))
  }, [])

  return (
    <div className="min-h-screen">
      <header className="app-header sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 pt-6 pb-5">
          <p className="header-eyebrow text-[11px] font-bold uppercase">AI Job Hunter</p>
          <h1 className="header-title text-2xl font-bold tracking-tight mt-2">AI 求职助手</h1>
          <p className="header-subtitle text-xs mt-1.5">理想方向契合 · 真实业务成长 · 智能排序与建议</p>
          <nav className="flex gap-2 mt-4 flex-wrap">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  tab === t.id ? 'tab-active' : 'tab-inactive'
                }`}
              >
                {t.label}
                {t.id === 'ranking' && uniqueJobCount > 0 && (
                  <span className="ml-1 opacity-80">({uniqueJobCount})</span>
                )}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        <div className={tab === 'profile' ? '' : 'hidden'}>
          <ProfilePanel
            profile={state.profile}
            llm={state.llm}
            onLlmChange={(llm) => setState((s) => ({ ...s, llm }))}
            onChange={updateProfile}
          />
        </div>
        <div className={tab === 'jobs' ? '' : 'hidden'}>
          <JobPanel
            jobs={state.jobs}
            drafts={state.jobDrafts}
            onDraftsChange={setJobDrafts}
            llm={state.llm}
            onLlmChange={(llm) => setState((s) => ({ ...s, llm }))}
            onAdd={addJob}
            onRemove={removeJob}
            onGoRanking={goRanking}
          />
        </div>
        <div className={tab === 'ranking' ? '' : 'hidden'}>
          <RankingPanel
            ranked={ranked}
            homeCity={state.profile.homeCity}
            loading={rankingLoading}
            error={rankingError}
            needsApiKey={needsApiKey}
            llm={state.llm}
            onLlmChange={(llm) => setState((s) => ({ ...s, llm }))}
            fromCache={rankingFromCache}
            onRefresh={refreshRanking}
          />
        </div>
        <div className={tab === 'advice' ? '' : 'hidden'}>
          <AdvicePanel
            profile={state.profile}
            ranked={ranked}
            llm={state.llm}
            onLlmChange={(llm) => setState((s) => ({ ...s, llm }))}
          />
        </div>
      </main>
    </div>
  )
}
