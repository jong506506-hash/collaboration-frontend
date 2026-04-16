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
      title={selectedTeam ? selectedTeam.name : 'No team selected'}
      description="Review team details, linked members, and work distribution in one place."
      actions={actions}
    >
      {selectedTeam ? (
        <>
          <DetailGrid
            items={[
              ['Team Code', selectedTeam.teamCode],
              ['Active', selectedTeam.active ? 'Active' : 'Inactive'],
              ['Registered Members', `${selectedTeamUsers.length}`],
              ['Tracked Work Items', `${selectedTeamWorkItems.length}`],
            ]}
          />
          <DescriptionBlock
            title="Team Description"
            content={selectedTeam.description || 'No team description has been written yet.'}
          />
          <MiniList
            title="Team Members"
            emptyMessage="There are no members linked to this team yet."
            items={selectedTeamUsers.map((user) => ({
              key: user.employeeNumber,
              label: `${user.name} / ${user.roleTitle || 'No role title'}`,
              meta: user.employeeNumber,
              onClick: () => onSelectUser(user.employeeNumber),
            }))}
          />
        </>
      ) : (
        <p className="empty-state">Choose a team card to review its details.</p>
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
      title={selectedUser ? selectedUser.name : 'No user selected'}
      description="See user profile, current availability, and connected work items."
      actions={actions}
    >
      {selectedUser ? (
        <>
          <DetailGrid
            items={[
              ['Employee Number', selectedUser.employeeNumber],
              ['Email', selectedUser.email],
              ['Role Title', selectedUser.roleTitle || 'No role title'],
              ['Primary Team', selectedUser.primaryTeamName || 'No team assigned'],
            ]}
          />

          <div className="status-highlight">
            <div>
              <span className="detail-label">Current Status</span>
              <strong>
                {selectedUserStatus
                  ? formatEnumLabel(selectedUserStatus.availabilityStatus)
                  : 'No status recorded'}
              </strong>
            </div>
            <span className={`pill ${selectedUserStatus ? 'accent' : ''}`}>
              {selectedUserStatus?.substituteUserName
                ? `Backup: ${selectedUserStatus.substituteUserName}`
                : 'No backup user'}
            </span>
          </div>

          <DescriptionBlock
            title="Status Note"
            content={selectedUserStatus?.statusMessage || 'No status note has been added.'}
          />

          <DetailGrid
            items={[
              ['Available From', formatDateTime(selectedUserStatus?.availableFrom)],
              ['Available Until', formatDateTime(selectedUserStatus?.availableUntil)],
              ['Active', selectedUser.active ? 'Active' : 'Inactive'],
              ['Connected Work Items', `${selectedUserWorkItems.length}`],
            ]}
          />

          <MiniList
            title="Assigned Work Items"
            emptyMessage="No work items are connected to this user yet."
            items={selectedUserWorkItems.map((workItem) => ({
              key: workItem.workCode,
              label: workItem.title,
              meta: `${formatEnumLabel(workItem.workStatus)} / ${formatEnumLabel(workItem.priority)}`,
              onClick: () => onSelectWork(workItem.workCode),
            }))}
          />
        </>
      ) : (
        <p className="empty-state">Choose a user card to review detailed information.</p>
      )}
    </DetailPanel>
  )
}

export function WorkDetailSection({
  selectedWorkItem,
  primaryAssigneeStatus,
  backupAssigneeStatus,
  selectedWorkHandoverDocuments,
  selectedWorkPersonalWorkspaces,
  onSelectUser,
  onSelectWorkspace,
  onSelectHandover,
  actions,
}) {
  return (
    <DetailPanel
      eyebrow="Work Detail"
      title={selectedWorkItem ? selectedWorkItem.title : 'No work selected'}
      description="Review the work summary, assignee status, handover docs, and linked workspaces."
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
            title="Work Summary"
            content={selectedWorkItem.summary || 'No work summary has been recorded yet.'}
          />

          <DetailGrid
            items={[
              ['Owning Team', selectedWorkItem.owningTeamName || 'No team assigned'],
              ['Primary Assignee', selectedWorkItem.primaryAssigneeName || 'None'],
              ['Backup Assignee', selectedWorkItem.backupAssigneeName || 'None'],
              ['Due Date', formatDate(selectedWorkItem.dueDate)],
              ['Last Reviewed', formatDateTime(selectedWorkItem.lastReviewedAt)],
              ['Knowledge Risk', selectedWorkItem.criticalKnowledgeRisk ? 'Yes' : 'No'],
              ['Needs Handover', selectedWorkItem.needsHandover ? 'Yes' : 'No'],
            ]}
          />

          <MiniList
            title="Assignee Status"
            emptyMessage="No linked assignee status is available."
            items={[
              buildAssigneeStatusItem(
                'Primary Assignee',
                selectedWorkItem.primaryAssigneeName,
                primaryAssigneeStatus,
                () =>
                  selectedWorkItem.primaryAssigneeEmployeeNumber &&
                  onSelectUser(selectedWorkItem.primaryAssigneeEmployeeNumber),
              ),
              buildAssigneeStatusItem(
                'Backup Assignee',
                selectedWorkItem.backupAssigneeName,
                backupAssigneeStatus,
                () =>
                  selectedWorkItem.backupAssigneeEmployeeNumber &&
                  onSelectUser(selectedWorkItem.backupAssigneeEmployeeNumber),
              ),
            ].filter(Boolean)}
          />

          <MiniList
            title="Linked Handover Documents"
            emptyMessage="No linked handover documents yet."
            items={(selectedWorkHandoverDocuments || []).map((document) => ({
              key: String(document.id),
              label: document.title,
              meta: `Updated ${formatDateTime(document.updatedAt)} / author ${document.authorName}`,
              onClick: () => onSelectHandover(document.id, document.workCode),
            }))}
          />

          <MiniList
            title="Linked Personal Workspaces"
            emptyMessage="No linked personal workspace yet."
            items={(selectedWorkPersonalWorkspaces || []).map((workspace) => ({
              key: workspace.ownerEmployeeNumber,
              label: workspace.title,
              meta: `${workspace.ownerName} / ${formatEnumLabel(workspace.visibilityScope)}`,
              onClick: () => onSelectWorkspace(workspace.ownerEmployeeNumber),
            }))}
          />
        </>
      ) : (
        <p className="empty-state">Choose a work card to review its linked continuity details.</p>
      )}
    </DetailPanel>
  )
}
