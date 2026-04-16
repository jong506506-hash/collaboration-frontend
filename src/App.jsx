import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import './App.css'
import { buildStatusPayload, buildWorkPayload } from './components/FormSections'
import { SignupApprovalPanel, SignupRequestFormSection } from './components/AccessSections'
import {
  DashboardPage,
  StatusesPage,
  TeamsPage,
  UsersPage,
  WorkItemsPage,
} from './pages/ManagementPages'
import { HandoverRoutePage, handoverFormInitialState } from './pages/HandoverPages'
import { PersonalWorkspacePage, personalWorkspaceFormInitialState } from './pages/WorkspacePages'
import { SearchPage } from './pages/SearchPages'
import {
  QuestionCenterRoutePage,
  questionAnswerFormInitialState,
  questionFormInitialState,
  questionStatusFormInitialState,
} from './pages/QuestionPages'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8082'
const ACTIVE_USER_STORAGE_KEY = 'collaboration-active-user'

const teamFormInitialState = { teamCode: '', name: '', description: '', active: true }
const userFormInitialState = {
  employeeNumber: '',
  name: '',
  email: '',
  roleTitle: '',
  password: '',
  userRole: 'MEMBER',
  primaryTeamCode: '',
  active: true,
}
const statusFormInitialState = {
  userId: '',
  availabilityStatus: 'AVAILABLE',
  statusMessage: '',
  substituteEmployeeNumber: '',
  availableFrom: '',
  availableUntil: '',
}
const workFormInitialState = {
  workCode: '',
  title: '',
  summary: '',
  owningTeamCode: '',
  primaryAssigneeEmployeeNumber: '',
  backupAssigneeEmployeeNumber: '',
  workStatus: 'IN_PROGRESS',
  priority: 'MEDIUM',
  dueDate: '',
  criticalKnowledgeRisk: false,
  needsHandover: false,
  lastReviewedAt: '',
}
const loginFormInitialState = {
  employeeNumber: '',
  password: '',
}
const signupRequestFormInitialState = {
  employeeNumber: '',
  name: '',
  email: '',
  roleTitle: '',
  requestedTeamCode: '',
  requestedTeamName: '',
  password: '',
}

function App() {
  const navigate = useNavigate()
  const location = useLocation()
  const initialUser = readStoredActiveUser()

  const [teams, setTeams] = useState([])
  const [users, setUsers] = useState([])
  const [statuses, setStatuses] = useState([])
  const [workItems, setWorkItems] = useState([])
  const [handoverDocuments, setHandoverDocuments] = useState([])
  const [personalWorkspaces, setPersonalWorkspaces] = useState([])
  const [questionThreads, setQuestionThreads] = useState([])
  const [notifications, setNotifications] = useState([])
  const [signupRequests, setSignupRequests] = useState([])

  const [currentUser, setCurrentUser] = useState(initialUser)
  const [loading, setLoading] = useState(Boolean(initialUser))
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [submittingKey, setSubmittingKey] = useState('')
  const [questionDetailLoading, setQuestionDetailLoading] = useState(false)

  const [selectedTeamCode, setSelectedTeamCode] = useState('')
  const [selectedUserEmployeeNumber, setSelectedUserEmployeeNumber] = useState('')
  const [selectedWorkCode, setSelectedWorkCode] = useState('')
  const [selectedWorkspaceEmployeeNumber, setSelectedWorkspaceEmployeeNumber] = useState('')
  const [selectedQuestionDetail, setSelectedQuestionDetail] = useState(null)
  const [editingHandoverDocumentId, setEditingHandoverDocumentId] = useState('')

  const [editingTeamCode, setEditingTeamCode] = useState('')
  const [editingEmployeeNumber, setEditingEmployeeNumber] = useState('')
  const [editingStatusUserId, setEditingStatusUserId] = useState('')
  const [editingWorkCode, setEditingWorkCode] = useState('')
  const [editingWorkspaceEmployeeNumber, setEditingWorkspaceEmployeeNumber] = useState('')

  const [teamForm, setTeamForm] = useState(teamFormInitialState)
  const [userForm, setUserForm] = useState(userFormInitialState)
  const [statusForm, setStatusForm] = useState(statusFormInitialState)
  const [workForm, setWorkForm] = useState(workFormInitialState)
  const [handoverForm, setHandoverForm] = useState(handoverFormInitialState)
  const [personalWorkspaceForm, setPersonalWorkspaceForm] = useState(personalWorkspaceFormInitialState)
  const [questionForm, setQuestionForm] = useState(questionFormInitialState)
  const [questionAnswerForm, setQuestionAnswerForm] = useState(questionAnswerFormInitialState)
  const [questionStatusForm, setQuestionStatusForm] = useState(questionStatusFormInitialState)
  const [loginForm, setLoginForm] = useState(loginFormInitialState)
  const [signupRequestForm, setSignupRequestForm] = useState(signupRequestFormInitialState)

  const currentUserRole = currentUser?.userRole ?? 'MEMBER'
  const isAdmin = currentUserRole === 'ADMIN'
  const isManager = currentUserRole === 'MANAGER'
  const canManageTeams = isAdmin
  const canManageUsers = isAdmin
  const canManageWorkItems = isAdmin || isManager
  const canManageAllWorkspaces = isAdmin || isManager

  const unreadNotificationCount = notifications.filter((notification) => !notification.read).length
  const recentUnreadNotifications = notifications.filter((notification) => !notification.read).slice(0, 5)
  const previousUnreadCountRef = useRef(unreadNotificationCount)

  const availableNavItems = useMemo(() => [
    { to: '/dashboard', label: '대시보드', end: false },
    { to: '/teams', label: '팀', end: false },
    { to: '/users', label: '사용자', end: false },
    { to: '/statuses', label: '상태', end: false },
    { to: '/work-items', label: '업무', end: false },
    { to: '/handover-docs', label: '인수인계', end: false },
    { to: '/questions', label: '질문 센터', end: false },
  ], [])

  const navigationItems = useMemo(() => {
    const items = [...availableNavItems]
    items.splice(1, 0, { to: '/search', label: '통합 검색', end: false })
    items.splice(5, 0, { to: '/my-workspace', label: '내 업무 공간', end: false })
    return items
  }, [availableNavItems])

  const statusEditableUsers = useMemo(() => {
    if (!currentUser) {
      return []
    }
    if (isAdmin || isManager) {
      return users
    }
    return users.filter((user) => user.employeeNumber === currentUser.employeeNumber)
  }, [currentUser, isAdmin, isManager, users])

  const canManageSelectedStatus = useMemo(() => {
    if (!currentUser) {
      return false
    }
    if (isAdmin || isManager) {
      return true
    }
    return selectedUserEmployeeNumber === currentUser.employeeNumber
  }, [currentUser, isAdmin, isManager, selectedUserEmployeeNumber])

  const request = useCallback(async (path, options = {}) => {
    const { headers: optionHeaders, ...restOptions } = options
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...restOptions,
      headers: {
        'Content-Type': 'application/json',
        ...(currentUser?.employeeNumber
          ? { 'X-Employee-Number': currentUser.employeeNumber }
          : {}),
        ...(optionHeaders ?? {}),
      },
    })

    if (!response.ok) {
      const text = await response.text()
      throw new Error(text || `Request failed with status ${response.status}`)
    }

    if (response.status === 204) {
      return null
    }

    return response.json()
  }, [currentUser?.employeeNumber])

  async function loadPublicTeams() {
    try {
      const teamData = await request('/api/teams')
      setTeams(teamData)
    } catch {
      // Keep login screen usable even if public team lookup fails.
    }
  }

  async function loadWorkspaceData() {
    if (!currentUser) {
      return
    }

    setLoading(true)
    setError('')

    try {
      const [teamData, userData, statusData, workData, handoverData, workspaceData, questionData] = await Promise.all([
        request('/api/teams'),
        request('/api/users'),
        request('/api/user-statuses'),
        request('/api/work-items'),
        request('/api/handover-documents'),
        request('/api/personal-workspaces'),
        request('/api/question-threads'),
      ])

      startTransition(() => {
        setTeams(teamData)
        setUsers(userData)
        setStatuses(statusData)
        setWorkItems(workData)
        setHandoverDocuments(handoverData)
        setPersonalWorkspaces(workspaceData)
        setQuestionThreads(questionData)
      })
    } catch (loadError) {
      setError(`백엔드 연결에 실패했습니다. ${loadError.message}`)
    } finally {
      setLoading(false)
    }
  }

  async function loadNotifications() {
    if (!currentUser) {
      setNotifications([])
      return
    }

    try {
      const notificationData = await request(`/api/notifications/users/${currentUser.employeeNumber}`)
      setNotifications(notificationData)
    } catch (loadError) {
      setError(`알림을 불러오지 못했습니다. ${loadError.message}`)
    }
  }

  async function loadSignupRequests() {
    if (!currentUser || !isAdmin) {
      setSignupRequests([])
      return
    }

    try {
      const signupRequestData = await request('/api/signup-requests')
      setSignupRequests(signupRequestData)
    } catch (loadError) {
      setError(`가입 요청 목록을 불러오지 못했습니다. ${loadError.message}`)
    }
  }

  async function loadQuestionDetail(questionId) {
    if (!questionId) {
      setSelectedQuestionDetail(null)
      setQuestionAnswerForm(questionAnswerFormInitialState)
      setQuestionStatusForm(questionStatusFormInitialState)
      return
    }

    setQuestionDetailLoading(true)
    setError('')

    try {
      const detail = await request(`/api/question-threads/${questionId}`)
      setSelectedQuestionDetail(detail)
      setQuestionStatusForm({
        questionStatus: detail.questionStatus || 'OPEN',
        resolutionSummary: detail.resolutionSummary || '',
      })
      setQuestionAnswerForm((current) => ({
        ...questionAnswerFormInitialState,
        answeredByEmployeeNumber:
          currentUser?.employeeNumber ||
          current.answeredByEmployeeNumber ||
          detail.routedUserEmployeeNumber ||
          detail.targetUserEmployeeNumber ||
          '',
      }))
    } catch (loadError) {
      setError(`질문 상세를 불러오지 못했습니다. ${loadError.message}`)
    } finally {
      setQuestionDetailLoading(false)
    }
  }

  useEffect(() => {
    if (!currentUser) {
      setLoading(false)
      setUsers([])
      setStatuses([])
      setWorkItems([])
      setHandoverDocuments([])
      setPersonalWorkspaces([])
      setQuestionThreads([])
      setNotifications([])
      setSignupRequests([])
      loadPublicTeams()
      return
    }

    loadWorkspaceData()
    loadNotifications()
    loadSignupRequests()
  }, [currentUser, isAdmin])

  useEffect(() => {
    if (!currentUser) {
      return
    }

    if (!editingWorkspaceEmployeeNumber) {
      setPersonalWorkspaceForm((current) => ({
        ...personalWorkspaceFormInitialState,
        ownerEmployeeNumber: current.ownerEmployeeNumber || currentUser.employeeNumber,
        title: current.title || `${currentUser.name} 업무 공간`,
      }))
    }
  }, [currentUser, editingWorkspaceEmployeeNumber])

  useEffect(() => {
    if (!currentUser) {
      return undefined
    }

    const intervalId = window.setInterval(() => {
      loadNotifications()
    }, 15000)

    return () => window.clearInterval(intervalId)
  }, [currentUser])

  useEffect(() => syncSelection(teams, selectedTeamCode, setSelectedTeamCode, 'teamCode'), [teams, selectedTeamCode])
  useEffect(() => syncSelection(users, selectedUserEmployeeNumber, setSelectedUserEmployeeNumber, 'employeeNumber'), [users, selectedUserEmployeeNumber])
  useEffect(() => syncSelection(workItems, selectedWorkCode, setSelectedWorkCode, 'workCode'), [workItems, selectedWorkCode])
  useEffect(() => {
    if (!personalWorkspaces.length) {
      setSelectedWorkspaceEmployeeNumber('')
      return
    }

    if (
      selectedWorkspaceEmployeeNumber &&
      personalWorkspaces.some((workspace) => workspace.ownerEmployeeNumber === selectedWorkspaceEmployeeNumber)
    ) {
      return
    }

    const ownWorkspace = currentUser
      ? personalWorkspaces.find((workspace) => workspace.ownerEmployeeNumber === currentUser.employeeNumber)
      : null

    setSelectedWorkspaceEmployeeNumber(ownWorkspace?.ownerEmployeeNumber || personalWorkspaces[0].ownerEmployeeNumber)
  }, [personalWorkspaces, selectedWorkspaceEmployeeNumber, currentUser])

  useEffect(() => {
    if (!currentUser) {
      previousUnreadCountRef.current = 0
      return
    }

    if (unreadNotificationCount > previousUnreadCountRef.current) {
      const newCount = unreadNotificationCount - previousUnreadCountRef.current
      setNotice(`새 알림 ${newCount}건이 도착했습니다.`)
    }

    previousUnreadCountRef.current = unreadNotificationCount
  }, [unreadNotificationCount, currentUser])

  async function runSubmit(key, action, failurePrefix) {
    setSubmittingKey(key)
    setError('')
    setNotice('')

    try {
      await action()
    } catch (submitError) {
      setError(`${failurePrefix} ${submitError.message}`)
    } finally {
      setSubmittingKey('')
    }
  }

  async function handleLoginSubmit(event) {
    event.preventDefault()
    await runSubmit('login', async () => {
      const response = await request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(loginForm),
      })

      setCurrentUser(response.user)
      writeStoredActiveUser(response.user)
      setLoginForm(loginFormInitialState)
      setNotice(`${response.user.name}님으로 로그인했습니다.`)
      navigate('/dashboard')
    }, '로그인에 실패했습니다.')
  }

  async function handleSignupRequestSubmit(event) {
    event.preventDefault()
    await runSubmit('signup-request', async () => {
      await request('/api/signup-requests', {
        method: 'POST',
        body: JSON.stringify(signupRequestForm),
      })

      setSignupRequestForm(signupRequestFormInitialState)
      setNotice('가입 요청을 등록했습니다. 관리자 승인 후 로그인할 수 있습니다.')
    }, '가입 요청 등록에 실패했습니다.')
  }

  async function handleApproveSignupRequest(requestId) {
    await runSubmit(`approve-signup-${requestId}`, async () => {
      await request(`/api/signup-requests/${requestId}/approve`, {
        method: 'PUT',
        body: JSON.stringify({
          reviewedByEmployeeNumber: currentUser.employeeNumber,
          reviewNote: '관리자 승인',
        }),
      })

      await loadSignupRequests()
      await loadWorkspaceData()
      setNotice('가입 요청을 승인했습니다.')
    }, '가입 요청 승인에 실패했습니다.')
  }

  async function handleRejectSignupRequest(requestId) {
    await runSubmit(`reject-signup-${requestId}`, async () => {
      await request(`/api/signup-requests/${requestId}/reject`, {
        method: 'PUT',
        body: JSON.stringify({
          reviewedByEmployeeNumber: currentUser.employeeNumber,
          reviewNote: '관리자 반려',
        }),
      })

      await loadSignupRequests()
      setNotice('가입 요청을 반려했습니다.')
    }, '가입 요청 반려에 실패했습니다.')
  }

  function handleLogout() {
    setCurrentUser(null)
    clearStoredActiveUser()
    setUsers([])
    setStatuses([])
    setWorkItems([])
    setHandoverDocuments([])
    setPersonalWorkspaces([])
    setQuestionThreads([])
    setNotifications([])
    setSignupRequests([])
    setSelectedQuestionDetail(null)
    setNotice('')
    setError('')
    navigate('/dashboard')
  }

  async function handleOpenNotification(notification) {
    if (!notification.read) {
      await request(`/api/notifications/${notification.id}/read`, { method: 'PUT' })
      await loadNotifications()
    }

    if (notification.linkPath) {
      navigate(notification.linkPath)
    }
  }

  async function handleTeamSubmit(event) {
    event.preventDefault()
    await runSubmit('team', async () => {
      const path = editingTeamCode ? `/api/teams/${editingTeamCode}` : '/api/teams'
      const method = editingTeamCode ? 'PUT' : 'POST'
      const payload = editingTeamCode
        ? {
            name: teamForm.name,
            description: teamForm.description,
            active: teamForm.active,
          }
        : teamForm

      const saved = await request(path, { method, body: JSON.stringify(payload) })
      await loadWorkspaceData()
      setSelectedTeamCode(saved.teamCode)
      resetTeamEditor()
      setNotice(editingTeamCode ? '팀 정보를 수정했습니다.' : '팀을 등록했습니다.')
    }, '팀 저장에 실패했습니다.')
  }

  async function handleUserSubmit(event) {
    event.preventDefault()
    await runSubmit('user', async () => {
      const path = editingEmployeeNumber ? `/api/users/${editingEmployeeNumber}` : '/api/users'
      const method = editingEmployeeNumber ? 'PUT' : 'POST'
      const payload = editingEmployeeNumber
        ? {
            name: userForm.name,
            email: userForm.email,
            roleTitle: userForm.roleTitle,
            password: userForm.password || null,
            userRole: userForm.userRole || 'MEMBER',
            primaryTeamCode: userForm.primaryTeamCode || null,
            active: userForm.active,
          }
        : userForm

      const saved = await request(path, { method, body: JSON.stringify(payload) })
      await loadWorkspaceData()
      setSelectedUserEmployeeNumber(saved.employeeNumber)
      resetUserEditor()
      setNotice(editingEmployeeNumber ? '사용자 정보를 수정했습니다.' : '사용자를 등록했습니다.')
    }, '사용자 저장에 실패했습니다.')
  }

  async function handleStatusSubmit(event) {
    event.preventDefault()
    await runSubmit('status', async () => {
      const targetUserId = editingStatusUserId || statusForm.userId
      await request(`/api/user-statuses/${targetUserId}`, {
        method: 'PUT',
        body: JSON.stringify(buildStatusPayload(statusForm)),
      })

      await loadWorkspaceData()
      const target = users.find((user) => String(user.id) === String(targetUserId))
      if (target) {
        setSelectedUserEmployeeNumber(target.employeeNumber)
      }

      resetStatusEditor()
      setNotice(editingStatusUserId ? '사용자 상태를 수정했습니다.' : '사용자 상태를 저장했습니다.')
    }, '상태 저장에 실패했습니다.')
  }

  async function handleWorkSubmit(event) {
    event.preventDefault()
    await runSubmit('work', async () => {
      const path = editingWorkCode ? `/api/work-items/${editingWorkCode}` : '/api/work-items'
      const method = editingWorkCode ? 'PUT' : 'POST'
      const payload = editingWorkCode
        ? {
            title: workForm.title,
            summary: workForm.summary,
            owningTeamCode: workForm.owningTeamCode,
            primaryAssigneeEmployeeNumber: workForm.primaryAssigneeEmployeeNumber || null,
            backupAssigneeEmployeeNumber: workForm.backupAssigneeEmployeeNumber || null,
            workStatus: workForm.workStatus,
            priority: workForm.priority,
            dueDate: workForm.dueDate || null,
            criticalKnowledgeRisk: workForm.criticalKnowledgeRisk,
            needsHandover: workForm.needsHandover,
            lastReviewedAt: workForm.lastReviewedAt || null,
          }
        : buildWorkPayload(workForm)

      const saved = await request(path, { method, body: JSON.stringify(payload) })
      await loadWorkspaceData()
      setSelectedWorkCode(saved.workCode)
      resetWorkEditor()
      setNotice(editingWorkCode ? '업무 정보를 수정했습니다.' : '업무를 등록했습니다.')
    }, '업무 저장에 실패했습니다.')
  }

  async function handleHandoverSubmit(event) {
    event.preventDefault()
    await runSubmit('handover', async () => {
      const path = editingHandoverDocumentId
        ? `/api/handover-documents/${editingHandoverDocumentId}`
        : '/api/handover-documents'
      const method = editingHandoverDocumentId ? 'PUT' : 'POST'
      const payload = editingHandoverDocumentId
        ? {
            authorEmployeeNumber: currentUser.employeeNumber,
            title: handoverForm.title,
            currentStateSummary: handoverForm.currentStateSummary || null,
            pendingActions: handoverForm.pendingActions || null,
            relatedSystems: handoverForm.relatedSystems || null,
            keyContacts: handoverForm.keyContacts || null,
            handoverNotes: handoverForm.handoverNotes || null,
            riskNotes: handoverForm.riskNotes || null,
            lastVerifiedAt: handoverForm.lastVerifiedAt || null,
          }
        : {
            workCode: handoverForm.workCode,
            authorEmployeeNumber: currentUser.employeeNumber,
            title: handoverForm.title,
            currentStateSummary: handoverForm.currentStateSummary || null,
            pendingActions: handoverForm.pendingActions || null,
            relatedSystems: handoverForm.relatedSystems || null,
            keyContacts: handoverForm.keyContacts || null,
            handoverNotes: handoverForm.handoverNotes || null,
            riskNotes: handoverForm.riskNotes || null,
            lastVerifiedAt: handoverForm.lastVerifiedAt || null,
          }

      const saved = await request(path, { method, body: JSON.stringify(payload) })
      await loadWorkspaceData()
      resetHandoverEditor()
      setNotice(editingHandoverDocumentId ? '인수인계 문서를 수정했습니다.' : '인수인계 문서를 저장했습니다.')
      navigate(`/handover-docs/${saved.id}?workCode=${encodeURIComponent(saved.workCode)}`)
    }, '인수인계 문서 저장에 실패했습니다.')
  }

  async function handlePersonalWorkspaceSubmit(event) {
    event.preventDefault()
    await runSubmit('workspace', async () => {
      const targetEmployeeNumber = personalWorkspaceForm.ownerEmployeeNumber || currentUser.employeeNumber
      const saved = await request(`/api/personal-workspaces/${targetEmployeeNumber}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: personalWorkspaceForm.title,
          visibilityScope: personalWorkspaceForm.visibilityScope,
          roleSummary: personalWorkspaceForm.roleSummary || null,
          responsibilitySummary: personalWorkspaceForm.responsibilitySummary || null,
          currentFocus: personalWorkspaceForm.currentFocus || null,
          recurringWorkNotes: personalWorkspaceForm.recurringWorkNotes || null,
          faqNotes: personalWorkspaceForm.faqNotes || null,
          cautionNotes: personalWorkspaceForm.cautionNotes || null,
          systemNotes: personalWorkspaceForm.systemNotes || null,
          referenceLinks: personalWorkspaceForm.referenceLinks || null,
          linkedWorkCodes: personalWorkspaceForm.linkedWorkCodes || [],
          linkedHandoverDocumentIds: personalWorkspaceForm.linkedHandoverDocumentIds || [],
        }),
      })

      await loadWorkspaceData()
      setSelectedWorkspaceEmployeeNumber(saved.ownerEmployeeNumber)
      resetPersonalWorkspaceEditor(saved.ownerEmployeeNumber)
      setNotice(editingWorkspaceEmployeeNumber ? '업무 공간을 수정했습니다.' : '업무 공간을 저장했습니다.')
      navigate(`/my-workspace?employeeNumber=${encodeURIComponent(saved.ownerEmployeeNumber)}`)
    }, '업무 공간 저장에 실패했습니다.')
  }

  async function handleQuestionSubmit(event) {
    event.preventDefault()
    await runSubmit('question', async () => {
      const saved = await request('/api/question-threads', {
        method: 'POST',
        body: JSON.stringify({
          requestedByEmployeeNumber: currentUser.employeeNumber,
          targetTeamCode: questionForm.targetTeamCode || null,
          targetUserEmployeeNumber: questionForm.targetUserEmployeeNumber || null,
          title: questionForm.title,
          questionBody: questionForm.questionBody,
          sourceWorkCode: questionForm.sourceWorkCode || null,
        }),
      })

      await loadWorkspaceData()
      await loadNotifications()
      setQuestionForm(questionFormInitialState)
      setNotice('질문을 등록했습니다.')
      navigate(`/questions/${saved.id}`)
    }, '질문 등록에 실패했습니다.')
  }

  async function handleQuestionAnswerSubmit(event, questionId) {
    event.preventDefault()
    await runSubmit('question-answer', async () => {
      await request(`/api/question-threads/${questionId}/answers`, {
        method: 'POST',
        body: JSON.stringify({
          answeredByEmployeeNumber: questionAnswerForm.answeredByEmployeeNumber,
          answerBody: questionAnswerForm.answerBody,
          accepted: questionAnswerForm.accepted,
          resolutionSummary: questionAnswerForm.resolutionSummary || null,
        }),
      })

      await loadWorkspaceData()
      await loadNotifications()
      await loadQuestionDetail(questionId)
      setQuestionAnswerForm({
        ...questionAnswerFormInitialState,
        answeredByEmployeeNumber: currentUser?.employeeNumber || '',
      })
      setNotice('답변을 등록했습니다.')
    }, '답변 등록에 실패했습니다.')
  }

  async function handleQuestionKnowledgeCapture(questionId, answerId, targetWorkspaceEmployeeNumber) {
    await runSubmit(`knowledge-capture-${answerId}`, async () => {
      const savedWorkspace = await request(`/api/question-threads/${questionId}/knowledge-capture`, {
        method: 'POST',
        body: JSON.stringify({
          answerId,
          targetWorkspaceEmployeeNumber,
        }),
      })

      await loadWorkspaceData()
      setSelectedWorkspaceEmployeeNumber(savedWorkspace.ownerEmployeeNumber)
      setNotice(`답변을 ${savedWorkspace.ownerName} 업무 공간 FAQ에 저장했습니다.`)
    }, '답변을 문서 자산으로 저장하지 못했습니다.')
  }

  async function handleQuestionStatusSubmit(event, questionId) {
    event.preventDefault()
    await runSubmit('question-status', async () => {
      await request(`/api/question-threads/${questionId}/status`, {
        method: 'PUT',
        body: JSON.stringify({
          questionStatus: questionStatusForm.questionStatus,
          resolutionSummary: questionStatusForm.resolutionSummary || null,
        }),
      })

      await loadWorkspaceData()
      await loadNotifications()
      await loadQuestionDetail(questionId)
      setNotice('질문 상태를 업데이트했습니다.')
    }, '질문 상태 변경에 실패했습니다.')
  }

  function resetTeamEditor() {
    setEditingTeamCode('')
    setTeamForm(teamFormInitialState)
  }

  function resetUserEditor() {
    setEditingEmployeeNumber('')
    setUserForm(userFormInitialState)
  }

  function resetStatusEditor() {
    setEditingStatusUserId('')
    setStatusForm(statusFormInitialState)
  }

  function resetWorkEditor() {
    setEditingWorkCode('')
    setWorkForm(workFormInitialState)
  }

  function resetHandoverEditor() {
    setEditingHandoverDocumentId('')
    setHandoverForm(handoverFormInitialState)
  }

  function resetPersonalWorkspaceEditor(ownerEmployeeNumber = currentUser?.employeeNumber || '') {
    setEditingWorkspaceEmployeeNumber('')
    setPersonalWorkspaceForm({
      ...personalWorkspaceFormInitialState,
      ownerEmployeeNumber,
      title: ownerEmployeeNumber ? `${ownerEmployeeNumber} workspace` : '',
    })
  }

  function startTeamEdit(team) {
    navigate('/teams')
    setEditingTeamCode(team.teamCode)
    setTeamForm({
      teamCode: team.teamCode,
      name: team.name,
      description: team.description || '',
      active: team.active,
    })
  }

  function startUserEdit(user) {
    navigate('/users')
    setEditingEmployeeNumber(user.employeeNumber)
    setUserForm({
      employeeNumber: user.employeeNumber,
      name: user.name,
      email: user.email,
      roleTitle: user.roleTitle || '',
      password: '',
      userRole: user.userRole || 'MEMBER',
      primaryTeamCode: user.primaryTeamCode || '',
      active: user.active,
    })
  }

  function startStatusEdit(user, status) {
    navigate('/statuses')
    setEditingStatusUserId(String(user.id))
    setStatusForm({
      userId: String(user.id),
      availabilityStatus: status?.availabilityStatus || 'AVAILABLE',
      statusMessage: status?.statusMessage || '',
      substituteEmployeeNumber: status?.substituteEmployeeNumber || '',
      availableFrom: toDateTimeLocal(status?.availableFrom),
      availableUntil: toDateTimeLocal(status?.availableUntil),
    })
  }

  function startWorkEdit(workItem) {
    navigate('/work-items')
    setEditingWorkCode(workItem.workCode)
    setWorkForm({
      workCode: workItem.workCode,
      title: workItem.title,
      summary: workItem.summary || '',
      owningTeamCode: workItem.owningTeamCode || '',
      primaryAssigneeEmployeeNumber: workItem.primaryAssigneeEmployeeNumber || '',
      backupAssigneeEmployeeNumber: workItem.backupAssigneeEmployeeNumber || '',
      workStatus: workItem.workStatus,
      priority: workItem.priority,
      dueDate: workItem.dueDate || '',
      criticalKnowledgeRisk: workItem.criticalKnowledgeRisk,
      needsHandover: workItem.needsHandover,
      lastReviewedAt: toDateTimeLocal(workItem.lastReviewedAt),
    })
  }

  function startHandoverEdit(document) {
    setEditingHandoverDocumentId(String(document.id))
    setHandoverForm({
      workCode: document.workCode || '',
      title: document.title || '',
      currentStateSummary: document.currentStateSummary || '',
      pendingActions: document.pendingActions || '',
      relatedSystems: document.relatedSystems || '',
      keyContacts: document.keyContacts || '',
      handoverNotes: document.handoverNotes || '',
      riskNotes: document.riskNotes || '',
      lastVerifiedAt: toDateTimeLocal(document.lastVerifiedAt),
    })
    navigate(`/handover-docs/${document.id}?workCode=${encodeURIComponent(document.workCode || '')}`)
  }

  function startPersonalWorkspaceEdit(workspace) {
    navigate(`/my-workspace?employeeNumber=${encodeURIComponent(workspace.ownerEmployeeNumber)}`)
    setEditingWorkspaceEmployeeNumber(workspace.ownerEmployeeNumber)
    setPersonalWorkspaceForm({
      ownerEmployeeNumber: workspace.ownerEmployeeNumber,
      title: workspace.title || '',
      visibilityScope: workspace.visibilityScope || 'TEAM',
      roleSummary: workspace.roleSummary || '',
      responsibilitySummary: workspace.responsibilitySummary || '',
      currentFocus: workspace.currentFocus || '',
      recurringWorkNotes: workspace.recurringWorkNotes || '',
      faqNotes: workspace.faqNotes || '',
      cautionNotes: workspace.cautionNotes || '',
      systemNotes: workspace.systemNotes || '',
      referenceLinks: workspace.referenceLinks || '',
      linkedWorkCodes: (workspace.linkedWorkItems || []).map((item) => item.workCode),
      linkedHandoverDocumentIds: (workspace.linkedHandoverDocuments || []).map((document) => document.id),
    })
  }

  function openHandoverForWork(workCode) {
    setEditingHandoverDocumentId('')
    setHandoverForm({
      ...handoverFormInitialState,
      workCode,
    })
    navigate(`/handover-docs?workCode=${encodeURIComponent(workCode)}&create=1`)
  }

  function openWorkspaceForUser(employeeNumber) {
    setSelectedWorkspaceEmployeeNumber(employeeNumber)
    navigate(`/my-workspace?employeeNumber=${encodeURIComponent(employeeNumber)}`)
  }

  const selectedTeam = teams.find((team) => team.teamCode === selectedTeamCode) ?? null
  const selectedUser = users.find((user) => user.employeeNumber === selectedUserEmployeeNumber) ?? null
  const selectedWorkItem = workItems.find((workItem) => workItem.workCode === selectedWorkCode) ?? null

  const selectedTeamUsers = selectedTeam
    ? users.filter((user) => user.primaryTeamCode === selectedTeam.teamCode)
    : []
  const selectedTeamWorkItems = selectedTeam
    ? workItems.filter((workItem) => workItem.owningTeamCode === selectedTeam.teamCode)
    : []
  const selectedUserStatus = selectedUser
    ? statuses.find((status) => status.employeeNumber === selectedUser.employeeNumber) ?? null
    : null
  const selectedUserWorkItems = selectedUser
    ? workItems.filter((workItem) =>
        workItem.primaryAssigneeEmployeeNumber === selectedUser.employeeNumber ||
        workItem.backupAssigneeEmployeeNumber === selectedUser.employeeNumber)
    : []
  const primaryAssigneeStatus = selectedWorkItem?.primaryAssigneeEmployeeNumber
    ? statuses.find((status) => status.employeeNumber === selectedWorkItem.primaryAssigneeEmployeeNumber) ?? null
    : null
  const backupAssigneeStatus = selectedWorkItem?.backupAssigneeEmployeeNumber
    ? statuses.find((status) => status.employeeNumber === selectedWorkItem.backupAssigneeEmployeeNumber) ?? null
    : null
  const selectedWorkHandoverDocuments = selectedWorkItem
    ? handoverDocuments.filter((document) => document.workCode === selectedWorkItem.workCode)
    : []
  const selectedWorkPersonalWorkspaces = selectedWorkItem
    ? personalWorkspaces.filter((workspace) =>
        workspace.linkedWorkItems?.some((item) => item.workCode === selectedWorkItem.workCode))
    : []

  const metrics = [
    ['등록된 팀', String(teams.length), '조직 구조'],
    ['등록된 사용자', String(users.length), '담당자 디렉터리'],
    ['부재 상태', String(statuses.length), '대체 대응 흐름'],
    ['업무 카드', String(workItems.length), '운영 중인 업무'],
    ['질문 스레드', String(questionThreads.length), '문의와 답변 기록'],
  ]

  if (!currentUser) {
    return (
      <main className="auth-shell">
        <section className="auth-panel">
          <div className="sidebar-brand">
            <p className="eyebrow">Collaboration Login</p>
            <strong>사용자 로그인</strong>
            <span>로그인한 사용자를 기준으로 질문함과 알림, 권한 화면이 연결됩니다.</span>
          </div>

          {error ? <p className="notice-banner error">{error}</p> : null}
          {notice ? <p className="notice-banner success">{notice}</p> : null}

          <form className="form-stack" onSubmit={handleLoginSubmit}>
            <label>
              <span>사번</span>
              <input
                value={loginForm.employeeNumber}
                onChange={(event) => setLoginForm((current) => ({ ...current, employeeNumber: event.target.value }))}
                placeholder="B-002"
                required
              />
            </label>
            <label>
              <span>비밀번호</span>
              <input
                type="password"
                value={loginForm.password}
                onChange={(event) => setLoginForm((current) => ({ ...current, password: event.target.value }))}
                placeholder="비밀번호"
                required
              />
            </label>
            <button className="submit-button" type="submit" disabled={submittingKey === 'login'}>
              {submittingKey === 'login' ? '로그인 중...' : '로그인'}
            </button>
          </form>

          <p className="auth-hint">
            계정이 없다면 아래 가입 요청을 먼저 등록하고, 이미 계정이 있다면 관리자에게 초기 로그인 안내를 받으세요.
          </p>

          <SignupRequestFormSection
            form={signupRequestForm}
            setForm={setSignupRequestForm}
            teams={teams}
            onSubmit={handleSignupRequestSubmit}
            submitting={submittingKey === 'signup-request'}
          />
        </section>
      </main>
    )
  }

  const dashboardAdminPanel = isAdmin ? (
    <SignupApprovalPanel
      requests={signupRequests}
      onApprove={handleApproveSignupRequest}
      onReject={handleRejectSignupRequest}
      submittingKey={submittingKey}
    />
  ) : null

  return (
    <main className="workspace-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <p className="eyebrow">Collaboration</p>
          <strong>업무 연속성 관리</strong>
          <span>권한, 질문, 업무, 인수인계 흐름을 한 곳에서 이어갈 수 있는 내부 협업 도구입니다.</span>
        </div>

        <section className="panel user-presence-panel">
          <p className="panel-eyebrow">Current User</p>
          <strong>{currentUser.name}</strong>
          <span>{currentUser.employeeNumber}</span>
          <span>{currentUser.roleTitle || '직책 미등록'}</span>
          <span className="pill accent">{currentUserRole}</span>
          <button type="button" className="ghost-button" onClick={handleLogout}>
            로그아웃
          </button>
        </section>

        <nav className="nav-stack">
          {navigationItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-button ${isActive ? 'active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <section className="panel notification-panel">
          <div className="panel-header compact">
            <div>
              <p className="panel-eyebrow">My Alerts</p>
              <h2>내 알림</h2>
            </div>
            <span className={`pill ${unreadNotificationCount > 0 ? 'warning' : 'neutral'}`}>
              미읽음 {unreadNotificationCount}
            </span>
          </div>
          <div className="list-stack compact-list">
            {recentUnreadNotifications.length > 0 ? (
              recentUnreadNotifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  className="mini-list-item"
                  onClick={() => handleOpenNotification(notification)}
                >
                  <strong>{notification.title}</strong>
                  <span>{notification.body || '상세 본문 없음'}</span>
                </button>
              ))
            ) : (
              <p className="empty-state">지금은 확인할 새 알림이 없습니다.</p>
            )}
          </div>
        </section>

        <button
          type="button"
          className="ghost-button sidebar-refresh"
          onClick={() => {
            loadWorkspaceData()
            loadNotifications()
            loadSignupRequests()
          }}
        >
          데이터 새로고침
        </button>
      </aside>

      <section className="main-content">
        <section className="hero-panel">
          <div className="hero-copy">
            <p className="eyebrow">Collaboration Continuity Service</p>
            <h1>사용자 권한과 가입 흐름을 포함한 실사용형 협업 MVP</h1>
            <p className="hero-description">
              관리자 계정은 팀과 사용자를 관리하고 가입 요청을 승인할 수 있습니다. 일반 사용자는 자기 계정으로
              로그인해 질문, 알림, 상태, 업무 흐름을 확인합니다.
            </p>
          </div>

          <aside className="hero-highlight">
            <span className="highlight-label">현재 연결 상태</span>
            <strong>{loading ? '불러오는 중' : error ? '확인 필요' : '정상 연결'}</strong>
            <p>{error || notice || '권한 체계와 가입 승인 흐름이 함께 동작하는 상태입니다.'}</p>
          </aside>
        </section>

        {notice ? <p className="notice-banner success">{notice}</p> : null}
        {error ? <p className="notice-banner error">{error}</p> : null}

        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route
            path="/dashboard"
            element={
              <DashboardPage
                metrics={metrics}
                teams={teams}
                users={users}
                statuses={statuses}
                workItems={workItems}
                onNavigate={navigate}
                onSelectUser={setSelectedUserEmployeeNumber}
                onSelectWork={setSelectedWorkCode}
                onSelectTeam={setSelectedTeamCode}
                adminPanel={location.pathname === '/dashboard' ? dashboardAdminPanel : null}
              />
            }
          />
          <Route
            path="/teams"
            element={
              <TeamsPage
                teams={teams}
                selectedTeamCode={selectedTeamCode}
                setSelectedTeamCode={setSelectedTeamCode}
                selectedTeam={selectedTeam}
                selectedTeamUsers={selectedTeamUsers}
                selectedTeamWorkItems={selectedTeamWorkItems}
                setSelectedUserEmployeeNumber={(employeeNumber) => {
                  setSelectedUserEmployeeNumber(employeeNumber)
                  navigate('/users')
                }}
                startTeamEdit={startTeamEdit}
                teamForm={teamForm}
                setTeamForm={setTeamForm}
                handleTeamSubmit={handleTeamSubmit}
                submittingKey={submittingKey}
                editingTeamCode={editingTeamCode}
                resetTeamEditor={resetTeamEditor}
                canManageTeams={canManageTeams}
              />
            }
          />
          <Route
            path="/users"
            element={
              <UsersPage
                users={users}
                selectedUserEmployeeNumber={selectedUserEmployeeNumber}
                setSelectedUserEmployeeNumber={setSelectedUserEmployeeNumber}
                selectedUser={selectedUser}
                selectedUserStatus={selectedUserStatus}
                selectedUserWorkItems={selectedUserWorkItems}
                setSelectedWorkCode={(workCode) => {
                  setSelectedWorkCode(workCode)
                  navigate('/work-items')
                }}
                onOpenWorkspace={openWorkspaceForUser}
                startUserEdit={startUserEdit}
                startStatusEdit={startStatusEdit}
                userForm={userForm}
                setUserForm={setUserForm}
                teams={teams}
                handleUserSubmit={handleUserSubmit}
                submittingKey={submittingKey}
                editingEmployeeNumber={editingEmployeeNumber}
                resetUserEditor={resetUserEditor}
                canManageUsers={canManageUsers}
              />
            }
          />
          <Route
            path="/statuses"
            element={
              <StatusesPage
                statuses={statuses}
                selectedUserEmployeeNumber={selectedUserEmployeeNumber}
                setSelectedUserEmployeeNumber={setSelectedUserEmployeeNumber}
                selectedUser={selectedUser}
                selectedUserStatus={selectedUserStatus}
                selectedUserWorkItems={selectedUserWorkItems}
                onOpenWork={(workCode) => {
                  setSelectedWorkCode(workCode)
                  navigate('/work-items')
                }}
                startStatusEdit={startStatusEdit}
                statusForm={statusForm}
                setStatusForm={setStatusForm}
                users={statusEditableUsers}
                handleStatusSubmit={handleStatusSubmit}
                submittingKey={submittingKey}
                editingStatusUserId={editingStatusUserId}
                resetStatusEditor={resetStatusEditor}
                canManageStatuses={canManageSelectedStatus}
              />
            }
          />
          <Route
            path="/search"
            element={
              <SearchPage
                request={request}
                onOpenTeam={(teamCode) => {
                  setSelectedTeamCode(teamCode)
                  navigate('/teams')
                }}
                onOpenUser={(employeeNumber) => {
                  setSelectedUserEmployeeNumber(employeeNumber)
                  navigate('/users')
                }}
                onOpenWork={(workCode) => {
                  setSelectedWorkCode(workCode)
                  navigate('/work-items')
                }}
                onOpenHandover={(documentId, workCode) => {
                  navigate(`/handover-docs/${documentId}?workCode=${encodeURIComponent(workCode)}`)
                }}
                onOpenWorkspace={openWorkspaceForUser}
                onOpenQuestion={(questionId) => {
                  navigate(`/questions/${questionId}`)
                }}
              />
            }
          />
          <Route
            path="/work-items"
            element={
              <WorkItemsPage
                workItems={workItems}
                selectedWorkCode={selectedWorkCode}
                setSelectedWorkCode={setSelectedWorkCode}
                selectedWorkItem={selectedWorkItem}
                primaryAssigneeStatus={primaryAssigneeStatus}
                backupAssigneeStatus={backupAssigneeStatus}
                selectedWorkHandoverDocuments={selectedWorkHandoverDocuments}
                selectedWorkPersonalWorkspaces={selectedWorkPersonalWorkspaces}
                onOpenUser={(employeeNumber) => {
                  setSelectedUserEmployeeNumber(employeeNumber)
                  navigate('/users')
                }}
                onOpenWorkspace={openWorkspaceForUser}
                onOpenHandover={openHandoverForWork}
                onSelectHandover={(documentId, workCode) => {
                  navigate(`/handover-docs/${documentId}?workCode=${encodeURIComponent(workCode)}`)
                }}
                startWorkEdit={startWorkEdit}
                workForm={workForm}
                setWorkForm={setWorkForm}
                teams={teams}
                users={users}
                handleWorkSubmit={handleWorkSubmit}
                submittingKey={submittingKey}
                editingWorkCode={editingWorkCode}
                resetWorkEditor={resetWorkEditor}
                canManageWorkItems={canManageWorkItems}
              />
            }
          />
          <Route
            path="/my-workspace"
            element={
              <PersonalWorkspacePage
                currentUser={currentUser}
                workspaces={personalWorkspaces}
                users={users}
                workItems={workItems}
                handoverDocuments={handoverDocuments}
                selectedWorkspaceEmployeeNumber={selectedWorkspaceEmployeeNumber}
                setSelectedWorkspaceEmployeeNumber={setSelectedWorkspaceEmployeeNumber}
                form={personalWorkspaceForm}
                setForm={setPersonalWorkspaceForm}
                onSubmit={handlePersonalWorkspaceSubmit}
                onStartEdit={startPersonalWorkspaceEdit}
                onCancelEdit={resetPersonalWorkspaceEditor}
                submittingKey={submittingKey}
                editingWorkspaceEmployeeNumber={editingWorkspaceEmployeeNumber}
                canManageAllWorkspaces={canManageAllWorkspaces}
                onOpenUser={(employeeNumber) => {
                  setSelectedUserEmployeeNumber(employeeNumber)
                  navigate('/users')
                }}
                onOpenWork={(workCode) => {
                  setSelectedWorkCode(workCode)
                  navigate('/work-items')
                }}
                onOpenHandover={(documentId, workCode) => {
                  navigate(`/handover-docs/${documentId}?workCode=${encodeURIComponent(workCode)}`)
                }}
              />
            }
          />
          <Route
            path="/handover-docs"
            element={
              <HandoverRoutePage
                documents={handoverDocuments}
                workItems={workItems}
                form={handoverForm}
                setForm={setHandoverForm}
                submittingKey={submittingKey}
                canManageDocuments={canManageWorkItems}
                editingDocumentId={editingHandoverDocumentId}
                onSubmit={handleHandoverSubmit}
                onStartEdit={startHandoverEdit}
                onCancelEdit={resetHandoverEditor}
                onOpenWork={(workCode) => {
                  setSelectedWorkCode(workCode)
                  navigate('/work-items')
                }}
              />
            }
          />
          <Route
            path="/handover-docs/:documentId"
            element={
              <HandoverRoutePage
                documents={handoverDocuments}
                workItems={workItems}
                form={handoverForm}
                setForm={setHandoverForm}
                submittingKey={submittingKey}
                canManageDocuments={canManageWorkItems}
                editingDocumentId={editingHandoverDocumentId}
                onSubmit={handleHandoverSubmit}
                onStartEdit={startHandoverEdit}
                onCancelEdit={resetHandoverEditor}
                onOpenWork={(workCode) => {
                  setSelectedWorkCode(workCode)
                  navigate('/work-items')
                }}
              />
            }
          />
          <Route
            path="/questions"
            element={
              <QuestionCenterRoutePage
                currentUser={currentUser}
                notifications={notifications}
                questions={questionThreads}
                questionDetail={selectedQuestionDetail}
                questionDetailLoading={questionDetailLoading}
                loadQuestionDetail={loadQuestionDetail}
                users={users}
                teams={teams}
                workItems={workItems}
                questionForm={questionForm}
                setQuestionForm={setQuestionForm}
                answerForm={questionAnswerForm}
                setAnswerForm={setQuestionAnswerForm}
                statusForm={questionStatusForm}
                setStatusForm={setQuestionStatusForm}
                onCreateQuestion={handleQuestionSubmit}
                onCreateAnswer={handleQuestionAnswerSubmit}
                onCaptureKnowledge={handleQuestionKnowledgeCapture}
                onUpdateStatus={handleQuestionStatusSubmit}
                submittingKey={submittingKey}
                request={request}
                onOpenWork={(workCode) => {
                  setSelectedWorkCode(workCode)
                  navigate('/work-items')
                }}
                onOpenWorkspace={openWorkspaceForUser}
                onOpenHandover={(documentId, workCode) => {
                  navigate(`/handover-docs/${documentId}?workCode=${encodeURIComponent(workCode)}`)
                }}
              />
            }
          />
          <Route
            path="/questions/:questionId"
            element={
              <QuestionCenterRoutePage
                currentUser={currentUser}
                notifications={notifications}
                questions={questionThreads}
                questionDetail={selectedQuestionDetail}
                questionDetailLoading={questionDetailLoading}
                loadQuestionDetail={loadQuestionDetail}
                users={users}
                teams={teams}
                workItems={workItems}
                questionForm={questionForm}
                setQuestionForm={setQuestionForm}
                answerForm={questionAnswerForm}
                setAnswerForm={setQuestionAnswerForm}
                statusForm={questionStatusForm}
                setStatusForm={setQuestionStatusForm}
                onCreateQuestion={handleQuestionSubmit}
                onCreateAnswer={handleQuestionAnswerSubmit}
                onCaptureKnowledge={handleQuestionKnowledgeCapture}
                onUpdateStatus={handleQuestionStatusSubmit}
                submittingKey={submittingKey}
                request={request}
                onOpenWork={(workCode) => {
                  setSelectedWorkCode(workCode)
                  navigate('/work-items')
                }}
                onOpenWorkspace={openWorkspaceForUser}
                onOpenHandover={(documentId, workCode) => {
                  navigate(`/handover-docs/${documentId}?workCode=${encodeURIComponent(workCode)}`)
                }}
              />
            }
          />
        </Routes>
      </section>
    </main>
  )
}

function syncSelection(items, selectedValue, setter, key) {
  if (!items.length) {
    setter('')
    return
  }

  if (!selectedValue || !items.some((item) => item[key] === selectedValue)) {
    setter(items[0][key])
  }
}

function toDateTimeLocal(value) {
  if (!value) {
    return ''
  }

  return String(value).replace('T', ' ').slice(0, 16).replace(' ', 'T')
}

function readStoredActiveUser() {
  const stored = window.localStorage.getItem(ACTIVE_USER_STORAGE_KEY)
  if (!stored) {
    return null
  }

  try {
    return JSON.parse(stored)
  } catch {
    return null
  }
}

function writeStoredActiveUser(user) {
  window.localStorage.setItem(ACTIVE_USER_STORAGE_KEY, JSON.stringify(user))
}

function clearStoredActiveUser() {
  window.localStorage.removeItem(ACTIVE_USER_STORAGE_KEY)
}

export default App
