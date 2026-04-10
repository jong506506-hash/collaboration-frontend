import { FormPanel } from './Panels'
import { toNullableDateTime } from '../utils/formatters'

export function TeamFormSection({
  form,
  setForm,
  onSubmit,
  submitting,
  isEditing = false,
  onCancel,
}) {
  return (
    <FormPanel
      eyebrow="Team Master"
      title="팀 등록"
      description="조직 구조를 먼저 등록하면 사용자와 업무가 자연스럽게 연결됩니다."
    >
      <form className="form-stack" onSubmit={onSubmit}>
        <label>
          <span>팀 코드</span>
          <input
            value={form.teamCode}
            onChange={(event) => updateForm(setForm, 'teamCode', event.target.value)}
            placeholder="PLATFORM"
            required
          />
        </label>
        <label>
          <span>팀 이름</span>
          <input
            value={form.name}
            onChange={(event) => updateForm(setForm, 'name', event.target.value)}
            placeholder="플랫폼팀"
            required
          />
        </label>
        <label>
          <span>설명</span>
          <textarea
            value={form.description}
            onChange={(event) => updateForm(setForm, 'description', event.target.value)}
            placeholder="팀이 맡는 업무 범위를 적어주세요."
            rows="3"
          />
        </label>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(event) => updateForm(setForm, 'active', event.target.checked)}
          />
          <span>활성 팀으로 저장</span>
        </label>
        <div className="form-action-row">
          <button className="submit-button" type="submit" disabled={submitting}>
            {submitting ? '저장 중...' : isEditing ? '팀 수정' : '팀 저장'}
          </button>
          {isEditing ? (
            <button type="button" className="ghost-button" onClick={onCancel}>
              새 팀 등록으로 전환
            </button>
          ) : null}
        </div>
      </form>
    </FormPanel>
  )
}

export function UserFormSection({
  form,
  setForm,
  teams,
  onSubmit,
  submitting,
  isEditing = false,
  onCancel,
}) {
  return (
    <FormPanel
      eyebrow="Member Directory"
      title="사용자 등록"
      description="업무 담당자, 대체 담당자, 질문 대상자를 등록합니다."
    >
      <form className="form-stack" onSubmit={onSubmit}>
        <label>
          <span>사번</span>
          <input
            value={form.employeeNumber}
            onChange={(event) => updateForm(setForm, 'employeeNumber', event.target.value)}
            placeholder="E-1001"
            required
          />
        </label>
        <label>
          <span>이름</span>
          <input
            value={form.name}
            onChange={(event) => updateForm(setForm, 'name', event.target.value)}
            placeholder="김민아"
            required
          />
        </label>
        <label>
          <span>이메일</span>
          <input
            type="email"
            value={form.email}
            onChange={(event) => updateForm(setForm, 'email', event.target.value)}
            placeholder="mina@example.com"
            required
          />
        </label>
        <label>
          <span>직책</span>
          <input
            value={form.roleTitle}
            onChange={(event) => updateForm(setForm, 'roleTitle', event.target.value)}
            placeholder="Platform Lead"
          />
        </label>
        <div className="field-row">
          <label>
            <span>권한</span>
            <select
              value={form.userRole || 'MEMBER'}
              onChange={(event) => updateForm(setForm, 'userRole', event.target.value)}
            >
              <option value="ADMIN">ADMIN</option>
              <option value="MANAGER">MANAGER</option>
              <option value="MEMBER">MEMBER</option>
            </select>
          </label>
          <label>
            <span>비밀번호</span>
            <input
              type="password"
              value={form.password || ''}
              onChange={(event) => updateForm(setForm, 'password', event.target.value)}
              placeholder={isEditing ? '변경할 때만 입력' : '4자 이상'}
              required={!isEditing}
            />
          </label>
        </div>
        <label>
          <span>소속 팀</span>
          <select
            value={form.primaryTeamCode}
            onChange={(event) => updateForm(setForm, 'primaryTeamCode', event.target.value)}
          >
            <option value="">선택 안 함</option>
            {teams.map((team) => (
              <option key={team.teamCode} value={team.teamCode}>
                {team.name}
              </option>
            ))}
          </select>
        </label>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(event) => updateForm(setForm, 'active', event.target.checked)}
          />
          <span>활성 사용자로 저장</span>
        </label>
        <div className="form-action-row">
          <button className="submit-button" type="submit" disabled={submitting}>
            {submitting ? '저장 중...' : isEditing ? '사용자 수정' : '사용자 저장'}
          </button>
          {isEditing ? (
            <button type="button" className="ghost-button" onClick={onCancel}>
              새 사용자 등록으로 전환
            </button>
          ) : null}
        </div>
      </form>
    </FormPanel>
  )
}

export function StatusFormSection({
  form,
  setForm,
  users,
  onSubmit,
  submitting,
  isEditing = false,
  onCancel,
}) {
  return (
    <FormPanel
      eyebrow="Availability"
      title="사용자 상태 등록"
      description="회의, 휴가, 자리비움 상태를 기록하면 대체 대응 흐름을 만들 수 있습니다."
    >
      <form className="form-stack" onSubmit={onSubmit}>
        <label>
          <span>대상 사용자</span>
          <select
            value={form.userId}
            onChange={(event) => updateForm(setForm, 'userId', event.target.value)}
            required
          >
            <option value="">선택하세요</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name} ({user.employeeNumber})
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>상태</span>
          <select
            value={form.availabilityStatus}
            onChange={(event) => updateForm(setForm, 'availabilityStatus', event.target.value)}
          >
            <option value="AVAILABLE">AVAILABLE</option>
            <option value="IN_MEETING">IN_MEETING</option>
            <option value="AWAY">AWAY</option>
            <option value="VACATION">VACATION</option>
            <option value="RESIGNED">RESIGNED</option>
            <option value="UNKNOWN">UNKNOWN</option>
          </select>
        </label>
        <label>
          <span>상태 메모</span>
          <textarea
            value={form.statusMessage}
            onChange={(event) => updateForm(setForm, 'statusMessage', event.target.value)}
            placeholder="예: 외부 미팅 후 오후 5시 복귀 예정"
            rows="3"
          />
        </label>
        <label>
          <span>대체 담당자 사번</span>
          <select
            value={form.substituteEmployeeNumber}
            onChange={(event) => updateForm(setForm, 'substituteEmployeeNumber', event.target.value)}
          >
            <option value="">선택 안 함</option>
            {users.map((user) => (
              <option key={user.employeeNumber} value={user.employeeNumber}>
                {user.name} ({user.employeeNumber})
              </option>
            ))}
          </select>
        </label>
        <div className="field-row">
          <label>
            <span>시작 시각</span>
            <input
              type="datetime-local"
              value={form.availableFrom}
              onChange={(event) => updateForm(setForm, 'availableFrom', event.target.value)}
            />
          </label>
          <label>
            <span>복귀 예정</span>
            <input
              type="datetime-local"
              value={form.availableUntil}
              onChange={(event) => updateForm(setForm, 'availableUntil', event.target.value)}
            />
          </label>
        </div>
        <div className="form-action-row">
          <button className="submit-button" type="submit" disabled={submitting || users.length === 0}>
            {submitting ? '저장 중...' : isEditing ? '상태 수정' : '상태 저장'}
          </button>
          {isEditing ? (
            <button type="button" className="ghost-button" onClick={onCancel}>
              새 상태 등록으로 전환
            </button>
          ) : null}
        </div>
      </form>
    </FormPanel>
  )
}

export function WorkFormSection({
  form,
  setForm,
  teams,
  users,
  onSubmit,
  submitting,
  isEditing = false,
  onCancel,
}) {
  return (
    <FormPanel
      eyebrow="Work Tracking"
      title="업무 등록"
      description="업무 카드가 있어야 담당자 부재와 인수인계 위험을 추적할 수 있습니다."
    >
      <form className="form-stack" onSubmit={onSubmit}>
        <label>
          <span>업무 코드</span>
          <input
            value={form.workCode}
            onChange={(event) => updateForm(setForm, 'workCode', event.target.value)}
            placeholder="OPS-142"
            required
          />
        </label>
        <label>
          <span>업무명</span>
          <input
            value={form.title}
            onChange={(event) => updateForm(setForm, 'title', event.target.value)}
            placeholder="대기업 청구 예외 처리 운영"
            required
          />
        </label>
        <label>
          <span>요약</span>
          <textarea
            value={form.summary}
            onChange={(event) => updateForm(setForm, 'summary', event.target.value)}
            rows="4"
          />
        </label>
        <label>
          <span>소유 팀</span>
          <select
            value={form.owningTeamCode}
            onChange={(event) => updateForm(setForm, 'owningTeamCode', event.target.value)}
            required
          >
            <option value="">선택하세요</option>
            {teams.map((team) => (
              <option key={team.teamCode} value={team.teamCode}>
                {team.name}
              </option>
            ))}
          </select>
        </label>
        <div className="field-row">
          <label>
            <span>주 담당자</span>
            <select
              value={form.primaryAssigneeEmployeeNumber}
              onChange={(event) => updateForm(setForm, 'primaryAssigneeEmployeeNumber', event.target.value)}
            >
              <option value="">선택 안 함</option>
              {users.map((user) => (
                <option key={user.employeeNumber} value={user.employeeNumber}>
                  {user.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>대체 담당자</span>
            <select
              value={form.backupAssigneeEmployeeNumber}
              onChange={(event) => updateForm(setForm, 'backupAssigneeEmployeeNumber', event.target.value)}
            >
              <option value="">선택 안 함</option>
              {users.map((user) => (
                <option key={user.employeeNumber} value={user.employeeNumber}>
                  {user.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="field-row">
          <label>
            <span>업무 상태</span>
            <select
              value={form.workStatus}
              onChange={(event) => updateForm(setForm, 'workStatus', event.target.value)}
            >
              <option value="DRAFT">DRAFT</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="BLOCKED">BLOCKED</option>
              <option value="AT_RISK">AT_RISK</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="HANDED_OVER">HANDED_OVER</option>
            </select>
          </label>
          <label>
            <span>우선순위</span>
            <select
              value={form.priority}
              onChange={(event) => updateForm(setForm, 'priority', event.target.value)}
            >
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>
          </label>
        </div>
        <div className="field-row">
          <label>
            <span>마감일</span>
            <input
              type="date"
              value={form.dueDate}
              onChange={(event) => updateForm(setForm, 'dueDate', event.target.value)}
            />
          </label>
          <label>
            <span>마지막 검토 시각</span>
            <input
              type="datetime-local"
              value={form.lastReviewedAt}
              onChange={(event) => updateForm(setForm, 'lastReviewedAt', event.target.value)}
            />
          </label>
        </div>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={form.criticalKnowledgeRisk}
            onChange={(event) => updateForm(setForm, 'criticalKnowledgeRisk', event.target.checked)}
          />
          <span>지식 편중 위험이 큰 업무</span>
        </label>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={form.needsHandover}
            onChange={(event) => updateForm(setForm, 'needsHandover', event.target.checked)}
          />
          <span>인수인계가 필요한 업무</span>
        </label>
        <div className="form-action-row">
          <button className="submit-button" type="submit" disabled={submitting || teams.length === 0}>
            {submitting ? '저장 중...' : isEditing ? '업무 수정' : '업무 저장'}
          </button>
          {isEditing ? (
            <button type="button" className="ghost-button" onClick={onCancel}>
              새 업무 등록으로 전환
            </button>
          ) : null}
        </div>
      </form>
    </FormPanel>
  )
}

function updateForm(setter, name, value) {
  setter((current) => ({
    ...current,
    [name]: value,
  }))
}

export function buildStatusPayload(form) {
  return {
    availabilityStatus: form.availabilityStatus,
    statusMessage: form.statusMessage,
    substituteEmployeeNumber: form.substituteEmployeeNumber || null,
    availableFrom: toNullableDateTime(form.availableFrom),
    availableUntil: toNullableDateTime(form.availableUntil),
  }
}

export function buildWorkPayload(form) {
  return {
    ...form,
    primaryAssigneeEmployeeNumber: form.primaryAssigneeEmployeeNumber || null,
    backupAssigneeEmployeeNumber: form.backupAssigneeEmployeeNumber || null,
    dueDate: form.dueDate || null,
    lastReviewedAt: toNullableDateTime(form.lastReviewedAt),
  }
}
