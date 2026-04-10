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
  onUpdateStatus,
  submittingKey,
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
          .map((notification) => Number(notification.linkPath.split('/').pop()))
      ),
    [notifications]
  )

  const filteredQuestions = useMemo(() => {
    if (!currentUser) {
      return questions
    }

    if (questionFilter === 'assigned') {
      return questions.filter((question) =>
        question.routedUserEmployeeNumber === currentUser.employeeNumber ||
        question.targetUserEmployeeNumber === currentUser.employeeNumber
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
    (
      questionDetail.routedUserEmployeeNumber === currentUser.employeeNumber ||
      questionDetail.targetUserEmployeeNumber === currentUser.employeeNumber
    )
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
                {question.targetUserName ? ` · 대상 ${question.targetUserName}` : ''}
                {question.targetTeamName ? ` · 팀 ${question.targetTeamName}` : ''}
              </p>
              <small>
                {question.routedUserName ? `대체 전달 ${question.routedUserName}` : '직접 전달'}
                {unreadQuestionIds.has(question.id) ? ' · 새 알림' : ''}
              </small>
            </button>
          ))}
        </ListPanel>

        <QuestionDetailPanel
          questionDetail={questionDetail}
          loading={questionDetailLoading}
          canAnswer={canAnswer}
          showAnswerComposer={showAnswerComposer}
          setShowAnswerComposer={setShowAnswerComposer}
          answerForm={answerForm}
          setAnswerForm={setAnswerForm}
          users={users}
          onCreateAnswer={onCreateAnswer}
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
  questionDetail,
  loading,
  canAnswer,
  showAnswerComposer,
  setShowAnswerComposer,
  answerForm,
  setAnswerForm,
  users,
  onCreateAnswer,
  submittingKey,
}) {
  return (
    <DetailPanel
      eyebrow="Question Detail"
      title={questionDetail ? questionDetail.title : '선택된 질문 없음'}
      description="먼저 내용을 읽고, 필요한 경우에만 답변 작성 버튼을 열어 후속 조치를 남깁니다."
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
          <DescriptionBlock title="해결 요약" content={questionDetail.resolutionSummary || '아직 해결 요약이 없습니다.'} />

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

function QuestionCreatePanel({ currentUser, form, setForm, teams, users, workItems, onSubmit, submitting }) {
  return (
    <FormPanel
      eyebrow="Question Create"
      title="질문 등록"
      description="현재 로그인한 사용자가 질문자로 고정되고, 대상 팀/사용자와 관련 업무만 고르면 됩니다."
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
            placeholder="예: 오늘 운영 요청은 누가 이어받아야 하나요?"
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

        <button className="submit-button" type="submit" disabled={submitting}>
          {submitting ? '저장 중...' : '질문 저장'}
        </button>
      </form>
    </FormPanel>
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
            placeholder="질문에 대한 처리 방향이나 답변을 남겨주세요."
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
          <span>이 답변을 채택 답변으로 저장</span>
        </label>

        <label>
          <span>해결 요약</span>
          <textarea
            value={form.resolutionSummary}
            onChange={(event) => updateForm(setForm, 'resolutionSummary', event.target.value)}
            placeholder="누가 어떤 방식으로 이어받았는지 간단히 적어주세요."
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
              placeholder="현재 상태 변경 이유나 최종 처리 결과를 남겨주세요."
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
