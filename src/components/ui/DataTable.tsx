import React from 'react'
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react'
interface Column<T> { key: keyof T | string; header: string; render?: (item: T) => React.ReactNode; sortable?: boolean; className?: string }
interface DataTableProps<T> { data: T[]; columns: Column<T>[]; keyField: keyof T; onRowClick?: (item: T) => void; sortBy?: string; sortOrder?: 'asc' | 'desc'; onSort?: (key: string) => void; loading?: boolean; emptyMessage?: string }
export function DataTable<T extends Record<string, any>>({ data, columns, keyField, onRowClick, sortBy, sortOrder, onSort, loading, emptyMessage = 'No data available' }: DataTableProps<T>) {
  const renderSortIcon = (column: Column<T>) => {
    if (!column.sortable) return null
    const key = String(column.key)
    if (sortBy !== key) return <ChevronsUpDown className="h-4 w-4 text-gray-400" />
    return sortOrder === 'asc' ? <ChevronUp className="h-4 w-4 text-primary-600" /> : <ChevronDown className="h-4 w-4 text-primary-600" />
  }
  if (loading) {
    return (
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50"><tr>{columns.map((_, i) => <th key={i} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"><div className="h-4 bg-gray-200 rounded animate-pulse w-20" /></th>)}</tr></thead>
          <tbody className="bg-white divide-y divide-gray-200">{[1,2,3,4,5].map((i) => <tr key={i}>{columns.map((_, j) => <td key={j} className="px-6 py-4 whitespace-nowrap"><div className="h-4 bg-gray-200 rounded animate-pulse" /></td>)}</tr>)}</tbody>
        </table>
      </div>
    )
  }
  if (data.length === 0) return <div className="text-center py-8 text-gray-500">{emptyMessage}</div>
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            {columns.map((column, i) => (
              <th key={i} className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${column.sortable ? 'cursor-pointer hover:bg-gray-100 select-none' : ''} ${column.className || ''}`} onClick={() => column.sortable && onSort?.(String(column.key))}>
                <div className="flex items-center gap-1">{column.header}{renderSortIcon(column)}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {data.map((item) => (
            <tr key={String(item[keyField])} className={`${onRowClick ? 'cursor-pointer hover:bg-gray-50' : ''} transition-colors`} onClick={() => onRowClick?.(item)}>
              {columns.map((column, i) => (
                <td key={i} className={`px-6 py-4 whitespace-nowrap text-sm ${column.className || ''}`}>
                  {column.render ? column.render(item) : String(item[column.key as keyof T] ?? '-')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
