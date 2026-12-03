import React, { useEffect, useMemo, useState, useRef } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import client from '../api'
import Sidebar from './Sidebar'
import Header from './Header'
import { itemForPath, pathForItem } from './navigation'

const DEFAULT_ACCOUNT = 'northwind'

// Adds the current account to any path that needs it. /api/me is per user,
// not per account, so it goes through untouched.
function withAccount(path, account) {
  if (path.startsWith('/api/me')) return path
  if (path.includes('account=')) return path
  const joiner = path.includes('?') ? '&' : '?'
  return `${path}${joiner}account=${encodeURIComponent(account)}`
}

export default function DashboardLayout() {
  const location = useLocation()
  const navigate = useNavigate()

  const [account, setAccount] = useState(DEFAULT_ACCOUNT)
  const [me, setMe] = useState(null)
  const [activeItem, setActiveItem] = useState(() => itemForPath(location.pathname))
  const [collapsed, setCollapsed] = useState(false)
  const cache = useRef(new Map())
  // Small wrapper so pages don't have to know which account is selected.
  const api = useMemo(() => ({
    // get: (path) => client.get(withAccount(path, account)),
    // patch: (path, body) => client.patch(path, body),
    get: (path) => {
      const fullPath = withAccount(path, account)
      if (!cache.current.has(fullPath)) {
        const request = client.get(fullPath).catch  ((err) => {
          cache.current.delete(fullPath)   // don't keep failures, so a retry can work
          throw err
        })
        cache.current.set(fullPath, request)
      }
      return cache.current.get(fullPath)
    },
    patch: async (path, body) => {
      const updated = await client.patch(path, body)
      for (const [key, request] of cache.current) {
        if (key.startsWith('/api/customers?')) {
          cache.current.set(
            key,
            request.then((rows) => rows.map((row) => (row.id === updated.id ? updated : row)))
          )
        }
      }
      return updated;
    },
  }), [account]) 

  useEffect(() => {
    let cancelled = false
    api.get('/api/me').then((user) => {
      if (!cancelled) setMe(user)
    })
    return () => {
      cancelled = true
    }
  }, [])

  // The sidebar owns the active item so the highlight moves straight away;
  // the URL follows. Deep links and the back button go the other way.
  useEffect(() => {
    const target = pathForItem(activeItem)
    if (target !== location.pathname) {
      navigate(target)
    }
  }, [activeItem])

  useEffect(() => {
    const current = itemForPath(location.pathname)
    if (current !== activeItem) {
      setActiveItem(current)
    }
  }, [location.pathname])

  const accounts = me ? me.accounts : []

  return (
    <div className={`shell ${collapsed ? 'shell--collapsed' : ''}`}>
      <Sidebar
        activeItem={activeItem}
        collapsed={collapsed}
        onSelect={setActiveItem}
        onToggleCollapse={() => setCollapsed((value) => !value)}
      />
      <div className="shell__main">
        <Header
          activeItem={activeItem}
          account={account}
          accounts={accounts}
          me={me}
          onChangeAccount={setAccount}
        />
        <main className="content">
          <Outlet context={{ api, account, me }} />
        </main>
      </div>
    </div>
  )
}
