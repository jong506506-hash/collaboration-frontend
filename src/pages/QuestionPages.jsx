import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  DescriptionBlock,
  DetailGrid,
  DetailPanel,
  FormPanel,
  ListPanel,
} from '../components/Panels'
import { formatDateTime, formatEnumLabel } from '../utils/formatters'

export const questionFormInitialState = {
  targetTeamCode: '',
  targetUserEmployeeNumber: '',
  title: '',
  questionBody: '',
  sourceWorkCode: '',
}

export const questionAnswerFormInitialState = {
  answeredByEmployeeNumber: '',
  answerBody: '',
  accepted: false,
  resolutionSummary: '',
}

export const questionStatusFormInitialState = {
  questionStatus: 'OPEN',
  resolutionSummary: '',
}

const emptySuggestionResult = {
  totalCount: 0,
  teams: [],
  users: [],
  workItems: [],
  handoverDocuments: [],
  personalWorkspaces: [],
  questionThreads: [],
}

const emptyAssistContext = {
  query: '',
  summary: '',
  suggestedContext: [],
  draft: null,
  searchResult: emptySuggestionResult,
}

export function QuestionCenterRoutePage(props) {
  const { questionId } = useParams()
  const activeQuestionId = questionId ? Number(questionId) : null

  useEffect(() => {
    props.loadQuestionDetail(activeQuestionId)
  }, [activeQuestionId])

  return <QuestionCenterPage {...props} activeQuestionId={activeQuestionId} />
}

function QuestionCenterPage({
  currentUser,
  questions,
  notifications,
  questionDetail,
  questionDetailLoading,
  activeQuestionId,
  users,
  teams,
  workItems,
  questionForm,
  setQuestionForm,
  answerForm,
  setAnswerForm,
  statusForm,
  setStatusForm,
  onCreateQuestion,
  onCreateAnswer,
  onCaptureKnowledge,
  onUpdateStatus,
  submittingKey,
  request,
  onOpenWork,
  onOpenWorkspace,
  onOpenHandover,
}) {
  const navigate = useNavigate()
  const [questionFilter, setQuestionFilter] = useState('assigned')
  const [showAnswerComposer, setShowAnswerComposer] = useState(false)

  useEffect(() => {
    setShowAnswerComposer(false)
  }, [activeQuestionId])

  const unreadQuestionIds = useMemo(
    () =>
      new Set(
        notifications
          .filter((notification) => !notification.read && notification.linkPath?.startsWith('/questions/'))
          .map((notification) => Number(notification.linkPath.split('/').pop())),
      ),
    [notifications],
  )

  const filteredQuestions = useMemo(() => {
    if (!currentUser) {
      return questions
    }

    if (questionFilter === 'assigned') {
      return questions.filter(
        (question) =>
          question.routedUserEmployeeNumber === currentUser.employeeNumber ||
          question.targetUserEmployeeNumber === currentUser.employeeNumber,
      )
    }

    if (questionFilter === 'asked') {
      return questions.filter((question) => question.requestedByEmployeeNumber === currentUser.employeeNumber)
    }

    if (questionFilter === 'unread') {
      return questions.filter((question) => unreadQuestionIds.has(question.id))
    }

    return questions
  }, [currentUser, questionFilter, questions, unreadQuestionIds])

  const canAnswer = Boolean(
    currentUser &&
      questionDetail &&
      (questionDetail.routedUserEmployeeNumber === currentUser.employeeNumber ||
        questionDetail.targetUserEmployeeNumber === currentUser.employeeNumber),
  )

  return (
    <section className="section-stack">
      <section className="content-grid">
        <ListPanel eyebrow="Question Inbox" title="질문 목록" emptyMessage="조건에 맞는 질문이 없습니다.">
          <div className="filter-row">
            {[
              ['assigned', '내가 답할 질문'],
              ['asked', '내가 등록한 질문'],
              ['unread', '내 알림 질문'],
              ['all', '전체 질문'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`filter-chip ${questionFilter === key ? 'active' : ''}`}
                onClick={() => setQuestionFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredQuestions.map((question) => (
            <button
              key={question.id}
              type="button"
              className={`interactive-card ${question.id === activeQuestionId ? 'active' : ''}`}
              onClick={() => navigate(`/questions/${question.id}`)}
            >
              <div className="list-card-top">
                <strong>{question.title}</strong>
                <span>{formatEnumLabel(question.questionStatus)}</span>
              </div>
              <p>
                질문자 {question.requestedByName}
                {question.targetUserName ? ` / 대상 ${question.targetUserName}` : ''}
                {question.targetTeamName ? ` / 팀 ${question.targetTeamName}` : ''}
              </p>
              <small>
                {question.routedUserName ? `대체 전달 ${question.routedUserName}` : '직접 전달'}
                {unreadQuestionIds.has(question.id) ? ' / 미확인 알림' : ''}
              </small>
            </button>
          ))}
        </ListPanel>

        <QuestionDetailPanel
          currentUser={currentUser}
          questionDetail={questionDetail}
          loading={questionDetailLoading}
          canAnswer={canAnswer}
          showAnswerComposer={showAnswerComposer}
          setShowAnswerComposer={setShowAnswerComposer}
          answerForm={answerForm}
          setAnswerForm={setAnswerForm}
          users={users}
          onCreateAnswer={onCreateAnswer}
          onCaptureKnowledge={onCaptureKnowledge}
          submittingKey={submittingKey}
        />
      </section>

      <section className="form-grid">
        <QuestionCreatePanel
          currentUser={currentUser}
          form={questionForm}
          setForm={setQuestionForm}
          teams={teams}
          users={users}
          workItems={workItems}
          onSubmit={onCreateQuestion}
          submitting={submittingKey === 'question'}
          request={request}
          onOpenWork={onOpenWork}
          onOpenWorkspace={onOpenWorkspace}
          onOpenHandover={onOpenHandover}
        />

        <QuestionStatusPanel
          questionDetail={questionDetail}
          form={statusForm}
          setForm={setStatusForm}
          onSubmit={onUpdateStatus}
          submitting={submittingKey === 'question-status'}
        />
      </section>
    </section>
  )
}

function QuestionDetailPanel({
  currentUser,
  questionDetail,
  loading,
  canAnswer,
  showAnswerComposer,
  setShowAnswerComposer,
  answerForm,
  setAnswerForm,
  users,
  onCreateAnswer,
  onCaptureKnowledge,
  submittingKey,
}) {
  return (
    <DetailPanel
      eyebrow="Question Detail"
      title={questionDetail ? questionDetail.title : '선택된 질문 없음'}
      description="질문 내용과 기존 답변을 먼저 읽고, 필요할 때만 답변을 작성하도록 분리했습니다."
      actions={
        questionDetail && canAnswer ? (
          <button
            type="button"
            className="ghost-button"
            onClick={() => setShowAnswerComposer((current) => !current)}
          >
            {showAnswerComposer ? '답변 작성 닫기' : '답변 작성'}
          </button>
        ) : null
      }
    >
      {loading ? <p className="empty-state">질문 상세를 불러오는 중입니다.</p> : null}

      {!loading && questionDetail ? (
        <>
          <DetailGrid
            items={[
              ['상태', formatEnumLabel(questionDetail.questionStatus)],
              ['질문자', `${questionDetail.requestedByName} (${questionDetail.requestedByEmployeeNumber})`],
              ['대상 팀', questionDetail.targetTeamName || '없음'],
              ['대상 사용자', questionDetail.targetUserName || '없음'],
              ['대체 전달', questionDetail.routedUserName || '없음'],
              ['관련 업무', questionDetail.sourceWorkCode || '없음'],
              ['등록 시각', formatDateTime(questionDetail.createdAt)],
              ['답변 수', `${questionDetail.answers.length}건`],
            ]}
          />

          <DescriptionBlock title="질문 내용" content={questionDetail.questionBody} />
          <DescriptionBlock
            title="해결 요약"
            content={questionDetail.resolutionSummary || '아직 해결 요약이 없습니다.'}
          />

          <section className="answer-list">
            <div className="mini-list-header">
              <span className="detail-label">답변 이력</span>
            </div>
            {questionDetail.answers.length > 0 ? (
              <div className="answer-list-stack">
                {questionDetail.answers.map((answer) => (
                  <article key={answer.id} className="answer-card">
                    <div className="list-card-top">
                      <strong>{answer.answeredByName}</strong>
                      <span>{formatDateTime(answer.createdAt)}</span>
                    </div>
                    <p>{answer.answerBody}</p>
                    <div className="pill-row">
                      <span className={`pill ${answer.accepted ? 'success' : 'neutral'}`}>
                        {answer.accepted ? '채택 답변' : '일반 답변'}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="empty-state">아직 등록된 답변이 없습니다.</p>
            )}
          </section>

          {questionDetail.answers.length > 0 ? (
            <QuestionKnowledgeCapturePanel
              currentUser={currentUser}
              questionDetail={questionDetail}
              onCaptureKnowledge={onCaptureKnowledge}
              submittingKey={submittingKey}
            />
          ) : null}

          {showAnswerComposer ? (
            <QuestionAnswerComposer
              questionDetail={questionDetail}
              form={answerForm}
              setForm={setAnswerForm}
              users={users}
              onSubmit={onCreateAnswer}
              submitting={submittingKey === 'question-answer'}
            />
          ) : null}
        </>
      ) : null}

      {!loading && !questionDetail ? (
        <p className="empty-state">왼쪽 질문 목록에서 스레드를 선택하면 상세를 확인할 수 있습니다.</p>
      ) : null}
    </DetailPanel>
  )
}

function QuestionKnowledgeCapturePanel({ currentUser, questionDetail, onCaptureKnowledge, submittingKey }) {
  const workspaceCandidates = useMemo(() => {
    const candidates = new Map()

    const addCandidate = (employeeNumber, name, label) => {
      if (!employeeNumber || !name || candidates.has(employeeNumber)) {
        return
      }

      candidates.set(employeeNumber, {
        employeeNumber,
        name,
        label,
      })
    }

    addCandidate(questionDetail.targetUserEmployeeNumber, questionDetail.targetUserName, '대상 사용자')
    addCandidate(questionDetail.routedUserEmployeeNumber, questionDetail.routedUserName, '대체 전달')
    addCandidate(questionDetail.requestedByEmployeeNumber, questionDetail.requestedByName, '질문자')

    questionDetail.answers.forEach((answer) => {
      addCandidate(answer.answeredByEmployeeNumber, answer.answeredByName, '답변자')
    })

    return Array.from(candidates.values())
  }, [questionDetail])

  const [targetWorkspaceEmployeeNumber, setTargetWorkspaceEmployeeNumber] = useState('')

  useEffect(() => {
    const acceptedAnswer = questionDetail.answers.find((answer) => answer.accepted)
    setTargetWorkspaceEmployeeNumber(
      acceptedAnswer?.answeredByEmployeeNumber ||
        questionDetail.answers[0]?.answeredByEmployeeNumber ||
        questionDetail.targetUserEmployeeNumber ||
        questionDetail.routedUserEmployeeNumber ||
        currentUser?.employeeNumber ||
        '',
    )
  }, [
    currentUser?.employeeNumber,
    questionDetail.answers,
    questionDetail.routedUserEmployeeNumber,
    questionDetail.targetUserEmployeeNumber,
  ])

  return (
    <FormPanel
      eyebrow="Knowledge Capture"
      title="문서 자산화"
      description="좋은 답변을 개인 업무 공간 FAQ에 저장해 두면 다음 질문에서는 문서와 AI가 먼저 참고할 수 있습니다."
    >
      <div className="form-stack">
        <label>
          <span>저장 대상 업무 공간</span>
          <select
            value={targetWorkspaceEmployeeNumber}
            onChange={(event) => setTargetWorkspaceEmployeeNumber(event.target.value)}
          >
            {workspaceCandidates.map((candidate) => (
              <option key={candidate.employeeNumber} value={candidate.employeeNumber}>
                {candidate.name} ({candidate.employeeNumber}) / {candidate.label}
              </option>
            ))}
          </select>
        </label>

        <div className="list-stack compact-list">
          {questionDetail.answers.map((answer) => (
            <article key={answer.id} className="interactive-card">
              <div className="list-card-top">
                <strong>{answer.answeredByName}</strong>
                <span>{answer.accepted ? '채택 답변' : '일반 답변'}</span>
              </div>
              <p>{answer.answerBody}</p>
              <button
                type="button"
                className="ghost-button"
                disabled={!targetWorkspaceEmployeeNumber || submittingKey === `knowledge-capture-${answer.id}`}
                onClick={() => onCaptureKnowledge(questionDetail.id, answer.id, targetWorkspaceEmployeeNumber)}
              >
                {submittingKey === `knowledge-capture-${answer.id}` ? '저장 중..' : '이 답변을 FAQ로 저장'}
              </button>
            </article>
          ))}
        </div>
      </div>
    </FormPanel>
  )
}

function QuestionCreatePanel({
  currentUser,
  form,
  setForm,
  teams,
  users,
  workItems,
  onSubmit,
  submitting,
  request,
  onOpenWork,
  onOpenWorkspace,
  onOpenHandover,
}) {
  const navigate = useNavigate()
  const [suggestions, setSuggestions] = useState(emptySuggestionResult)
  const [assistContext, setAssistContext] = useState(emptyAssistContext)
  const [loadingSuggestions, setLoadingSuggestions] = useState(false)
  const [suggestionError, setSuggestionError] = useState('')

  const suggestionQuery = useMemo(
    () => [form.title, form.questionBody, form.sourceWorkCode].filter(Boolean).join(' ').trim(),
    [form.title, form.questionBody, form.sourceWorkCode],
  )

  useEffect(() => {
    let active = true

    if (!request) {
      setSuggestions(emptySuggestionResult)
      setAssistContext(emptyAssistContext)
      return
    }

    if (suggestionQuery.length < 2) {
      setSuggestions(emptySuggestionResult)
      setAssistContext(emptyAssistContext)
      setSuggestionError('')
      setLoadingSuggestions(false)
      return
    }

    const handle = window.setTimeout(async () => {
      setLoadingSuggestions(true)
      setSuggestionError('')

      try {
        const response = await request('/api/question-assist/context', {
          method: 'POST',
          body: JSON.stringify({
            title: form.title,
            questionBody: form.questionBody,
            sourceWorkCode: form.sourceWorkCode,
            targetTeamCode: form.targetTeamCode,
            targetUserEmployeeNumber: form.targetUserEmployeeNumber,
          }),
        })
        if (active) {
          setAssistContext(response)
          setSuggestions(response.searchResult ?? emptySuggestionResult)
        }
      } catch (error) {
        if (active) {
          setSuggestionError(`관련 문서를 불러오지 못했습니다. ${error.message}`)
          setSuggestions(emptySuggestionResult)
          setAssistContext(emptyAssistContext)
        }
      } finally {
        if (active) {
          setLoadingSuggestions(false)
        }
      }
    }, 350)

    return () => {
      active = false
      window.clearTimeout(handle)
    }
  }, [request, suggestionQuery, form.title, form.questionBody, form.sourceWorkCode, form.targetTeamCode, form.targetUserEmployeeNumber])

  return (
    <FormPanel
      eyebrow="Question Create"
      title="질문 등록"
      description="바로 질문을 보내기 전에, 이미 쌓인 문서와 과거 이력에서 먼저 답의 실마리를 찾을 수 있게 했습니다."
    >
      <form className="form-stack" onSubmit={onSubmit}>
        <div className="status-inline-note">
          <span className="detail-label">현재 질문자</span>
          <strong>{currentUser.name} ({currentUser.employeeNumber})</strong>
        </div>

        <div className="field-row">
          <label>
            <span>대상 팀</span>
            <select
              value={form.targetTeamCode}
              onChange={(event) => updateForm(setForm, 'targetTeamCode', event.target.value)}
            >
              <option value="">선택 안 함</option>
              {teams.map((team) => (
                <option key={team.teamCode} value={team.teamCode}>
                  {team.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>대상 사용자</span>
            <select
              value={form.targetUserEmployeeNumber}
              onChange={(event) => updateForm(setForm, 'targetUserEmployeeNumber', event.target.value)}
            >
              <option value="">선택 안 함</option>
              {users.map((user) => (
                <option key={user.employeeNumber} value={user.employeeNumber}>
                  {user.name} ({user.employeeNumber})
                </option>
              ))}
            </select>
          </label>
        </div>

        <label>
          <span>질문 제목</span>
          <input
            value={form.title}
            onChange={(event) => updateForm(setForm, 'title', event.target.value)}
            placeholder="예: 전처리 모델링 결과 기준이 어디에 정리되어 있나요?"
            required
          />
        </label>

        <label>
          <span>질문 내용</span>
          <textarea
            value={form.questionBody}
            onChange={(event) => updateForm(setForm, 'questionBody', event.target.value)}
            placeholder="상황 설명, 급한 이유, 확인이 필요한 범위를 적어주세요."
            rows="5"
            required
          />
        </label>

        <label>
          <span>관련 업무</span>
          <select
            value={form.sourceWorkCode}
            onChange={(event) => updateForm(setForm, 'sourceWorkCode', event.target.value)}
          >
            <option value="">선택 안 함</option>
            {workItems.map((workItem) => (
              <option key={workItem.workCode} value={workItem.workCode}>
                {workItem.title} ({workItem.workCode})
              </option>
            ))}
          </select>
        </label>

        <QuestionSuggestionsPanel
          query={suggestionQuery}
          assistContext={assistContext}
          loading={loadingSuggestions}
          error={suggestionError}
          suggestions={suggestions}
          onOpenWork={onOpenWork}
          onOpenWorkspace={onOpenWorkspace}
          onOpenHandover={onOpenHandover}
          onOpenQuestion={(questionId) => navigate(`/questions/${questionId}`)}
        />

        <button className="submit-button" type="submit" disabled={submitting}>
          {submitting ? '저장 중...' : '질문 저장'}
        </button>
      </form>
    </FormPanel>
  )
}

function QuestionSuggestionsPanel({
  query,
  assistContext,
  loading,
  error,
  suggestions,
  onOpenWork,
  onOpenWorkspace,
  onOpenHandover,
  onOpenQuestion,
}) {
  const hasSuggestions =
    suggestions.personalWorkspaces.length > 0 ||
    suggestions.workItems.length > 0 ||
    suggestions.handoverDocuments.length > 0 ||
    suggestions.questionThreads.length > 0

  return (
    <section className="suggestion-stack">
      <div className="status-inline-note">
        <span className="detail-label">문서 우선 확인</span>
        <strong>{query.length >= 2 ? `"${query}" 기준 추천` : '질문 제목이나 내용을 더 입력하면 관련 문서를 추천합니다.'}</strong>
      </div>

      {loading ? <p className="empty-state">관련 문서를 찾는 중입니다.</p> : null}
      {error ? <p className="notice-banner error">{error}</p> : null}

      {!loading && !error && assistContext.summary ? (
        <>
          <QuestionAssistContextPanel assistContext={assistContext} />
          {assistContext.draft?.body ? <QuestionAssistDraftPanel draft={assistContext.draft} /> : null}
        </>
      ) : null}

      {!loading && !error && query.length >= 2 && !hasSuggestions ? (
        <p className="empty-state">아직 바로 참고할 문서가 없습니다. 필요하면 질문을 등록해도 됩니다.</p>
      ) : null}

      {!loading && hasSuggestions ? (
        <div className="suggestion-grid">
          {suggestions.personalWorkspaces.length > 0 ? (
            <ListPanel eyebrow="Suggested Workspaces" title="관련 개인 업무 공간" emptyMessage="">
              {suggestions.personalWorkspaces.slice(0, 3).map((workspace) => (
                <button
                  key={workspace.ownerEmployeeNumber}
                  type="button"
                  className="interactive-card"
                  onClick={() => onOpenWorkspace(workspace.ownerEmployeeNumber)}
                >
                  <div className="list-card-top">
                    <strong>{workspace.title}</strong>
                    <span>{formatEnumLabel(workspace.visibilityScope)}</span>
                  </div>
                  <p>{workspace.ownerName} / {workspace.ownerTeamName || '팀 없음'}</p>
                </button>
              ))}
            </ListPanel>
          ) : null}

          {suggestions.workItems.length > 0 ? (
            <ListPanel eyebrow="Suggested Work Items" title="관련 업무 카드" emptyMessage="">
              {suggestions.workItems.slice(0, 3).map((workItem) => (
                <button
                  key={workItem.workCode}
                  type="button"
                  className="interactive-card"
                  onClick={() => onOpenWork(workItem.workCode)}
                >
                  <div className="list-card-top">
                    <strong>{workItem.title}</strong>
                    <span>{workItem.workCode}</span>
                  </div>
                  <p>{formatEnumLabel(workItem.workStatus)} / {formatEnumLabel(workItem.priority)}</p>
                </button>
              ))}
            </ListPanel>
          ) : null}

          {suggestions.handoverDocuments.length > 0 ? (
            <ListPanel eyebrow="Suggested Handover Docs" title="관련 인수인계 문서" emptyMessage="">
              {suggestions.handoverDocuments.slice(0, 3).map((document) => (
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
                  <p>{document.workTitle || '업무명 없음'} / {document.authorName}</p>
                </button>
              ))}
            </ListPanel>
          ) : null}

          {suggestions.questionThreads.length > 0 ? (
            <ListPanel eyebrow="Similar Questions" title="관련 질문 이력" emptyMessage="">
              {suggestions.questionThreads.slice(0, 3).map((question) => (
                <button
                  key={question.id}
                  type="button"
                  className="interactive-card"
                  onClick={() => onOpenQuestion(question.id)}
                >
                  <div className="list-card-top">
                    <strong>{question.title}</strong>
                    <span>{formatEnumLabel(question.questionStatus)}</span>
                  </div>
                  <p>{question.targetUserName || question.targetTeamName || '대상 없음'}</p>
                </button>
              ))}
            </ListPanel>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

function QuestionAssistContextPanel({ assistContext }) {
  return (
    <DetailPanel
      eyebrow="AI Context"
      title="AI 참고 컨텍스트"
      description="검색된 사내 문서를 바탕으로 지금 질문에서 먼저 보면 좋은 포인트를 짧게 요약했습니다."
    >
      <div className="detail-stack">
        <div className="status-inline-note">
          <span className="detail-label">요약</span>
          <strong>{assistContext.summary}</strong>
        </div>

        {assistContext.suggestedContext?.length > 0 ? (
          <div className="mini-list">
            {assistContext.suggestedContext.map((line) => (
              <div key={line} className="description-block">
                <p>{line}</p>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </DetailPanel>
  )
}

function QuestionAssistDraftPanel({ draft }) {
  const providerLabel =
    draft.provider?.startsWith('openai:') ? `OpenAI / ${draft.provider.replace('openai:', '')}` : '문서 기반 초안'

  return (
    <DetailPanel
      eyebrow="Answer Draft"
      title="AI 답변 초안"
      description="실제 LLM 연결 전 단계로, 검색된 사내 문서를 바탕으로 먼저 참고할 답변 방향을 정리했습니다."
    >
      <div className="detail-stack">
        <div className="status-inline-note">
          <span className="detail-label">생성 방식</span>
          <strong>{providerLabel}</strong>
        </div>

        <div className="status-inline-note">
          <span className="detail-label">핵심 판단</span>
          <strong>{draft.headline}</strong>
        </div>

        <DescriptionBlock title="초안 답변" content={draft.body} />

        {draft.sources?.length > 0 ? (
          <div className="mini-list">
            {draft.sources.map((source) => (
              <div key={source} className="description-block">
                <span className="detail-label">근거 문서</span>
                <p>{source}</p>
              </div>
            ))}
          </div>
        ) : null}

        <div className={`status-inline-note ${draft.needsHumanFollowUp ? 'warning' : ''}`}>
          <span className="detail-label">사람 확인 필요 여부</span>
          <strong>
            {draft.needsHumanFollowUp
              ? '문서만으로는 부족할 수 있어 담당자 확인을 권장합니다.'
              : '문서와 FAQ만으로도 1차 답변 방향을 잡을 수 있습니다.'}
          </strong>
        </div>
      </div>
    </DetailPanel>
  )
}

function QuestionAnswerComposer({ questionDetail, form, setForm, users, onSubmit, submitting }) {
  return (
    <FormPanel
      eyebrow="Question Answer"
      title="답변 작성"
      description="대상자나 대체 전달자가 질문을 확인한 뒤에만 답변을 남기도록 분리했습니다."
    >
      <form className="form-stack" onSubmit={(event) => onSubmit(event, questionDetail.id)}>
        <label>
          <span>답변자</span>
          <select
            value={form.answeredByEmployeeNumber}
            onChange={(event) => updateForm(setForm, 'answeredByEmployeeNumber', event.target.value)}
            required
          >
            <option value="">선택하세요</option>
            {users.map((user) => (
              <option key={user.employeeNumber} value={user.employeeNumber}>
                {user.name} ({user.employeeNumber})
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>답변 내용</span>
          <textarea
            value={form.answerBody}
            onChange={(event) => updateForm(setForm, 'answerBody', event.target.value)}
            placeholder="질문에 대한 처리 방향이나 답변을 적어주세요."
            rows="4"
            required
          />
        </label>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={form.accepted}
            onChange={(event) => updateForm(setForm, 'accepted', event.target.checked)}
          />
          <span>이 답변을 채택 답변으로 처리</span>
        </label>

        <label>
          <span>해결 요약</span>
          <textarea
            value={form.resolutionSummary}
            onChange={(event) => updateForm(setForm, 'resolutionSummary', event.target.value)}
            placeholder="어떤 방식으로 이어받았는지 간단히 적어주세요."
            rows="3"
          />
        </label>

        <button className="submit-button" type="submit" disabled={submitting}>
          {submitting ? '저장 중...' : '답변 저장'}
        </button>
      </form>
    </FormPanel>
  )
}

function QuestionStatusPanel({ questionDetail, form, setForm, onSubmit, submitting }) {
  return (
    <FormPanel
      eyebrow="Question Status"
      title="질문 상태 변경"
      description="질문의 현재 처리 상태와 최종 해결 요약을 같이 관리합니다."
    >
      {questionDetail ? (
        <form className="form-stack" onSubmit={(event) => onSubmit(event, questionDetail.id)}>
          <div className="field-row">
            <label>
              <span>질문 상태</span>
              <select
                value={form.questionStatus}
                onChange={(event) => updateForm(setForm, 'questionStatus', event.target.value)}
              >
                <option value="OPEN">OPEN</option>
                <option value="ANSWERED">ANSWERED</option>
                <option value="ESCALATED">ESCALATED</option>
                <option value="CLOSED">CLOSED</option>
              </select>
            </label>

            <div className="status-inline-note">
              <span className="detail-label">현재 상태</span>
              <strong>{formatEnumLabel(questionDetail.questionStatus)}</strong>
            </div>
          </div>

          <label>
            <span>해결 요약</span>
            <textarea
              value={form.resolutionSummary}
              onChange={(event) => updateForm(setForm, 'resolutionSummary', event.target.value)}
              placeholder="현재 상태 변경 이유나 최종 처리 결과를 적어주세요."
              rows="4"
            />
          </label>

          <button className="submit-button" type="submit" disabled={submitting}>
            {submitting ? '저장 중...' : '상태 업데이트'}
          </button>
        </form>
      ) : (
        <p className="empty-state">질문을 선택하면 상태를 업데이트할 수 있습니다.</p>
      )}
    </FormPanel>
  )
}

function updateForm(setter, name, value) {
  setter((current) => ({
    ...current,
    [name]: value,
  }))
}
