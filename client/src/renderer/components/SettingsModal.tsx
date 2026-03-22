import React, { useState, useEffect } from 'react'
import axios from 'axios'

const BASE = 'http://localhost:4000'

interface Props {
  onClose: () => void
}

export default function SettingsModal({ onClose }: Props) {
  const [domain, setDomain] = useState('')
  const [email, setEmail] = useState('')
  const [token, setToken] = useState('')
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null)

  useEffect(() => {
    axios.get(`${BASE}/api/settings`).then(({ data }) => {
      setDomain(data.jiraDomain || '')
      setEmail(data.jiraEmail || '')
    })
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      const body: Record<string, string> = { jiraDomain: domain, jiraEmail: email }
      if (token && token !== '••••••••') body.jiraToken = token
      await axios.post(`${BASE}/api/settings`, body)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  const handleTest = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      const body: Record<string, string> = { jiraDomain: domain, jiraEmail: email }
      if (token && token !== '••••••••') body.jiraToken = token
      await axios.post(`${BASE}/api/settings`, body)
      const { data } = await axios.get(`${BASE}/api/jira/test`)
      setTestResult({ ok: true, message: `✓ 연결됨: ${data.displayName} (${data.email})` })
    } catch (e: any) {
      setTestResult({ ok: false, message: `✗ 실패: ${e.response?.data?.error || e.message}` })
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-md">
      <div className="bg-gray-900/95 border border-white/15 rounded-2xl w-full max-w-md mx-4 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h3 className="font-semibold text-sm">Jira 연동 설정</h3>
          <button onClick={onClose} className="text-white/30 hover:text-white transition text-lg leading-none">✕</button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="text-xs text-white/50 block mb-1.5">Jira 도메인</label>
            <div className="flex items-center bg-white/5 border border-white/10 rounded-lg overflow-hidden focus-within:border-white/25">
              <input
                type="text"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="your-company"
                className="flex-1 bg-transparent px-3 py-2.5 text-sm text-white placeholder-white/25 outline-none"
              />
              <span className="text-xs text-white/25 pr-3 flex-shrink-0">.atlassian.net</span>
            </div>
          </div>

          <div>
            <label className="text-xs text-white/50 block mb-1.5">Jira 이메일</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full bg-white/5 border border-white/10 focus:border-white/25 rounded-lg px-3 py-2.5 text-sm text-white placeholder-white/25 outline-none transition"
            />
          </div>

          <div>
            <label className="text-xs text-white/50 block mb-1.5">
              API 토큰
              <a
                href="https://id.atlassian.com/manage-profile/security/api-tokens"
                target="_blank"
                rel="noreferrer"
                className="ml-2 text-indigo-400/70 hover:text-indigo-400 transition"
              >
                발급 받기 →
              </a>
            </label>
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="이미 저장된 경우 비워두세요"
              className="w-full bg-white/5 border border-white/10 focus:border-white/25 rounded-lg px-3 py-2.5 text-sm text-white placeholder-white/25 outline-none transition"
            />
          </div>

          {testResult && (
            <div className={`text-xs px-3 py-2 rounded-lg ${testResult.ok ? 'bg-green-500/15 text-green-400 border border-green-500/25' : 'bg-red-500/15 text-red-400 border border-red-500/25'}`}>
              {testResult.message}
            </div>
          )}
        </div>

        <div className="flex gap-2.5 px-5 pb-5">
          <button
            onClick={handleTest}
            disabled={testing || !domain || !email}
            className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition text-sm text-white/70 font-medium"
          >
            {testing ? '확인 중...' : '연결 테스트'}
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !domain || !email}
            className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 disabled:cursor-not-allowed transition text-sm font-semibold"
          >
            {saving ? '저장 중...' : '저장'}
          </button>
        </div>
      </div>
    </div>
  )
}
