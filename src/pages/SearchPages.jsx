import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DetailGrid, DetailPanel, FormPanel, ListPanel } from '../components/Panels'
import { formatDateTime, formatEnumLabel } from '../utils/formatters'

const emptySearchResult = {
  query: '',
  totalCount: 0,
  teams: [],
  users: [],
  workItems: [],
  handoverDocuments: [],
  personalWorkspaces: [],
  questionThreads: [],
}

export function SearchPage({
  request,
  onOpenTeam,
  onOpenUser,
  onOpenWork,
  onOpenHandover,
  onOpenWorkspace,
  onOpenQuestion,
}) {
  const [searchParams, setSearchParams] = useSearchParams()
  const committedQuery = searchParams.get('q') || ''

  const [query, setQuery] = useState(committedQuery)
  const [results, setResults] = useState(emptySearchResult)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setQuery(committedQuery)
  }, [committedQuery])

  useEffect(() => {
    let active = true

    async function loadResults() {
      if (!committedQuery.trim()) {
        setResults(emptySearchResult)
        setError('')
        setLoading(false)
        return
      }

      setLoading(true)
      setError('')

      try {
        const response = await request(`/api/search?q=${encodeURIComponent(committedQuery.trim())}`)
        if (active) {
          setResults(response)
        }
      } catch (loadError) {
        if (active) {
          setError(`검색 결과를 불러오지 못했습니다. ${loadError.message}`)
          setResults(emptySearchResult)
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadResults()

    return () => {
      active = false
    }
  }, [committedQuery])

  const categoryMetrics = useMemo(
    () => [
      ['전체 결과', results.totalCount, '질문 전에 먼저 참고할 수 있는 사내 문서 후보입니다.'],
      ['팀', results.teams.length, '관련 팀 구조와 담당 범위를 먼저 확인합니다.'],
      ['사용자', results.users.length, '누가 이 지식을 가지고 있는지 확인합니다.'],
      ['업무 공간', results.personalWorkspaces.length, '사람 중심 업무 지식 문서를 확인합니다.'],
      ['업무/인수인계/질문', results.workItems.length + results.handoverDocuments.length + results.questionThreads.length, '실무 문맥과 과거 대응 이력을 함께 찾습니다.'],
    ],
    [results],
  )

  function handleSubmit(event) {
    event.preventDefault()
    const next = query.trim()
    if (!next) {
      setSearchParams({})
      return
    }
    setSearchParams({ q: next })
  }

  return (
    <section className="section-stack">
      <FormPanel
        eyebrow="Unified Search"
        title="통합 검색"
        description="개인 업무 공간, 업무 카드, 인수인계 문서, 질문 이력을 한 번에 찾아서 나중의 LLM 답변 기반으로 이어갈 수 있게 합니다."
      >
        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="field-row">
            <label>
              <span>검색어</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="예: 정산, SSO, 전처리, 특정 사번"
              />
            </label>
          </div>
          <div className="form-actions">
            <button type="submit" className="primary-button">검색</button>
          </div>
        </form>
      </FormPanel>

      {error ? <p className="notice-banner error">{error}</p> : null}

      <section className="metric-grid">
        {categoryMetrics.map(([label, value, detail]) => (
          <article key={label} className="metric-card">
            <span>{label}</span>
            <strong>{value}</strong>
            <p>{detail}</p>
          </article>
        ))}
      </section>

      <DetailPanel
        eyebrow="Search Context"
        title={committedQuery ? `"${committedQuery}" 검색 결과` : '검색어를 입력해 시작하세요'}
        description="사람에게 바로 질문하기 전에, 이미 쌓인 사내 문서와 이력에서 먼저 답의 실마리를 찾는 단계입니다."
      >
        <DetailGrid
          items={[
            ['검색 상태', loading ? '검색 중' : committedQuery ? '검색 완료' : '대기 중'],
            ['현재 검색어', committedQuery || '없음'],
            ['전체 결과 수', `${results.totalCount}`],
          ]}
        />
      </DetailPanel>

      <section className="content-grid">
        <ListPanel eyebrow="Teams" title="관련 팀" emptyMessage="검색된 팀이 없습니다.">
          {results.teams.map((team) => (
            <button key={team.teamCode} type="button" className="interactive-card" onClick={() => onOpenTeam(team.teamCode)}>
              <div className="list-card-top">
                <strong>{team.name}</strong>
                <span>{team.teamCode}</span>
              </div>
              <p>{team.description || '설명 없음'}</p>
            </button>
          ))}
        </ListPanel>

        <ListPanel eyebrow="Members" title="관련 사용자" emptyMessage="검색된 사용자가 없습니다.">
          {results.users.map((user) => (
            <button key={user.employeeNumber} type="button" className="interactive-card" onClick={() => onOpenUser(user.employeeNumber)}>
              <div className="list-card-top">
                <strong>{user.name}</strong>
                <span>{user.employeeNumber}</span>
              </div>
              <p>{user.roleTitle || '직책 없음'} / {user.primaryTeamName || '팀 없음'}</p>
            </button>
          ))}
        </ListPanel>
      </section>

      <section className="content-grid">
        <ListPanel eyebrow="Personal Workspaces" title="개인 업무 공간" emptyMessage="검색된 업무 공간이 없습니다.">
          {results.personalWorkspaces.map((workspace) => (
            <button key={workspace.ownerEmployeeNumber} type="button" className="interactive-card" onClick={() => onOpenWorkspace(workspace.ownerEmployeeNumber)}>
              <div className="list-card-top">
                <strong>{workspace.title}</strong>
                <span>{formatEnumLabel(workspace.visibilityScope)}</span>
              </div>
              <p>{workspace.ownerName} / {workspace.ownerTeamName || '팀 없음'}</p>
              {workspace.faqPreview ? <small>FAQ: {workspace.faqPreview}</small> : null}
              <small>업데이트 {formatDateTime(workspace.updatedAt)}</small>
            </button>
          ))}
        </ListPanel>

        <ListPanel eyebrow="Work Items" title="업무 카드" emptyMessage="검색된 업무 카드가 없습니다.">
          {results.workItems.map((workItem) => (
            <button key={workItem.workCode} type="button" className="interactive-card" onClick={() => onOpenWork(workItem.workCode)}>
              <div className="list-card-top">
                <strong>{workItem.title}</strong>
                <span>{workItem.workCode}</span>
              </div>
              <p>{formatEnumLabel(workItem.workStatus)} / {formatEnumLabel(workItem.priority)}</p>
            </button>
          ))}
        </ListPanel>
      </section>

      <section className="content-grid">
        <ListPanel eyebrow="Handover Docs" title="인수인계 문서" emptyMessage="검색된 인수인계 문서가 없습니다.">
          {results.handoverDocuments.map((document) => (
            <button
              key={String(document.id)}
              type="button"
              className="interactive-card"
              onClick={() => onOpenHandover(document.id, document.workCode)}
            >
              <div className="list-card-top">
                <strong>{document.title}</strong>
                <span>{document.workCode}</span>
              </div>
              <p>{document.workTitle || '업무명 없음'} / 작성자 {document.authorName}</p>
              <small>업데이트 {formatDateTime(document.updatedAt)}</small>
            </button>
          ))}
        </ListPanel>

        <ListPanel eyebrow="Question History" title="질문 이력" emptyMessage="검색된 질문 이력이 없습니다.">
          {results.questionThreads.map((question) => (
            <button key={question.id} type="button" className="interactive-card" onClick={() => onOpenQuestion(question.id)}>
              <div className="list-card-top">
                <strong>{question.title}</strong>
                <span>{formatEnumLabel(question.questionStatus)}</span>
              </div>
              <p>{question.requestedByName} / {question.targetUserName || question.targetTeamName || '대상 없음'}</p>
              <small>생성 {formatDateTime(question.createdAt)}</small>
            </button>
          ))}
        </ListPanel>
      </section>
    </section>
  )
}
