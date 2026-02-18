import React from 'react'
import { Modal } from './Modal'
import { AlertTriangle, Info, CheckCircle } from 'lucide-react'

interface ConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message?: string
  confirmText?: string
  cancelText?: string
  type?: 'danger' | 'warning' | 'info' | 'success'
  loading?: boolean
  children?: React.ReactNode
}

export function ConfirmDialog({ isOpen, onClose, onConfirm, title, message, confirmText = 'Confirm', cancelText = 'Cancel', type = 'warning', loading = false, children }: ConfirmDialogProps) {
  const icons = { danger: <AlertTriangle className="h-6 w-6 text-danger-500" />, warning: <AlertTriangle className="h-6 w-6 text-warning-500" />, info: <Info className="h-6 w-6 text-primary-500" />, success: <CheckCircle className="h-6 w-6 text-success-500" /> }
  const buttonStyles = { danger: 'btn-danger', warning: 'btn-primary', info: 'btn-primary', success: 'btn-success' }
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="md">
      <div className="space-y-4">
        {children ? children : (
          <div className="flex flex-col items-center text-center">
            <div className="mb-4 p-3 rounded-full bg-gray-100">{icons[type]}</div>
            {message && <p className="text-gray-600">{message}</p>}
          </div>
        )}
        <div className="flex gap-3 pt-4 border-t">
          <button onClick={onClose} className="btn-secondary flex-1" disabled={loading}>{cancelText}</button>
          <button onClick={onConfirm} className={`${buttonStyles[type]} flex-1`} disabled={loading}>
            {loading ? <span className="flex items-center justify-center"><span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />Processing...</span> : confirmText}
          </button>
        </div>
      </div>
    </Modal>
  )
}
