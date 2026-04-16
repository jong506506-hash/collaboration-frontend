import { useEffect, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { DescriptionBlock, DetailGrid, DetailPanel, FormPanel, ListPanel, MiniList } from '../components/Panels'
import { formatDateTime, formatEnumLabel } from '../utils/formatters'

export const personalWorkspaceFormInitialState = {
  ownerEmployeeNumber: '',
  title: '',
  visibilityScope: 'TEAM',
  roleSummary: '',
  responsibilitySummary: '',
  currentFocus: '',
  recurringWorkNotes: '',
  faqNotes: '',
  cautionNotes: '',
  systemNotes: '',
  referenceLinks: '',
  linkedWorkCodes: [],
  linkedHandoverDocumentIds: [],
}

export function PersonalWorkspacePage({
  currentUser,
  workspaces,
  users,
  workItems,
  handoverDocuments,
  selectedWorkspaceEmployeeNumber,
  setSelectedWorkspaceEmployeeNumber,
  form,
  setForm,
  onSubmit,
  onStartEdit,
  onCancelEdit,
  submittingKey,
  editingWorkspaceEmployeeNumber,
  canManageAllWorkspaces,
  onOpenUser,
  onOpenWork,
  onOpenHandover,
}) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const requestedEmployeeNumber = searchParams.get('employeeNumber') || ''

  useEffect(() => {
    if (requestedEmployeeNumber && requestedEmployeeNumber !== selectedWorkspaceEmployeeNumber) {
      setSelectedWorkspaceEmployeeNumber(requestedEmployeeNumber)
    }
  }, [requestedEmployeeNumber, selectedWorkspaceEmployeeNumber, setSelectedWorkspaceEmployeeNumber])

  const selectedWorkspace = useMemo(() => {
    if (!workspaces.length) {
      return null
    }
    if (requestedEmployeeNumber) {
      return workspaces.find((workspace) => workspace.ownerEmployeeNumber === requestedEmployeeNumber) ?? null
    }
    if (selectedWorkspaceEmployeeNumber) {
      return workspaces.find((workspace) => workspace.ownerEmployeeNumber === selectedWorkspaceEmployeeNumber) ?? null
    }
    return workspaces.find((workspace) => workspace.ownerEmployeeNumber === currentUser?.employeeNumber) ?? workspaces[0]
  }, [workspaces, selectedWorkspaceEmployeeNumber, requestedEmployeeNumber, currentUser?.employeeNumber])

  const owner = useMemo(
    () => users.find((user) => user.employeeNumber === (selectedWorkspace?.ownerEmployeeNumber || form.ownerEmployeeNumber)) ?? null,
    [users, selectedWorkspace, form.ownerEmployeeNumber],
  )

  const workOptions = useMemo(
    () =>
      workItems.map((workItem) => ({
        value: workItem.workCode,
        label: `${workItem.title} (${workItem.workCode})`,
      })),
    [workItems],
  )

  const handoverOptions = useMemo(
    () =>
      handoverDocuments.map((document) => ({
        value: String(document.id),
        label: `${document.title} (${document.workCode})`,
      })),
    [handoverDocuments],
  )

  function handleMultiSelectChange(name, values) {
    setForm((current) => ({
      ...current,
      [name]: values,
    }))
  }

  function openWorkspace(employeeNumber) {
    navigate(`/my-workspace?employeeNumber=${encodeURIComponent(employeeNumber)}`)
  }

  return (
    <section className="section-stack">
      <section className="content-grid">
        <ListPanel
          eyebrow="Personal Workspaces"
          title={canManageAllWorkspaces ? 'Workspace Directory' : 'My Workspace'}
          emptyMessage="No personal workspace has been written yet."
        >
          {workspaces.map((workspace) => (
            <button
              key={workspace.ownerEmployeeNumber}
              type="button"
              className={`interactive-card ${workspace.ownerEmployeeNumber === selectedWorkspace?.ownerEmployeeNumber ? 'active' : ''}`}
              onClick={() => openWorkspace(workspace.ownerEmployeeNumber)}
            >
              <div className="list-card-top">
                <strong>{workspace.ownerName}</strong>
                <span>{workspace.visibilityScope}</span>
              </div>
              <p>{workspace.title}</p>
              <small>{workspace.ownerTeamName || 'No team'} / updated {formatDateTime(workspace.updatedAt)}</small>
            </button>
          ))}
        </ListPanel>

        <DetailPanel
          eyebrow="Workspace Detail"
          title={selectedWorkspace ? selectedWorkspace.title : 'No workspace selected'}
          description="Role summary, recurring work, FAQs, and linked continuity documents stay together here."
          actions={
            selectedWorkspace ? (
              <div className="panel-actions">
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => onOpenUser(selectedWorkspace.ownerEmployeeNumber)}
                >
                  Open user
                </button>
                {(canManageAllWorkspaces || currentUser?.employeeNumber === selectedWorkspace.ownerEmployeeNumber) ? (
                  <button type="button" className="ghost-button" onClick={() => onStartEdit(selectedWorkspace)}>
                    Edit workspace
                  </button>
                ) : null}
              </div>
            ) : null
          }
        >
          {selectedWorkspace ? (
            <>
              <DetailGrid
                items={[
                  ['Owner', `${selectedWorkspace.ownerName} (${selectedWorkspace.ownerEmployeeNumber})`],
                  ['Role', selectedWorkspace.ownerRoleTitle || 'No role title'],
                  ['Team', selectedWorkspace.ownerTeamName || 'No team'],
                  ['Visibility', formatEnumLabel(selectedWorkspace.visibilityScope)],
                  ['Created', formatDateTime(selectedWorkspace.createdAt)],
                  ['Updated', formatDateTime(selectedWorkspace.updatedAt)],
                ]}
              />
              <DescriptionBlock title="Role Summary" content={selectedWorkspace.roleSummary || 'No role summary yet.'} />
              <DescriptionBlock title="Responsibility Summary" content={selectedWorkspace.responsibilitySummary || 'No responsibility summary yet.'} />
              <DescriptionBlock title="Current Focus" content={selectedWorkspace.currentFocus || 'No current focus recorded.'} />
              <DescriptionBlock title="Recurring Work Notes" content={selectedWorkspace.recurringWorkNotes || 'No recurring work notes yet.'} />
              <DescriptionBlock title="FAQ Notes" content={selectedWorkspace.faqNotes || 'No FAQ notes yet.'} />
              <DescriptionBlock title="Caution Notes" content={selectedWorkspace.cautionNotes || 'No caution notes yet.'} />
              <DescriptionBlock title="Systems and Links" content={selectedWorkspace.systemNotes || 'No systems documented yet.'} />
              <DescriptionBlock title="Reference Links" content={selectedWorkspace.referenceLinks || 'No reference links yet.'} />
              <MiniList
                title="Linked Work Items"
                emptyMessage="No linked work items."
                items={selectedWorkspace.linkedWorkItems.map((item) => ({
                  key: item.workCode,
                  label: item.title,
                  meta: `${formatEnumLabel(item.workStatus)} / ${formatEnumLabel(item.priority)}`,
                  onClick: () => onOpenWork(item.workCode),
                }))}
              />
              <MiniList
                title="Linked Handover Documents"
                emptyMessage="No linked handover documents."
                items={selectedWorkspace.linkedHandoverDocuments.map((document) => ({
                  key: String(document.id),
                  label: document.title,
                  meta: `${document.workTitle || document.workCode}`,
                  onClick: () => onOpenHandover(document.id, document.workCode),
                }))}
              />
            </>
          ) : (
            <p className="empty-state">Select a workspace card or create your own workspace to begin.</p>
          )}
        </DetailPanel>
      </section>

      <FormPanel
        eyebrow="Workspace Editor"
        title={editingWorkspaceEmployeeNumber ? 'Update Personal Workspace' : 'Create Personal Workspace'}
        description="This is the first layer of reusable work knowledge that later search and LLM features will read."
      >
        <form className="form-stack" onSubmit={onSubmit}>
          <div className="field-row">
            <label>
              <span>Owner</span>
              {canManageAllWorkspaces ? (
                <select
                  value={form.ownerEmployeeNumber}
                  onChange={(event) => setForm((current) => ({ ...current, ownerEmployeeNumber: event.target.value }))}
                  required
                >
                  <option value="">Select owner</option>
                  {users.map((user) => (
                    <option key={user.employeeNumber} value={user.employeeNumber}>
                      {user.name} ({user.employeeNumber})
                    </option>
                  ))}
                </select>
              ) : (
                <input value={owner ? `${owner.name} (${owner.employeeNumber})` : currentUser?.employeeNumber || ''} disabled />
              )}
            </label>
            <label>
              <span>Visibility</span>
              <select
                value={form.visibilityScope}
                onChange={(event) => setForm((current) => ({ ...current, visibilityScope: event.target.value }))}
              >
                <option value="PRIVATE">PRIVATE</option>
                <option value="TEAM">TEAM</option>
                <option value="COMPANY">COMPANY</option>
              </select>
            </label>
          </div>

          <label>
            <span>Workspace Title</span>
            <input
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              placeholder="홍길동 업무 공간"
              required
            />
          </label>

          <label>
            <span>Role Summary</span>
            <textarea
              value={form.roleSummary}
              onChange={(event) => setForm((current) => ({ ...current, roleSummary: event.target.value }))}
              rows="3"
              placeholder="어떤 역할을 맡고 있는지 간단히 정리합니다."
            />
          </label>

          <label>
            <span>Responsibility Summary</span>
            <textarea
              value={form.responsibilitySummary}
              onChange={(event) => setForm((current) => ({ ...current, responsibilitySummary: event.target.value }))}
              rows="3"
              placeholder="핵심 담당 범위와 자주 맡는 업무를 정리합니다."
            />
          </label>

          <label>
            <span>Current Focus</span>
            <textarea
              value={form.currentFocus}
              onChange={(event) => setForm((current) => ({ ...current, currentFocus: event.target.value }))}
              rows="3"
              placeholder="지금 집중하고 있는 업무나 진행 상황을 적습니다."
            />
          </label>

          <label>
            <span>Recurring Work Notes</span>
            <textarea
              value={form.recurringWorkNotes}
              onChange={(event) => setForm((current) => ({ ...current, recurringWorkNotes: event.target.value }))}
              rows="4"
              placeholder="매일/매주/매월 반복되는 업무 절차를 적습니다."
            />
          </label>

          <label>
            <span>FAQ Notes</span>
            <textarea
              value={form.faqNotes}
              onChange={(event) => setForm((current) => ({ ...current, faqNotes: event.target.value }))}
              rows="4"
              placeholder="자주 받는 질문과 짧은 답변 포인트를 적습니다."
            />
          </label>

          <label>
            <span>Caution Notes</span>
            <textarea
              value={form.cautionNotes}
              onChange={(event) => setForm((current) => ({ ...current, cautionNotes: event.target.value }))}
              rows="3"
              placeholder="실수하기 쉬운 점, 주의할 점을 적습니다."
            />
          </label>

          <label>
            <span>Systems and Links Notes</span>
            <textarea
              value={form.systemNotes}
              onChange={(event) => setForm((current) => ({ ...current, systemNotes: event.target.value }))}
              rows="3"
              placeholder="자주 쓰는 시스템과 문서 위치를 설명합니다."
            />
          </label>

          <label>
            <span>Reference Links</span>
            <textarea
              value={form.referenceLinks}
              onChange={(event) => setForm((current) => ({ ...current, referenceLinks: event.target.value }))}
              rows="3"
              placeholder="관련 링크를 줄 단위로 정리합니다."
            />
          </label>

          <div className="field-row">
            <label>
              <span>Linked Work Items</span>
              <select
                multiple
                value={form.linkedWorkCodes}
                onChange={(event) => handleMultiSelectChange('linkedWorkCodes', Array.from(event.target.selectedOptions, (option) => option.value))}
                size={Math.min(5, Math.max(3, workOptions.length || 3))}
              >
                {workOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Linked Handover Documents</span>
              <select
                multiple
                value={form.linkedHandoverDocumentIds.map(String)}
                onChange={(event) =>
                  handleMultiSelectChange(
                    'linkedHandoverDocumentIds',
                    Array.from(event.target.selectedOptions, (option) => Number(option.value)),
                  )
                }
                size={Math.min(5, Math.max(3, handoverOptions.length || 3))}
              >
                {handoverOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="form-action-row">
            <button className="submit-button" type="submit" disabled={submittingKey === 'workspace'}>
              {submittingKey === 'workspace'
                ? 'Saving...'
                : editingWorkspaceEmployeeNumber
                  ? 'Update workspace'
                  : 'Save workspace'}
            </button>
            {editingWorkspaceEmployeeNumber ? (
              <button type="button" className="ghost-button" onClick={onCancelEdit}>
                Back to fresh form
              </button>
            ) : null}
          </div>
        </form>
      </FormPanel>
    </section>
  )
}
