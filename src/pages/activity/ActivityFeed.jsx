import React, { useState, useMemo, useEffect } from 'react'
import EventRow from './EventRow'
import EmptyState from '../../components/EmptyState'
import { TableSkeleton } from '../../components/Skeleton'
import { EVENT_TYPES } from './eventTypes'

const SEARCH_DELAY_MS = 250

function ActivityFeed({ events, compact, total, loading }) {
  const [query, setQuery] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')
  const [type, setType] = useState('all')

  useEffect(() => {
    const timer = setTimeout(() => setAppliedQuery(query), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [query])

  const visible = useMemo(() => {
    const needle = appliedQuery.trim().toLowerCase()
    return events.filter((event) => {
      if (type !== 'all' && event.type !== type) return false
      if (!needle) return true
      return (
        event.message.toLowerCase().includes(needle) ||
        event.actor.toLowerCase().includes(needle) ||
        event.target.toLowerCase().includes(needle)
      )
    })
  }, [events, appliedQuery, type])

  return (
    <>
      <div className="filters">
        <input
          type="search"
          className="input input--search"
          placeholder="Search by person, customer or message"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search activity"
        />
        <div className="chips">
          <button type="button" className={`chip ${type === 'all' ? 'is-active' : ''}`} onClick={() => setType('all')}>
            All
          </button>
          {EVENT_TYPES.map((entry) => (
            <button
              type="button"
              key={entry.type}
              className={`chip ${type === entry.type ? 'is-active' : ''}`}
              onClick={() => setType(entry.type)}
            >
              {entry.label}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {loading ? (
          <TableSkeleton rows={12} columns={3} />
        ) : visible.length === 0 ? (
          <EmptyState title="No matching events" body={`Nothing in the last ${total} events matches your filters.`} />
        ) : (
          <div className={`feed ${compact ? 'feed--compact' : ''}`}>
            <div className="feed__summary">
              Showing {visible.length} of {total}
            </div>
            <ul className="feed__list">
              {visible.map((event) => (
                <EventRow key={event.id} event={event} compact={compact} />
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  )
}

export default ActivityFeed