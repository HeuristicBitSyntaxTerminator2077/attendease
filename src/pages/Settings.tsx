import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useSystemSettings } from '../hooks/useEnhanced'
import { systemSettingsApi } from '../lib/api'
import { 
  Settings as SettingsIcon, 
  Clock, 
  Calendar, 
  Bell, 
  Save,
  RefreshCw,
  Building,
  Globe,
  Info
} from 'lucide-react'

export function Settings() {
  const { user } = useAuth()
  const { success, error: showError, info } = useToast()
  const { settings: dbSettings, loading, refetch } = useSystemSettings()
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('general')
  const [hasChanges, setHasChanges] = useState(false)

  // Settings state - initialized from database
  const [settings, setSettings] = useState({
    // General
    companyName: 'AttendEase Corp',
    timezone: 'America/New_York',
    dateFormat: 'MM/DD/YYYY',
    currency: 'USD',
    language: 'en',
    
    // Work Schedule
    workStartTime: '09:00',
    workEndTime: '17:00',
    lateThresholdMinutes: 15,
    breakDuration: 60,
    workDays: [1, 2, 3, 4, 5], // Monday to Friday
    
    // Leave Policy
    annualVacationDays: 20,
    sickLeaveDays: 10,
    personalDays: 5,
    carryOverLimit: 5,
    leaveApprovalRequired: true,
    
    // Notifications
    emailNotifications: true,
    lateAlerts: true,
    leaveRequestAlerts: true,
    weeklyReports: true,
    monthlyReports: false,
    
    // Overtime
    overtimeEnabled: true,
    overtimeThreshold: 8,
    overtimeMultiplier: 1.5,
    
    // Geolocation
    geolocationEnabled: true,
    geolocationRadius: 100, // meters
    geolocationRequired: false,
    
    // Security
    twoFactorEnabled: false,
    sessionTimeout: 30, // minutes
    passwordMinLength: 8,
    passwordRequireSpecialChar: true,
    passwordRequireNumber: true,
    
    // Data Retention
    dataRetentionDays: 365,
    auditLogRetentionDays: 90,
    
    // System
    maintenanceMode: false,
    allowSelfRegistration: false,
    maxFileSize: 10, // MB
  })

  // Load settings from database on mount
  useEffect(() => {
    if (dbSettings && dbSettings.length > 0) {
      const settingsMap = dbSettings.reduce((acc, setting) => {
        acc[setting.key] = setting.value
        return acc
      }, {} as Record<string, any>)

      setSettings(prev => ({
        ...prev,
        ...settingsMap,
        // Parse JSON fields
        workDays: settingsMap.work_days ? JSON.parse(settingsMap.work_days) : prev.workDays,
      }))
    }
  }, [dbSettings])

  const handleSave = async () => {
    setSaving(true)
    try {
      // Convert settings to database format
      const settingsPayload = Object.entries(settings).map(([key, value]) => ({
        key,
        value: Array.isArray(value) ? JSON.stringify(value) : String(value),
        category: getSettingsCategory(key),
        description: getSettingsDescription(key),
      }))

      // Save all settings
      await Promise.all(
        settingsPayload.map(setting => 
          systemSettingsApi.upsert(setting.key, setting.value, setting.category, setting.description)
        )
      )

      await refetch()
      setHasChanges(false)
      success('Settings saved', 'Your changes have been saved successfully')
    } catch (error) {
      showError('Failed to save', 'Please try again')
    } finally {
      setSaving(false)
    }
  }

  const handleReset = async () => {
    try {
      // Reset to defaults
      const defaultSettings = {
        companyName: 'AttendEase Corp',
        timezone: 'America/New_York',
        dateFormat: 'MM/DD/YYYY',
        currency: 'USD',
        language: 'en',
        workStartTime: '09:00',
        workEndTime: '17:00',
        lateThresholdMinutes: 15,
        breakDuration: 60,
        workDays: [1, 2, 3, 4, 5],
        annualVacationDays: 20,
        sickLeaveDays: 10,
        personalDays: 5,
        carryOverLimit: 5,
        leaveApprovalRequired: true,
        emailNotifications: true,
        lateAlerts: true,
        leaveRequestAlerts: true,
        weeklyReports: true,
        monthlyReports: false,
        overtimeEnabled: true,
        overtimeThreshold: 8,
        overtimeMultiplier: 1.5,
        geolocationEnabled: true,
        geolocationRadius: 100,
        geolocationRequired: false,
        twoFactorEnabled: false,
        sessionTimeout: 30,
        passwordMinLength: 8,
        passwordRequireSpecialChar: true,
        passwordRequireNumber: true,
        dataRetentionDays: 365,
        auditLogRetentionDays: 90,
        maintenanceMode: false,
        allowSelfRegistration: false,
        maxFileSize: 10,
      }

      setSettings(defaultSettings)
      setHasChanges(true)
      info('Settings reset', 'Settings have been reset to defaults. Click Save to apply changes.')
    } catch (error) {
      showError('Failed to reset', 'Please try again')
    }
  }

  // Track changes
  useEffect(() => {
    setHasChanges(true)
  }, [settings])

  const getSettingsCategory = (key: string): string => {
    if (['companyName', 'timezone', 'dateFormat', 'currency', 'language'].includes(key)) return 'general'
    if (['workStartTime', 'workEndTime', 'lateThresholdMinutes', 'breakDuration', 'workDays'].includes(key)) return 'schedule'
    if (['annualVacationDays', 'sickLeaveDays', 'personalDays', 'carryOverLimit', 'leaveApprovalRequired'].includes(key)) return 'leave'
    if (['emailNotifications', 'lateAlerts', 'leaveRequestAlerts', 'weeklyReports', 'monthlyReports'].includes(key)) return 'notifications'
    if (['overtimeEnabled', 'overtimeThreshold', 'overtimeMultiplier'].includes(key)) return 'overtime'
    if (['geolocationEnabled', 'geolocationRadius', 'geolocationRequired'].includes(key)) return 'geolocation'
    if (['twoFactorEnabled', 'sessionTimeout', 'passwordMinLength', 'passwordRequireSpecialChar', 'passwordRequireNumber'].includes(key)) return 'security'
    if (['dataRetentionDays', 'auditLogRetentionDays'].includes(key)) return 'retention'
    return 'system'
  }

  const getSettingsDescription = (key: string): string => {
    const descriptions: Record<string, string> = {
      companyName: 'Company or organization name',
      timezone: 'Default timezone for the system',
      dateFormat: 'Preferred date format',
      currency: 'Default currency for financial calculations',
      language: 'System language',
      workStartTime: 'Default work day start time',
      workEndTime: 'Default work day end time',
      lateThresholdMinutes: 'Grace period before marking as late',
      breakDuration: 'Default break duration in minutes',
      workDays: 'Days of the week when work is scheduled',
      annualVacationDays: 'Annual vacation leave allowance',
      sickLeaveDays: 'Sick leave allowance per year',
      personalDays: 'Personal leave allowance per year',
      carryOverLimit: 'Maximum leave days that can be carried over',
      leaveApprovalRequired: 'Whether leave requests require approval',
      emailNotifications: 'Enable email notifications',
      lateAlerts: 'Send alerts for late arrivals',
      leaveRequestAlerts: 'Send alerts for new leave requests',
      weeklyReports: 'Send weekly attendance reports',
      monthlyReports: 'Send monthly attendance reports',
      overtimeEnabled: 'Enable overtime tracking',
      overtimeThreshold: 'Daily hours threshold for overtime',
      overtimeMultiplier: 'Pay multiplier for overtime hours',
      geolocationEnabled: 'Enable geolocation check-in',
      geolocationRadius: 'Allowed radius for check-in (meters)',
      geolocationRequired: 'Require location for check-in',
      twoFactorEnabled: 'Enable two-factor authentication',
      sessionTimeout: 'Session timeout in minutes',
      passwordMinLength: 'Minimum password length',
      passwordRequireSpecialChar: 'Require special characters in passwords',
      passwordRequireNumber: 'Require numbers in passwords',
      dataRetentionDays: 'Days to retain attendance data',
      auditLogRetentionDays: 'Days to retain audit logs',
      maintenanceMode: 'Put system in maintenance mode',
      allowSelfRegistration: 'Allow users to self-register',
      maxFileSize: 'Maximum file upload size in MB',
    }
    return descriptions[key] || ''
  }

  const tabs = [
    { id: 'general', label: 'General', icon: Building },
    { id: 'schedule', label: 'Work Schedule', icon: Clock },
    { id: 'leave', label: 'Leave Policy', icon: Calendar },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'overtime', label: 'Overtime', icon: RefreshCw },
    { id: 'geolocation', label: 'Geolocation', icon: Globe },
    { id: 'system', label: 'System', icon: SettingsIcon },
  ]

  const weekDays = [
    { value: 0, label: 'Sun' },
    { value: 1, label: 'Mon' },
    { value: 2, label: 'Tue' },
    { value: 3, label: 'Wed' },
    { value: 4, label: 'Thu' },
    { value: 5, label: 'Fri' },
    { value: 6, label: 'Sat' },
  ]

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Settings</h2>
          <p className="text-gray-600">Manage system configuration and policies</p>
        </div>
        <div className="flex gap-3">
          <button onClick={handleReset} className="btn-secondary">
            <RefreshCw className="h-5 w-5 mr-2" />
            Reset to Defaults
          </button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">
            {saving ? (
              <>
                <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-5 w-5 mr-2" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar Tabs */}
        <div className="lg:w-64 flex-shrink-0">
          <div className="card">
            <div className="p-2">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-colors ${
                    activeTab === tab.id
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <tab.icon className={`h-5 w-5 ${activeTab === tab.id ? 'text-primary-600' : 'text-gray-400'}`} />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1">
          {/* General Settings */}
          {activeTab === 'general' && (
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-semibold text-gray-900">General Settings</h3>
              </div>
              <div className="card-body space-y-6">
                <div>
                  <label className="form-label">Company Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={settings.companyName}
                    onChange={(e) => setSettings(s => ({ ...s, companyName: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Timezone</label>
                    <select
                      className="form-input"
                      value={settings.timezone}
                      onChange={(e) => setSettings(s => ({ ...s, timezone: e.target.value }))}
                    >
                      <option value="America/New_York">Eastern Time (ET)</option>
                      <option value="America/Chicago">Central Time (CT)</option>
                      <option value="America/Denver">Mountain Time (MT)</option>
                      <option value="America/Los_Angeles">Pacific Time (PT)</option>
                      <option value="UTC">UTC</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Date Format</label>
                    <select
                      className="form-input"
                      value={settings.dateFormat}
                      onChange={(e) => setSettings(s => ({ ...s, dateFormat: e.target.value }))}
                    >
                      <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                      <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                      <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Work Schedule */}
          {activeTab === 'schedule' && (
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-semibold text-gray-900">Work Schedule</h3>
              </div>
              <div className="card-body space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Work Start Time</label>
                    <input
                      type="time"
                      className="form-input"
                      value={settings.workStartTime}
                      onChange={(e) => setSettings(s => ({ ...s, workStartTime: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="form-label">Work End Time</label>
                    <input
                      type="time"
                      className="form-input"
                      value={settings.workEndTime}
                      onChange={(e) => setSettings(s => ({ ...s, workEndTime: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Late Threshold (minutes)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={settings.lateThresholdMinutes}
                      onChange={(e) => setSettings(s => ({ ...s, lateThresholdMinutes: parseInt(e.target.value) }))}
                    />
                    <p className="text-xs text-gray-500 mt-1">Grace period before marking as late</p>
                  </div>
                  <div>
                    <label className="form-label">Break Duration (minutes)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={settings.breakDuration}
                      onChange={(e) => setSettings(s => ({ ...s, breakDuration: parseInt(e.target.value) }))}
                    />
                  </div>
                </div>
                <div>
                  <label className="form-label mb-3">Work Days</label>
                  <div className="flex gap-2">
                    {weekDays.map((day) => (
                      <button
                        key={day.value}
                        type="button"
                        onClick={() => {
                          setSettings(s => ({
                            ...s,
                            workDays: s.workDays.includes(day.value)
                              ? s.workDays.filter(d => d !== day.value)
                              : [...s.workDays, day.value].sort()
                          }))
                        }}
                        className={`w-12 h-12 rounded-xl font-medium transition-all ${
                          settings.workDays.includes(day.value)
                            ? 'bg-primary-600 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {day.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Leave Policy */}
          {activeTab === 'leave' && (
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-semibold text-gray-900">Leave Policy</h3>
              </div>
              <div className="card-body space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Annual Vacation Days</label>
                    <input
                      type="number"
                      className="form-input"
                      value={settings.annualVacationDays}
                      onChange={(e) => setSettings(s => ({ ...s, annualVacationDays: parseInt(e.target.value) }))}
                    />
                  </div>
                  <div>
                    <label className="form-label">Sick Leave Days</label>
                    <input
                      type="number"
                      className="form-input"
                      value={settings.sickLeaveDays}
                      onChange={(e) => setSettings(s => ({ ...s, sickLeaveDays: parseInt(e.target.value) }))}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Personal Days</label>
                    <input
                      type="number"
                      className="form-input"
                      value={settings.personalDays}
                      onChange={(e) => setSettings(s => ({ ...s, personalDays: parseInt(e.target.value) }))}
                    />
                  </div>
                  <div>
                    <label className="form-label">Carry Over Limit</label>
                    <input
                      type="number"
                      className="form-input"
                      value={settings.carryOverLimit}
                      onChange={(e) => setSettings(s => ({ ...s, carryOverLimit: parseInt(e.target.value) }))}
                    />
                    <p className="text-xs text-gray-500 mt-1">Max days to carry over to next year</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Notifications */}
          {activeTab === 'notifications' && (
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-semibold text-gray-900">Notification Settings</h3>
              </div>
              <div className="card-body space-y-4">
                {[
                  { key: 'emailNotifications', label: 'Email Notifications', desc: 'Receive notifications via email' },
                  { key: 'lateAlerts', label: 'Late Arrival Alerts', desc: 'Get notified when employees check in late' },
                  { key: 'leaveRequestAlerts', label: 'Leave Request Alerts', desc: 'Get notified of new leave requests' },
                  { key: 'weeklyReports', label: 'Weekly Reports', desc: 'Receive weekly attendance summary reports' },
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                    <div>
                      <p className="font-medium text-gray-900">{item.label}</p>
                      <p className="text-sm text-gray-500">{item.desc}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={settings[item.key as keyof typeof settings] as boolean}
                        onChange={(e) => setSettings(s => ({ ...s, [item.key]: e.target.checked }))}
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Overtime */}
          {activeTab === 'overtime' && (
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-semibold text-gray-900">Overtime Settings</h3>
              </div>
              <div className="card-body space-y-6">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                  <div>
                    <p className="font-medium text-gray-900">Enable Overtime Tracking</p>
                    <p className="text-sm text-gray-500">Track and calculate overtime hours</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={settings.overtimeEnabled}
                      onChange={(e) => setSettings(s => ({ ...s, overtimeEnabled: e.target.checked }))}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                  </label>
                </div>

                {settings.overtimeEnabled && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="form-label">Daily Hours Threshold</label>
                      <input
                        type="number"
                        className="form-input"
                        value={settings.overtimeThreshold}
                        onChange={(e) => setSettings(s => ({ ...s, overtimeThreshold: parseInt(e.target.value) }))}
                      />
                      <p className="text-xs text-gray-500 mt-1">Hours after which overtime begins</p>
                    </div>
                    <div>
                      <label className="form-label">Overtime Multiplier</label>
                      <select
                        className="form-input"
                        value={settings.overtimeMultiplier}
                        onChange={(e) => setSettings(s => ({ ...s, overtimeMultiplier: parseFloat(e.target.value) }))}
                      >
                        <option value="1.25">1.25x</option>
                        <option value="1.5">1.5x</option>
                        <option value="1.75">1.75x</option>
                        <option value="2">2x</option>
                      </select>
                      <p className="text-xs text-gray-500 mt-1">Pay multiplier for overtime hours</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Geolocation */}
          {activeTab === 'geolocation' && (
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-semibold text-gray-900">Geolocation Settings</h3>
              </div>
              <div className="card-body space-y-6">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                  <div>
                    <p className="font-medium text-gray-900">Enable Geolocation Check-in</p>
                    <p className="text-sm text-gray-500">Require location verification for check-in</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={settings.geolocationEnabled}
                      onChange={(e) => setSettings(s => ({ ...s, geolocationEnabled: e.target.checked }))}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                  </label>
                </div>

                {settings.geolocationEnabled && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="form-label">Allowed Radius (meters)</label>
                      <input
                        type="number"
                        className="form-input"
                        value={settings.geolocationRadius}
                        onChange={(e) => setSettings(s => ({ ...s, geolocationRadius: parseInt(e.target.value) }))}
                      />
                      <p className="text-xs text-gray-500 mt-1">Maximum distance from office location</p>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                      <div>
                        <p className="font-medium text-gray-900">Require Location</p>
                        <p className="text-sm text-gray-500">Block check-in without location</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={settings.geolocationRequired}
                          onChange={(e) => setSettings(s => ({ ...s, geolocationRequired: e.target.checked }))}
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* System */}
          {activeTab === 'system' && (
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-semibold text-gray-900">System Settings</h3>
              </div>
              <div className="card-body space-y-6">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                  <div>
                    <p className="font-medium text-gray-900">Maintenance Mode</p>
                    <p className="text-sm text-gray-500">Disable system for maintenance</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={settings.maintenanceMode}
                      onChange={(e) => setSettings(s => ({ ...s, maintenanceMode: e.target.checked }))}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                  <div>
                    <p className="font-medium text-gray-900">Allow Self-Registration</p>
                    <p className="text-sm text-gray-500">Let users create their own accounts</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={settings.allowSelfRegistration}
                      onChange={(e) => setSettings(s => ({ ...s, allowSelfRegistration: e.target.checked }))}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                  </label>
                </div>

                <div>
                  <label className="form-label">Max File Upload Size (MB)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={settings.maxFileSize}
                    onChange={(e) => setSettings(s => ({ ...s, maxFileSize: parseInt(e.target.value) }))}
                  />
                  <p className="text-xs text-gray-500 mt-1">Maximum size for file uploads</p>
                </div>

                <div className="p-4 bg-info-50 border border-info-200 rounded-xl">
                  <div className="flex gap-3">
                    <Info className="h-5 w-5 text-info-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-info-900">System Information</p>
                      <p className="text-sm text-info-700 mt-1">
                        Version: 1.0.0 | Database: PostgreSQL 15 | Last Updated: {new Date().toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
