import { ListPanel } from '../components/Panels'
import {
  TeamDetailSection,
  UserDetailSection,
  WorkDetailSection,
} from '../components/DetailSections'
import {
  TeamFormSection,
  UserFormSection,
  StatusFormSection,
  WorkFormSection,
} from '../components/FormSections'
import { formatDateTime, formatEnumLabel } from '../utils/formatters'

export function DashboardPage({
  metrics,
  teams,
  users,
  statuses,
  workItems,
  onNavigate,
  onSelectUser,
  onSelectWork,
  onSelectTeam,
  adminPanel = null,
}) {
  const recentStatuses = statuses.slice(0, 3)
  const recentWorkItems = workItems.slice(0, 4)
  const recentUsers = users.slice(0, 3)

  return (
    <section className="section-stack">
      {adminPanel}

      <section className="metric-grid">
        {metrics.map(([label, value, detail]) => (
          <article key={label} className="metric-card">
            <span>{label}</span>
            <strong>{value}</strong>
            <p>{detail}</p>
          </article>
        ))}
      </section>

      <section className="content-grid">
        <ListPanel eyebrow="Quick Access" title="바로 가기" emptyMessage="표시할 바로 가기가 없습니다.">
          {[
            { key: '/teams', label: '팀 관리 열기', meta: `${teams.length}개 팀` },
            { key: '/users', label: '사용자 관리 열기', meta: `${users.length}명 사용자` },
            { key: '/statuses', label: '상태 관리 열기', meta: `${statuses.length}건 상태` },
            { key: '/work-items', label: '업무 관리 열기', meta: `${workItems.length}건 업무` },
            { key: '/questions', label: '질문 센터 열기', meta: '질문 / 답변 흐름' },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              className="interactive-card"
              onClick={() => onNavigate(item.key)}
            >
              <div className="list-card-top">
                <strong>{item.label}</strong>
                <span>{item.meta}</span>
              </div>
              <p>해당 작업 화면으로 이동합니다.</p>
            </button>
          ))}
        </ListPanel>

        <ListPanel eyebrow="Recent Status" title="최근 상태 기록" emptyMessage="아직 상태 기록이 없습니다.">
          {recentStatuses.map((status) => (
            <button
              key={status.id}
              type="button"
              className="interactive-card"
              onClick={() => {
                onSelectUser(status.employeeNumber)
                onNavigate('/statuses')
              }}
            >
              <div className="list-card-top">
                <strong>{status.userName}</strong>
                <span>{formatEnumLabel(status.availabilityStatus)}</span>
              </div>
              <p>{status.statusMessage || '상태 메모 없음'}</p>
            </button>
          ))}
        </ListPanel>
      </section>

      <section className="content-grid">
        <ListPanel eyebrow="Recent Work" title="최근 업무 카드" emptyMessage="아직 업무가 없습니다.">
          {recentWorkItems.map((workItem) => (
            <button
              key={workItem.workCode}
              type="button"
              className="interactive-card"
              onClick={() => {
                onSelectWork(workItem.workCode)
                onNavigate('/work-items')
              }}
            >
              <div className="list-card-top">
                <strong>{workItem.title}</strong>
                <span>{workItem.workCode}</span>
              </div>
              <p>{workItem.owningTeamName || '팀 미지정'} · {formatEnumLabel(workItem.workStatus)}</p>
            </button>
          ))}
        </ListPanel>

        <ListPanel eyebrow="Recent Members" title="최근 사용자" emptyMessage="아직 사용자가 없습니다.">
          {recentUsers.map((user) => (
            <button
              key={user.employeeNumber}
              type="button"
              className="interactive-card"
              onClick={() => {
                onSelectUser(user.employeeNumber)
                onNavigate('/users')
              }}
            >
              <div className="list-card-top">
                <strong>{user.name}</strong>
                <span>{user.employeeNumber}</span>
              </div>
              <p>{user.roleTitle || '직책 없음'} · {user.primaryTeamName || '팀 미지정'}</p>
            </button>
          ))}
        </ListPanel>
      </section>

      <section className="content-grid">
        <ListPanel eyebrow="Team Overview" title="팀 개요" emptyMessage="아직 팀이 없습니다.">
          {teams.slice(0, 4).map((team) => (
            <button
              key={team.teamCode}
              type="button"
              className="interactive-card"
              onClick={() => {
                onSelectTeam(team.teamCode)
                onNavigate('/teams')
              }}
            >
              <div className="list-card-top">
                <strong>{team.name}</strong>
                <span>{team.teamCode}</span>
              </div>
              <p>{team.description || '설명 없음'}</p>
            </button>
          ))}
        </ListPanel>

        <article className="panel insight-panel">
          <div className="panel-header compact">
            <div>
              <p className="panel-eyebrow">Current Insight</p>
              <h2>현재 데이터 요약</h2>
            </div>
          </div>
          <div className="detail-stack">
            <div className="detail-grid">
              <div className="detail-cell">
                <span className="detail-label">가장 최근 상태</span>
                <strong>
                  {recentStatuses[0]
                    ? `${recentStatuses[0].userName} · ${formatEnumLabel(recentStatuses[0].availabilityStatus)}`
                    : '없음'}
                </strong>
              </div>
              <div className="detail-cell">
                <span className="detail-label">마지막 검토 기록</span>
                <strong>{recentWorkItems[0] ? formatDateTime(recentWorkItems[0].lastReviewedAt) : '없음'}</strong>
              </div>
            </div>
            <p className="panel-description">
              다음 단계에서는 위험 업무, 인수인계 필요 업무, 답변 대기 질문 같은 요약 지표를 더 붙이면
              대시보드 가치가 더 커집니다.
            </p>
          </div>
        </article>
      </section>
    </section>
  )
}

export function TeamsPage({
  teams,
  selectedTeamCode,
  setSelectedTeamCode,
  selectedTeam,
  selectedTeamUsers,
  selectedTeamWorkItems,
  setSelectedUserEmployeeNumber,
  startTeamEdit,
  teamForm,
  setTeamForm,
  handleTeamSubmit,
  submittingKey,
  editingTeamCode,
  resetTeamEditor,
  canManageTeams = false,
}) {
  return (
    <section className="section-stack">
      <section className="content-grid">
        <ListPanel eyebrow="Saved Teams" title="등록된 팀" emptyMessage="아직 등록된 팀이 없습니다.">
          {teams.map((team) => (
            <button
              key={team.teamCode}
              type="button"
              className={`interactive-card ${team.teamCode === selectedTeamCode ? 'active' : ''}`}
              onClick={() => setSelectedTeamCode(team.teamCode)}
            >
              <div className="list-card-top">
                <strong>{team.name}</strong>
                <span>{team.teamCode}</span>
              </div>
              <p>{team.description || '설명 없음'}</p>
            </button>
          ))}
        </ListPanel>

        <TeamDetailSection
          selectedTeam={selectedTeam}
          selectedTeamUsers={selectedTeamUsers}
          selectedTeamWorkItems={selectedTeamWorkItems}
          onSelectUser={setSelectedUserEmployeeNumber}
          actions={
            selectedTeam && canManageTeams ? (
              <button type="button" className="ghost-button" onClick={() => startTeamEdit(selectedTeam)}>
                수정 준비
              </button>
            ) : null
          }
        />
      </section>

      {canManageTeams ? (
        <TeamFormSection
          form={teamForm}
          setForm={setTeamForm}
          onSubmit={handleTeamSubmit}
          submitting={submittingKey === 'team'}
          isEditing={Boolean(editingTeamCode)}
          onCancel={resetTeamEditor}
        />
      ) : null}
    </section>
  )
}

export function UsersPage({
  users,
  selectedUserEmployeeNumber,
  setSelectedUserEmployeeNumber,
  selectedUser,
  selectedUserStatus,
  selectedUserWorkItems,
  setSelectedWorkCode,
  onOpenWorkspace,
  startUserEdit,
  startStatusEdit,
  userForm,
  setUserForm,
  teams,
  handleUserSubmit,
  submittingKey,
  editingEmployeeNumber,
  resetUserEditor,
  canManageUsers = false,
}) {
  return (
    <section className="section-stack">
      <section className="content-grid">
        <ListPanel eyebrow="Saved Users" title="등록된 사용자" emptyMessage="아직 등록된 사용자가 없습니다.">
          {users.map((user) => (
            <button
              key={user.employeeNumber}
              type="button"
              className={`interactive-card ${user.employeeNumber === selectedUserEmployeeNumber ? 'active' : ''}`}
              onClick={() => setSelectedUserEmployeeNumber(user.employeeNumber)}
            >
              <div className="list-card-top">
                <strong>{user.name}</strong>
                <span>{user.employeeNumber}</span>
              </div>
              <p>{user.roleTitle || '직책 없음'} · {user.primaryTeamName || '팀 미지정'}</p>
            </button>
          ))}
        </ListPanel>

        <UserDetailSection
          selectedUser={selectedUser}
          selectedUserStatus={selectedUserStatus}
          selectedUserWorkItems={selectedUserWorkItems}
          onSelectWork={setSelectedWorkCode}
          actions={
            selectedUser && canManageUsers ? (
              <div className="panel-actions">
                <button type="button" className="ghost-button" onClick={() => onOpenWorkspace(selectedUser.employeeNumber)}>
                  Workspace
                </button>
                <button type="button" className="ghost-button" onClick={() => startUserEdit(selectedUser)}>
                  사용자 수정
                </button>
                <button type="button" className="ghost-button" onClick={() => startStatusEdit(selectedUser, selectedUserStatus)}>
                  상태 수정
                </button>
              </div>
            ) : null
          }
        />
      </section>

      {canManageUsers ? (
        <UserFormSection
          form={userForm}
          setForm={setUserForm}
          teams={teams}
          onSubmit={handleUserSubmit}
          submitting={submittingKey === 'user'}
          isEditing={Boolean(editingEmployeeNumber)}
          onCancel={resetUserEditor}
        />
      ) : null}
    </section>
  )
}

export function StatusesPage({
  statuses,
  selectedUserEmployeeNumber,
  setSelectedUserEmployeeNumber,
  selectedUser,
  selectedUserStatus,
  selectedUserWorkItems,
  onOpenWork,
  startStatusEdit,
  statusForm,
  setStatusForm,
  users,
  handleStatusSubmit,
  submittingKey,
  editingStatusUserId,
  resetStatusEditor,
  canManageStatuses = false,
}) {
  return (
    <section className="section-stack">
      <section className="content-grid">
        <ListPanel eyebrow="Member Status" title="현재 상태 보드" emptyMessage="아직 기록된 사용자 상태가 없습니다.">
          {statuses.map((status) => (
            <button
              key={status.id}
              type="button"
              className={`interactive-card ${status.employeeNumber === selectedUserEmployeeNumber ? 'active' : ''}`}
              onClick={() => setSelectedUserEmployeeNumber(status.employeeNumber)}
            >
              <div className="list-card-top">
                <strong>{status.userName}</strong>
                <span>{formatEnumLabel(status.availabilityStatus)}</span>
              </div>
              <p>{status.statusMessage || '상태 메모 없음'}</p>
              <small>대체 담당자: {status.substituteUserName || '없음'}</small>
            </button>
          ))}
        </ListPanel>

        <UserDetailSection
          selectedUser={selectedUser}
          selectedUserStatus={selectedUserStatus}
          selectedUserWorkItems={selectedUserWorkItems}
          onSelectWork={onOpenWork}
          actions={
            selectedUser && canManageStatuses ? (
              <button type="button" className="ghost-button" onClick={() => startStatusEdit(selectedUser, selectedUserStatus)}>
                상태 수정 준비
              </button>
            ) : null
          }
        />
      </section>

      {canManageStatuses ? (
        <StatusFormSection
          form={statusForm}
          setForm={setStatusForm}
          users={users}
          onSubmit={handleStatusSubmit}
          submitting={submittingKey === 'status'}
          isEditing={Boolean(editingStatusUserId)}
          onCancel={resetStatusEditor}
        />
      ) : null}
    </section>
  )
}

export function WorkItemsPage({
  workItems,
  selectedWorkCode,
  setSelectedWorkCode,
  selectedWorkItem,
  primaryAssigneeStatus,
  backupAssigneeStatus,
  selectedWorkHandoverDocuments,
  selectedWorkPersonalWorkspaces,
  onOpenUser,
  onOpenWorkspace,
  onOpenHandover,
  onSelectHandover,
  startWorkEdit,
  workForm,
  setWorkForm,
  teams,
  users,
  handleWorkSubmit,
  submittingKey,
  editingWorkCode,
  resetWorkEditor,
  canManageWorkItems = false,
}) {
  return (
    <section className="section-stack">
      <section className="content-grid">
        <ListPanel eyebrow="Work List" title="업무 카드" emptyMessage="아직 등록된 업무가 없습니다.">
          {workItems.map((workItem) => (
            <button
              key={workItem.workCode}
              type="button"
              className={`interactive-card ${workItem.workCode === selectedWorkCode ? 'active' : ''}`}
              onClick={() => setSelectedWorkCode(workItem.workCode)}
            >
              <div className="list-card-top">
                <strong>{workItem.title}</strong>
                <span>{workItem.workCode}</span>
              </div>
              <p>
                {workItem.owningTeamName || '팀 미지정'} · {formatEnumLabel(workItem.workStatus)} · {formatEnumLabel(workItem.priority)}
              </p>
              <small>주 담당자 {workItem.primaryAssigneeName || '없음'} / 대체 {workItem.backupAssigneeName || '없음'}</small>
            </button>
          ))}
        </ListPanel>

        <WorkDetailSection
          selectedWorkItem={selectedWorkItem}
          primaryAssigneeStatus={primaryAssigneeStatus}
          backupAssigneeStatus={backupAssigneeStatus}
          selectedWorkHandoverDocuments={selectedWorkHandoverDocuments}
          selectedWorkPersonalWorkspaces={selectedWorkPersonalWorkspaces}
          onSelectUser={onOpenUser}
          onSelectWorkspace={onOpenWorkspace}
          onSelectHandover={onSelectHandover}
          actions={
            selectedWorkItem ? (
              <div className="panel-actions">
                <button type="button" className="ghost-button" onClick={() => onOpenHandover(selectedWorkItem.workCode)}>
                  이 업무로 인수인계 문서 만들기
                </button>
                {canManageWorkItems ? (
                  <button type="button" className="ghost-button" onClick={() => startWorkEdit(selectedWorkItem)}>
                    업무 수정 준비
                  </button>
                ) : null}
              </div>
            ) : null
          }
        />
      </section>

      {canManageWorkItems ? (
        <WorkFormSection
          form={workForm}
          setForm={setWorkForm}
          teams={teams}
          users={users}
          onSubmit={handleWorkSubmit}
          submitting={submittingKey === 'work'}
          isEditing={Boolean(editingWorkCode)}
          onCancel={resetWorkEditor}
        />
      ) : null}
    </section>
  )
}
