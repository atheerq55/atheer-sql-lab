import { useState } from 'react'
import type { Relation } from '../db/client'

type Props = {
  schema: Relation[]
  onInsert: (sql: string) => void
}

export function SchemaPanel({ schema, onInsert }: Props) {
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const [filter, setFilter] = useState('')

  const q = filter.trim().toLowerCase()
  const visible = q
    ? schema.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.columns.some((c) => c.name.toLowerCase().includes(q)),
      )
    : schema

  return (
    <div className="pane-body schema">
      <input
        className="input"
        placeholder="Filter tables & columns…"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      />
      {visible.length === 0 && <p className="muted pad">No tables yet. Create one, or Reset Db.</p>}
      {visible.map((rel) => {
        const key = `${rel.schema}.${rel.name}`
        const isOpen = open[key] ?? !!q
        const qualified = rel.schema === 'public' ? rel.name : `"${rel.schema}"."${rel.name}"`
        return (
          <div key={key} className="rel">
            <div className="rel-head">
              <button className="rel-toggle" onClick={() => setOpen({ ...open, [key]: !isOpen })}>
                <span className={isOpen ? 'caret open' : 'caret'}>▸</span>
                <span className="rel-name">{rel.name}</span>
                {rel.kind !== 'table' && <span className="badge">{rel.kind}</span>}
                {rel.schema !== 'public' && <span className="badge">{rel.schema}</span>}
              </button>
              <button
                className="btn ghost sm"
                title="Insert a SELECT for this relation"
                onClick={() => onInsert(`SELECT *\nFROM ${qualified}\nLIMIT 100;`)}
              >
                query
              </button>
            </div>
            {isOpen && (
              <ul className="cols">
                {rel.columns.map((c) => (
                  <li key={c.name}>
                    <button className="col-name" onClick={() => onInsert(c.name)}>
                      {c.name}
                    </button>
                    <span className="col-type">{c.type}</span>
                    {c.isPrimaryKey && <span className="badge pk">PK</span>}
                    {c.references && <span className="badge fk">→ {c.references}</span>}
                    {!c.nullable && !c.isPrimaryKey && <span className="badge">not null</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      })}
    </div>
  )
}
