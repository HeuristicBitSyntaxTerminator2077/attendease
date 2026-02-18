import { FileX, Calendar, Users, Clock, Search, Inbox } from 'lucide-react'
type EmptyStateType = 'attendance' | 'leave' | 'team' | 'reports' | 'search' | 'default'
interface EmptyStateProps { type?: EmptyStateType; title?: string; message?: string; action?: { label: string; onClick: () => void } }
export function EmptyState({ type = 'default', title, message, action }: EmptyStateProps) {
  const configs = {
    attendance: { icon: <Clock className="h-16 w-16 text-gray-300" />, defaultTitle: 'No Attendance Records', defaultMessage: 'Start tracking your attendance by checking in.' },
    leave: { icon: <Calendar className="h-16 w-16 text-gray-300" />, defaultTitle: 'No Leave Requests', defaultMessage: 'You haven\'t submitted any leave requests yet.' },
    team: { icon: <Users className="h-16 w-16 text-gray-300" />, defaultTitle: 'No Team Members', defaultMessage: 'There are no team members assigned to you.' },
    reports: { icon: <FileX className="h-16 w-16 text-gray-300" />, defaultTitle: 'No Data Available', defaultMessage: 'No records found for the selected period.' },
    search: { icon: <Search className="h-16 w-16 text-gray-300" />, defaultTitle: 'No Results Found', defaultMessage: 'Try adjusting your search or filter criteria.' },
    default: { icon: <Inbox className="h-16 w-16 text-gray-300" />, defaultTitle: 'Nothing Here Yet', defaultMessage: 'There\'s no data to display at the moment.' }
  }
  const config = configs[type]
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <div className="mb-4">{config.icon}</div>
      <h3 className="text-lg font-medium text-gray-900 mb-2">{title || config.defaultTitle}</h3>
      <p className="text-gray-500 text-center max-w-sm mb-6">{message || config.defaultMessage}</p>
      {action && <button onClick={action.onClick} className="btn-primary">{action.label}</button>}
    </div>
  )
}
