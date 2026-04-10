import {
  buildAssigneeStatusItem,
  formatDate,
  formatDateTime,
  formatEnumLabel,
  priorityTone,
  statusTone,
} from '../utils/formatters'
import {
  DescriptionBlock,
  DetailGrid,
  DetailPanel,
  MiniList,
} from './Panels'

export function TeamDetailSection({
  selectedTeam,
  selectedTeamUsers,
  selectedTeamWorkItems,
  onSelectUser,
  actions,
}) {
  return (
    <DetailPanel
      eyebrow="Team Detail"
      title={selectedTeam ? selectedTeam.name : '선택된 팀 없음'}
      description="선택한 팀의 구성원과 업무 분포를 빠르게 확인할 수 있습니다."
      actions={actions}
    >
      {selectedTeam ? (
        <>
          <DetailGrid
            items={[
              ['팀 코드', selectedTeam.teamCode],
              ['활성 여부', selectedTeam.active ? '활성' : '비활성'],
              ['등록된 사용자', `${selectedTeamUsers.length}명`],
              ['등록된 업무', `${selectedTeamWorkItems.length}건`],
            ]}
          />
          <DescriptionBlock
            title="팀 설명"
            content={selectedTeam.description || '아직 팀 설명이 없습니다.'}
          />
          <MiniList
            title="이 팀의 사용자"
            emptyMessage="이 팀에 속한 사용자가 없습니다."
            items={selectedTeamUsers.map((user) => ({
              key: user.employeeNumber,
              label: `${user.name} · ${user.roleTitle || '직책 없음'}`,
              meta: user.employeeNumber,
              onClick: () => onSelectUser(user.employeeNumber),
            }))}
          />
        </>
      ) : (
        <p className="empty-state">왼쪽 팀 카드를 눌러 상세 정보를 확인하세요.</p>
      )}
    </DetailPanel>
  )
}

export function UserDetailSection({
  selectedUser,
  selectedUserStatus,
  selectedUserWorkItems,
  onSelectWork,
  actions,
}) {
  return (
    <DetailPanel
      eyebrow="User Detail"
      title={selectedUser ? selectedUser.name : '선택된 사용자 없음'}
      description="사용자 정보, 현재 상태, 담당 업무를 한 패널에서 확인합니다."
      actions={actions}
    >
      {selectedUser ? (
        <>
          <DetailGrid
            items={[
              ['사번', selectedUser.employeeNumber],
              ['이메일', selectedUser.email],
              ['직책', selectedUser.roleTitle || '직책 없음'],
              ['소속 팀', selectedUser.primaryTeamName || '팀 미지정'],
            ]}
          />

          <div className="status-highlight">
            <div>
              <span className="detail-label">현재 상태</span>
              <strong>
                {selectedUserStatus
                  ? formatEnumLabel(selectedUserStatus.availabilityStatus)
                  : '기록 없음'}
              </strong>
            </div>
            <span className={`pill ${selectedUserStatus ? 'accent' : ''}`}>
              {selectedUserStatus?.substituteUserName
                ? `대체 담당자: ${selectedUserStatus.substituteUserName}`
                : '대체 담당자 없음'}
            </span>
          </div>

          <DescriptionBlock
            title="상태 메모"
            content={selectedUserStatus?.statusMessage || '상태 메모가 없습니다.'}
          />

          <DetailGrid
            items={[
              ['시작 시각', formatDateTime(selectedUserStatus?.availableFrom)],
              ['복귀 예정', formatDateTime(selectedUserStatus?.availableUntil)],
              ['활성 여부', selectedUser.active ? '활성' : '비활성'],
              ['연결된 업무 수', `${selectedUserWorkItems.length}건`],
            ]}
          />

          <MiniList
            title="담당 업무"
            emptyMessage="이 사용자와 연결된 업무가 없습니다."
            items={selectedUserWorkItems.map((workItem) => ({
              key: workItem.workCode,
              label: workItem.title,
              meta: `${formatEnumLabel(workItem.workStatus)} · ${formatEnumLabel(workItem.priority)}`,
              onClick: () => onSelectWork(workItem.workCode),
            }))}
          />
        </>
      ) : (
        <p className="empty-state">왼쪽 사용자 카드를 눌러 상세 정보를 확인하세요.</p>
      )}
    </DetailPanel>
  )
}

export function WorkDetailSection({
  selectedWorkItem,
  primaryAssigneeStatus,
  backupAssigneeStatus,
  selectedWorkHandoverDocuments,
  onSelectUser,
  onSelectHandover,
  actions,
}) {
  return (
    <DetailPanel
      eyebrow="Work Detail"
      title={selectedWorkItem ? selectedWorkItem.title : '선택된 업무 없음'}
      description="긴 요약과 담당자 상태를 함께 보면서 업무 연속성 위험을 파악합니다."
      actions={actions}
    >
      {selectedWorkItem ? (
        <>
          <div className="detail-header-row">
            <span className="detail-code">{selectedWorkItem.workCode}</span>
            <div className="pill-row">
              <span className={`pill ${statusTone(selectedWorkItem.workStatus)}`}>
                {formatEnumLabel(selectedWorkItem.workStatus)}
              </span>
              <span className={`pill ${priorityTone(selectedWorkItem.priority)}`}>
                {formatEnumLabel(selectedWorkItem.priority)}
              </span>
            </div>
          </div>

          <DescriptionBlock
            title="업무 요약"
            content={selectedWorkItem.summary || '등록된 업무 요약이 없습니다.'}
          />

          <DetailGrid
            items={[
              ['소유 팀', selectedWorkItem.owningTeamName || '팀 미지정'],
              ['주 담당자', selectedWorkItem.primaryAssigneeName || '없음'],
              ['대체 담당자', selectedWorkItem.backupAssigneeName || '없음'],
              ['마감일', formatDate(selectedWorkItem.dueDate)],
              ['마지막 검토', formatDateTime(selectedWorkItem.lastReviewedAt)],
              ['지식 편중 위험', selectedWorkItem.criticalKnowledgeRisk ? '예' : '아니오'],
              ['인수인계 필요', selectedWorkItem.needsHandover ? '예' : '아니오'],
            ]}
          />

          <MiniList
            title="담당자 상태"
            emptyMessage="연결된 담당자 상태 정보가 없습니다."
            items={[
              buildAssigneeStatusItem(
                '주 담당자',
                selectedWorkItem.primaryAssigneeName,
                primaryAssigneeStatus,
                () =>
                  selectedWorkItem.primaryAssigneeEmployeeNumber &&
                  onSelectUser(selectedWorkItem.primaryAssigneeEmployeeNumber),
              ),
              buildAssigneeStatusItem(
                '대체 담당자',
                selectedWorkItem.backupAssigneeName,
                backupAssigneeStatus,
                () =>
                  selectedWorkItem.backupAssigneeEmployeeNumber &&
                  onSelectUser(selectedWorkItem.backupAssigneeEmployeeNumber),
              ),
            ].filter(Boolean)}
          />

          <MiniList
            title="연결된 인수인계 문서"
            emptyMessage="아직 연결된 인수인계 문서가 없습니다."
            items={(selectedWorkHandoverDocuments || []).map((document) => ({
              key: String(document.id),
              label: document.title,
              meta: `수정 ${formatDateTime(document.updatedAt)} · 작성자 ${document.authorName}`,
              onClick: () => onSelectHandover(document.id, document.workCode),
            }))}
          />
        </>
      ) : (
        <p className="empty-state">업무 카드를 눌러 상세 정보를 확인하세요.</p>
      )}
    </DetailPanel>
  )
}
