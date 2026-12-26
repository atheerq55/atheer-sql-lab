import { useMemo } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { sql, PostgreSQL } from '@codemirror/lang-sql'
import { EditorView, keymap } from '@codemirror/view'
import { Prec } from '@codemirror/state'
import type { Relation } from '../db/client'

type Props = {
  value: string
  onChange: (v: string) => void
  onRun: () => void
  onFormat: () => void
  schema: Relation[]
  dark: boolean
}

const baseTheme = EditorView.theme({
  '&': { height: '100%', fontSize: '14px' },
  '.cm-scroller': {
    fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, monospace',
    lineHeight: '1.6',
    padding: '12px 0',
  },
  '.cm-content': { paddingInline: '4px' },
  '&.cm-focused': { outline: '3px solid #17605E', outlineOffset: '-3px' },
})

export function SqlEditor({ value, onChange, onRun, onFormat, schema, dark }: Props) {
  const extensions = useMemo(() => {
    const tables: Record<string, string[]> = {}
    for (const rel of schema) {
      const cols = rel.columns.map((c) => c.name)
      tables[rel.name] = cols
      tables[`${rel.schema}.${rel.name}`] = cols
    }
    return [
      baseTheme,
      sql({ dialect: PostgreSQL, schema: tables, upperCaseKeywords: true }),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({
        'aria-label': 'محرر أوامر SQL — Ctrl أو Command مع Enter للتنفيذ',
      }),
      // Highest precedence so Mod-Enter beats CodeMirror's default bindings.
      Prec.highest(
        keymap.of([
          { key: 'Mod-Enter', preventDefault: true, run: () => (onRun(), true) },
          { key: 'Shift-Mod-f', preventDefault: true, run: () => (onFormat(), true) },
        ]),
      ),
    ]
  }, [schema, onRun, onFormat])

  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      extensions={extensions}
      theme={dark ? 'dark' : 'light'}
      height="100%"
      basicSetup={{ foldGutter: false, highlightActiveLineGutter: true, autocompletion: true }}
    />
  )
}
