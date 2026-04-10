import { useEffect, useMemo } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { DescriptionBlock, DetailGrid, DetailPanel, FormPanel, ListPanel } from '../components/Panels'
import { formatDateTime } from '../utils/formatters'

export const handoverFormInitialState = {
  workCode: '',
  title: '',
  currentStateSummary: '',
  pendingActions: '',
  relatedSystems: '',
  keyContacts: '',
  handoverNotes: '',
  riskNotes: '',
  lastVerifiedAt: '',
}

export function HandoverRoutePage(props) {
  const { documentId } = useParams()
  const activeDocumentId = documentId ? Number(documentId) : null

  return <HandoverPage {...props} activeDocumentId={activeDocumentId} />
}

function HandoverPage({
  activeDocumentId,
  documents,
  workItems,
  form,
  setForm,
  submittingKey,
  canManageDocuments,
  editingDocumentId,
  onSubmit,
  onStartEdit,
  onCancelEdit,
  onOpenWork,
}) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const filteredWorkCode = searchParams.get('workCode') || ''
  const createMode = searchParams.get('create') === '1'

  const activeDocuments = useMemo(() => {
    if (!filteredWorkCode) {
      return documents
    }
    return documents.filter((document) => document.workCode === filteredWorkCode)
  }, [documents, filteredWorkCode])

  const selectedDocument = useMemo(() => {
    if (createMode && !editingDocumentId) {
      return null
    }
    if (activeDocuments.length === 0) {
      return null
    }
    const found = activeDocuments.find((document) => document.id === activeDocumentId)
    return found ?? activeDocuments[0]
  }, [activeDocumentId, activeDocuments, createMode, editingDocumentId])

  useEffect(() => {
    if (!filteredWorkCode) {
      return
    }
    if (!editingDocumentId) {
      setForm((current) => ({
        ...(createMode ? handoverFormInitialState : current),
        workCode: filteredWorkCode,
      }))
    }
  }, [filteredWorkCode, editingDocumentId, setForm, createMode])

  function openDocument(documentId) {
    const query = filteredWorkCode ? `?workCode=${encodeURIComponent(filteredWorkCode)}` : ''
    navigate(`/handover-docs/${documentId}${query}`)
  }

  const workFilterTitle = filteredWorkCode
    ? workItems.find((workItem) => workItem.workCode === filteredWorkCode)?.title || filteredWorkCode
    : '전체 업무'

  return (
    <section className="section-stack">
      <section className="content-grid">
        <ListPanel
          eyebrow="Handover Documents"
          title={filteredWorkCode ? `${workFilterTitle} 문서` : '인수인계 문서'}
          emptyMessage="아직 등록된 인수인계 문서가 없습니다."
        >
          {activeDocuments.map((document) => (
            <button
              key={document.id}
              type="button"
              className={`interactive-card ${selectedDocument?.id === document.id ? 'active' : ''}`}
              onClick={() => openDocument(document.id)}
            >
              <div className="list-card-top">
                <strong>{document.title}</strong>
                <span>{document.workCode}</span>
              </div>
              <p>{document.workTitle}</p>
              <small>
                작성자 {document.authorName} · 수정 {formatDateTime(document.updatedAt)}
              </small>
            </button>
          ))}
        </ListPanel>

        <DetailPanel
          eyebrow="Handover Detail"
          title={selectedDocument ? selectedDocument.title : '선택된 문서 없음'}
          description="업무 맥락, 다음 담당자의 액션, 관련 시스템과 위험 메모를 한 번에 확인합니다."
          actions={
            selectedDocument && canManageDocuments ? (
              <div className="panel-actions">
                <button type="button" className="ghost-button" onClick={() => onOpenWork(selectedDocument.workCode)}>
                  연결 업무 보기
                </button>
                <button type="button" className="ghost-button" onClick={() => onStartEdit(selectedDocument)}>
                  문서 수정
                </button>
              </div>
            ) : selectedDocument ? (
              <button type="button" className="ghost-button" onClick={() => onOpenWork(selectedDocument.workCode)}>
                연결 업무 보기
              </button>
            ) : null
          }
        >
          {selectedDocument ? (
            <>
              <DetailGrid
                items={[
                  ['업무 코드', selectedDocument.workCode],
                  ['업무명', selectedDocument.workTitle],
                  ['작성자', `${selectedDocument.authorName} (${selectedDocument.authorEmployeeNumber})`],
                  ['생성 시각', formatDateTime(selectedDocument.createdAt)],
                  ['마지막 수정', formatDateTime(selectedDocument.updatedAt)],
                  ['마지막 검증', formatDateTime(selectedDocument.lastVerifiedAt)],
                ]}
              />
              <DescriptionBlock title="현재 진행 상태" content={selectedDocument.currentStateSummary || '기록 없음'} />
              <DescriptionBlock title="다음 담당자 액션" content={selectedDocument.pendingActions || '기록 없음'} />
              <DescriptionBlock title="관련 시스템과 링크" content={selectedDocument.relatedSystems || '기록 없음'} />
              <DescriptionBlock title="핵심 연락처" content={selectedDocument.keyContacts || '기록 없음'} />
              <DescriptionBlock title="인수인계 메모" content={selectedDocument.handoverNotes || '기록 없음'} />
              <DescriptionBlock title="위험 메모" content={selectedDocument.riskNotes || '기록 없음'} />
            </>
          ) : (
            <p className="empty-state">왼쪽 문서 목록에서 인수인계 문서를 선택하면 상세 내용을 볼 수 있습니다.</p>
          )}
        </DetailPanel>
      </section>

      {canManageDocuments ? (
        <FormPanel
          eyebrow="Handover Editor"
          title={editingDocumentId ? '인수인계 문서 수정' : '인수인계 문서 작성'}
          description="운영 상태, 다음 액션, 관련 시스템과 주의사항을 구조화해 남깁니다."
        >
          <form className="form-stack" onSubmit={onSubmit}>
            <div className="field-row">
              <label>
                <span>연결 업무</span>
                <select
                  value={form.workCode}
                  onChange={(event) => updateForm(setForm, 'workCode', event.target.value)}
                  required
                >
                  <option value="">선택하세요</option>
                  {workItems.map((workItem) => (
                    <option key={workItem.workCode} value={workItem.workCode}>
                      {workItem.title} ({workItem.workCode})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>문서 제목</span>
                <input
                  value={form.title}
                  onChange={(event) => updateForm(setForm, 'title', event.target.value)}
                  placeholder="결제 예외 처리 인수인계"
                  required
                />
              </label>
            </div>

            <label>
              <span>현재 진행 상태</span>
              <textarea
                value={form.currentStateSummary}
                onChange={(event) => updateForm(setForm, 'currentStateSummary', event.target.value)}
                rows="4"
                placeholder="어디까지 진행되었는지, 현재 멈춘 지점은 무엇인지 적어주세요."
              />
            </label>

            <label>
              <span>다음 담당자 액션</span>
              <textarea
                value={form.pendingActions}
                onChange={(event) => updateForm(setForm, 'pendingActions', event.target.value)}
                rows="4"
                placeholder="다음 담당자가 바로 해야 할 일과 순서를 적어주세요."
              />
            </label>

            <div className="field-row">
              <label>
                <span>관련 시스템 / 링크</span>
                <input
                  value={form.relatedSystems}
                  onChange={(event) => updateForm(setForm, 'relatedSystems', event.target.value)}
                  placeholder="Billing Admin, CRM, Confluence 링크"
                />
              </label>
              <label>
                <span>핵심 연락처</span>
                <input
                  value={form.keyContacts}
                  onChange={(event) => updateForm(setForm, 'keyContacts', event.target.value)}
                  placeholder="정산팀 김OO / 운영팀 박OO"
                />
              </label>
            </div>

            <label>
              <span>인수인계 메모</span>
              <textarea
                value={form.handoverNotes}
                onChange={(event) => updateForm(setForm, 'handoverNotes', event.target.value)}
                rows="4"
                placeholder="주의사항, 관행, 비상 대응 방식 등을 남겨주세요."
              />
            </label>

            <label>
              <span>위험 메모</span>
              <textarea
                value={form.riskNotes}
                onChange={(event) => updateForm(setForm, 'riskNotes', event.target.value)}
                rows="3"
                placeholder="지식 편중, 승인 의존, 고객 이슈 등 위험 요소를 적어주세요."
              />
            </label>

            <label>
              <span>마지막 검증 시각</span>
              <input
                type="datetime-local"
                value={form.lastVerifiedAt}
                onChange={(event) => updateForm(setForm, 'lastVerifiedAt', event.target.value)}
              />
            </label>

            <div className="form-action-row">
              <button className="submit-button" type="submit" disabled={submittingKey === 'handover'}>
                {submittingKey === 'handover'
                  ? '저장 중...'
                  : editingDocumentId
                    ? '문서 수정'
                    : '문서 저장'}
              </button>
              {editingDocumentId ? (
                <button type="button" className="ghost-button" onClick={onCancelEdit}>
                  새 문서 작성으로 전환
                </button>
              ) : null}
            </div>
          </form>
        </FormPanel>
      ) : null}
    </section>
  )
}

function updateForm(setter, name, value) {
  setter((current) => ({
    ...current,
    [name]: value,
  }))
}
