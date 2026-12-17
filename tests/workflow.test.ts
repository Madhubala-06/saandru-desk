import { describe, expect, it } from 'vitest'
import { allowedActions, checkTransition, ownerOf, STATUSES, ROLES, ACTIONS } from '@/lib/workflow'

describe('workflow transitions', () => {
  it('walks the happy path through all four steps', () => {
    expect(checkTransition('CLERK', 'DOC_CHECK', 'FORWARD')).toEqual({ ok: true, to: 'FIELD_VERIFICATION' })
    expect(checkTransition('VAO', 'FIELD_VERIFICATION', 'FORWARD', 'கள ஆய்வு செய்யப்பட்டது')).toEqual({
      ok: true,
      to: 'RI_REVIEW',
    })
    expect(checkTransition('RI', 'RI_REVIEW', 'FORWARD', 'பரிந்துரை')).toEqual({ ok: true, to: 'TAHSILDAR_DECISION' })
    expect(checkTransition('TAHSILDAR', 'TAHSILDAR_DECISION', 'APPROVE')).toEqual({ ok: true, to: 'APPROVED' })
  })

  it('lets the Tahsildar reject or return, and returned files go back to the clerk', () => {
    expect(checkTransition('TAHSILDAR', 'TAHSILDAR_DECISION', 'REJECT', 'reason')).toEqual({ ok: true, to: 'REJECTED' })
    expect(checkTransition('TAHSILDAR', 'TAHSILDAR_DECISION', 'RETURN', 'reason')).toEqual({ ok: true, to: 'RETURNED' })
    expect(ownerOf('RETURNED')).toBe('CLERK')
    expect(checkTransition('CLERK', 'RETURNED', 'DOCS_RECEIVED')).toEqual({ ok: true, to: 'DOC_CHECK' })
  })

  it('blocks roles acting on a step they do not own', () => {
    expect(checkTransition('VAO', 'DOC_CHECK', 'FORWARD').ok).toBe(false)
    expect(checkTransition('CLERK', 'TAHSILDAR_DECISION', 'APPROVE').ok).toBe(false)
    expect(checkTransition('RI', 'TAHSILDAR_DECISION', 'APPROVE').ok).toBe(false)
    expect(checkTransition('TAHSILDAR', 'DOC_CHECK', 'APPROVE').ok).toBe(false)
  })

  it('blocks actions that are not allowed at a step, even for the owner', () => {
    expect(checkTransition('CLERK', 'DOC_CHECK', 'APPROVE').ok).toBe(false)
    expect(checkTransition('VAO', 'FIELD_VERIFICATION', 'APPROVE', 'x').ok).toBe(false)
    expect(checkTransition('CLERK', 'RETURNED', 'FORWARD').ok).toBe(false)
  })

  it('blocks any action on closed applications', () => {
    for (const role of ROLES)
      for (const action of ACTIONS) {
        expect(checkTransition(role, 'APPROVED', action, 'x').ok).toBe(false)
        expect(checkTransition(role, 'REJECTED', action, 'x').ok).toBe(false)
      }
  })

  it('requires a reason for return, reject and the notes-based forwards', () => {
    expect(checkTransition('CLERK', 'DOC_CHECK', 'RETURN', '  ').ok).toBe(false)
    expect(checkTransition('TAHSILDAR', 'TAHSILDAR_DECISION', 'REJECT').ok).toBe(false)
    expect(checkTransition('VAO', 'FIELD_VERIFICATION', 'FORWARD').ok).toBe(false)
  })

  it('only the owning role ever has actions', () => {
    for (const status of STATUSES)
      for (const role of ROLES) {
        if (allowedActions(role, status).length) expect(ownerOf(status)).toBe(role)
      }
  })
})
