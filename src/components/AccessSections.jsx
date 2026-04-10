import { FormPanel, ListPanel } from './Panels'
import { formatDateTime, formatEnumLabel } from '../utils/formatters'

export function SignupRequestFormSection({
  form,
  setForm,
  teams,
  onSubmit,
  submitting,
}) {
  return (
    <FormPanel
      eyebrow="Open Signup"
      title="가입 요청"
      description="계정이 아직 없다면 가입 요청을 남기고 관리자 승인 후 로그인할 수 있습니다."
    >
      <form className="form-stack" onSubmit={onSubmit}>
        <div className="field-row">
          <label>
            <span>사번</span>
            <input
              value={form.employeeNumber}
              onChange={(event) => updateForm(setForm, 'employeeNumber', event.target.value)}
              placeholder="E-1004"
              required
            />
          </label>
          <label>
            <span>이름</span>
            <input
              value={form.name}
              onChange={(event) => updateForm(setForm, 'name', event.target.value)}
              placeholder="홍길동"
              required
            />
          </label>
        </div>

        <div className="field-row">
          <label>
            <span>이메일</span>
            <input
              type="email"
              value={form.email}
              onChange={(event) => updateForm(setForm, 'email', event.target.value)}
              placeholder="hong@example.com"
              required
            />
          </label>
          <label>
            <span>직책</span>
            <input
              value={form.roleTitle}
              onChange={(event) => updateForm(setForm, 'roleTitle', event.target.value)}
              placeholder="Data Engineer"
            />
          </label>
        </div>

        <label>
          <span>희망 팀</span>
          <select
            value={form.requestedTeamCode}
            onChange={(event) => updateForm(setForm, 'requestedTeamCode', event.target.value)}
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
          <span>팀 메모</span>
          <input
            value={form.requestedTeamName}
            onChange={(event) => updateForm(setForm, 'requestedTeamName', event.target.value)}
            placeholder="선택지에 없으면 원하는 팀명을 적어주세요"
          />
        </label>

        <label>
          <span>비밀번호</span>
          <input
            type="password"
            value={form.password}
            onChange={(event) => updateForm(setForm, 'password', event.target.value)}
            placeholder="4자 이상"
            minLength={4}
            required
          />
        </label>

        <button className="submit-button" type="submit" disabled={submitting}>
          {submitting ? '요청 등록 중...' : '가입 요청 보내기'}
        </button>
      </form>
    </FormPanel>
  )
}

export function SignupApprovalPanel({
  requests,
  onApprove,
  onReject,
  submittingKey,
}) {
  return (
    <ListPanel
      eyebrow="Admin Queue"
      title="가입 승인 대기"
      emptyMessage="지금은 처리할 가입 요청이 없습니다."
    >
      {requests.map((request) => (
        <article key={request.id} className="interactive-card active signup-request-card">
          <div className="list-card-top">
            <strong>{request.name}</strong>
            <span>{request.employeeNumber}</span>
          </div>
          <p>{request.email}</p>
          <small>
            {request.roleTitle || '직책 미입력'} · {request.requestedTeamName || request.requestedTeamCode || '희망 팀 없음'}
          </small>
          <small>
            상태 {formatEnumLabel(request.requestStatus)} · 요청 시각 {formatDateTime(request.createdAt)}
          </small>
          <div className="panel-actions">
            <button
              type="button"
              className="ghost-button"
              onClick={() => onApprove(request.id)}
              disabled={submittingKey === `approve-signup-${request.id}`}
            >
              {submittingKey === `approve-signup-${request.id}` ? '승인 중...' : '승인'}
            </button>
            <button
              type="button"
              className="ghost-button danger"
              onClick={() => onReject(request.id)}
              disabled={submittingKey === `reject-signup-${request.id}`}
            >
              {submittingKey === `reject-signup-${request.id}` ? '반려 중...' : '반려'}
            </button>
          </div>
        </article>
      ))}
    </ListPanel>
  )
}

function updateForm(setter, name, value) {
  setter((current) => ({
    ...current,
    [name]: value,
  }))
}
