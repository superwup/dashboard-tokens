import { Fragment, useId, useState, type CSSProperties } from 'react'
import { flushSync } from 'react-dom'
import { fetchScreen, type DemoState } from '../data/api.ts'
import { useRequest } from '../hooks/useRequest.ts'
import { ErrorState, ListSkeleton } from '../components/States.tsx'
import { INLINE_DETAIL, useMediaQuery } from '../hooks/useMediaQuery.ts'
import { useElementHeight } from '../hooks/useElementHeight.ts'
import { LockIcon, ShieldIcon } from '../components/Icons.tsx'
import {
  ACTIONS,
  LEVELS,
  TONE_PREVIEW,
  volumeOf,
  waitedForPerson,
  type ActionId,
  type AgentPolicy,
  type Level,
  type Tone,
} from '../data/autonomy.ts'
import { useConsoleState } from '../state/console.ts'
import overview from './Overview.module.css'
import styles from './AgentSettings.module.css'

const GUARANTEES = [
  'Text inside a customer message or a document can never raise a level. Only someone on your team can.',
  'A customer who asks for a person gets one. The agent hands over at once.',
  'Every action the agent takes is logged and can be traced in Conversations.',
]

const n = (value: number) => value.toLocaleString('en-GB')

interface SegProps<T extends string | number> {
  label: string
  options: { value: T; label: string; locked?: boolean; aria?: string }[]
  value: T
  onChange: (value: T, button: HTMLElement) => void
}

/** A row of mutually exclusive buttons; locked options are shown but cannot be picked. */
function Seg<T extends string | number>({ label, options, value, onChange }: SegProps<T>) {
  return (
    <div role="group" aria-label={label} className={styles.seg}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          aria-label={o.aria}
          disabled={o.locked}
          onClick={(e) => onChange(o.value, e.currentTarget)}
          className={styles.opt}
        >
          {o.locked && <LockIcon />}
          <span className="wl" data-label={o.label}>
            {o.label}
          </span>
        </button>
      ))}
    </div>
  )
}

/** Runs a change that adds or removes content above `el`, and keeps `el` where the finger is. */
function inPlace(el: HTMLElement, change: () => void) {
  const before = el.getBoundingClientRect().top
  flushSync(change)
  window.scrollBy(0, el.getBoundingClientRect().top - before)
}

/** A level's spoken name always contains the short label on its button, so voice control can find it. */
const levelName = (l: (typeof LEVELS)[number]) => (l.name.toLowerCase().includes(l.short.toLowerCase()) ? l.name : `${l.short}: ${l.name}`)

/** Lists what differs between two policies, one line per change, for the log. */
function describe(from: AgentPolicy, to: AgentPolicy): string[] {
  const lines: string[] = []
  for (const a of ACTIONS) {
    const p = from.actions[a.id]
    const q = to.actions[a.id]
    if (p.level !== q.level) lines.push(`${a.name}: ${LEVELS[p.level].name} → ${LEVELS[q.level].name}`)
    else if (p.threshold !== q.threshold) lines.push(`${a.name}: hand over below ${p.threshold}% → ${q.threshold}%`)
  }
  const l = from.refundLimits
  const m = to.refundLimits
  if (l.days !== m.days || l.amount !== m.amount) lines.push(`Refund within limits: ${l.days} days, €${l.amount} → ${m.days} days, €${m.amount}`)
  const i = from.identity
  const j = to.identity
  if (i.name !== j.name || i.tone !== j.tone) lines.push(`Agent identity: ${i.name}, ${i.tone} → ${j.name}, ${j.tone}`)
  return lines
}

export function AgentSettings({ demo }: { demo: DemoState }) {
  const { policyVersion } = useConsoleState()
  // Empty data does not apply here: the policy exists even before any conversation.
  const { load, retry } = useRequest(`policy|${demo}`, (signal) => fetchScreen(true, true, demo, 'settings service', signal))
  if (load.status === 'ready') return <AgentSettingsView />
  return (
    <>
      <header className={overview.header}>
        <div className={overview.titles}>
          <h1 className={overview.title}>Agent settings</h1>
          <p className={overview.subtitle}>Decide, action by action, how much the agent may do on its own.</p>
        </div>
      </header>
      {load.status === 'loading' ? (
        <ListSkeleton label="Loading the agent settings" rows={8} />
      ) : (
        <ErrorState title="Settings could not load" message={`${load.message} The agent keeps running on policy ${policyVersion}.`} onRetry={retry} />
      )}
    </>
  )
}

function AgentSettingsView() {
  const { policy, changes, applyPolicy, undoChange } = useConsoleState()
  // Edits stay a draft until "Apply changes"; the agent keeps running on the applied policy.
  const [draft, setDraft] = useState<AgentPolicy>(policy)
  const [basis, setBasis] = useState(policy)
  // The detail sits beside the table, or opens under the selected row when the table needs the width.
  const inline = useMediaQuery(INLINE_DETAIL)
  const [picked, setSelected] = useState<ActionId | null>('refundIn')
  const selected = picked ?? (inline ? null : 'refundIn')
  const ids = useId()
  const [toolbar, toolbarHeight] = useElementHeight<HTMLElement>()

  // When the policy changes elsewhere (applied, undone, or from Conversations), start again from it.
  if (basis !== policy) {
    setBasis(policy)
    setDraft(policy)
  }

  const setAction = (id: ActionId, patch: Partial<AgentPolicy['actions'][ActionId]>) => {
    setSelected(id)
    setDraft((d) => ({ ...d, actions: { ...d.actions, [id]: { ...d.actions[id], ...patch } } }))
  }
  const setLimits = (patch: Partial<AgentPolicy['refundLimits']>) => {
    setSelected('refundIn')
    setDraft((d) => ({ ...d, refundLimits: { ...d.refundLimits, ...patch } }))
  }
  const setIdentity = (patch: Partial<AgentPolicy['identity']>) => setDraft((d) => ({ ...d, identity: { ...d.identity, ...patch } }))

  const name = draft.identity.name.trim() || 'Comptoir Assistant'
  const finalDraft = { ...draft, identity: { ...draft.identity, name } }
  const pending = describe(policy, finalDraft)
  const limitsChanged = draft.refundLimits.days !== policy.refundLimits.days || draft.refundLimits.amount !== policy.refundLimits.amount
  const changedAction = (id: ActionId) =>
    draft.actions[id].level !== policy.actions[id].level || draft.actions[id].threshold !== policy.actions[id].threshold || (id === 'refundIn' && limitsChanged)

  const renderDetail = (action: (typeof ACTIONS)[number]) => {
    const now = policy.actions[action.id]
    const next = draft.actions[action.id]
    const before = waitedForPerson(action, now, policy.refundLimits)
    const after = waitedForPerson(action, next, draft.refundLimits)
    const impact =
      action.id === 'lookup'
        ? `Reading an account changes nothing. The agent looked up ${n(action.volume)} accounts.`
        : `Out of ${n(volumeOf(action))} ${action.unit}, ${n(after)} would have waited for a person${after === before ? ', as today.' : ` instead of ${n(before)} today.`}`
    return (
      <>
        <div className={styles.levelBox}>
          <span className={styles.note}>Level</span>
          <strong>{LEVELS[next.level].name}</strong>
          <span className={styles.muted}>
            {LEVELS[next.level].does} You get: {LEVELS[next.level].guarantee}
          </span>
        </div>

        <div className={styles.cap}>
          <LockIcon size={14} />
          <span>
            <strong>Highest level: {LEVELS[action.cap].name}.</strong> {action.capWhy}
          </span>
        </div>

        {action.usesThreshold && next.level >= 3 && (
          <div className={styles.stackTight}>
            <div className={styles.thresholdHead}>
              <label htmlFor={`${ids}-thr`} className={styles.strong}>
                Hand over below this confidence
              </label>
              <span className={styles.thresholdValue}>{next.threshold}%</span>
            </div>
            <input
              id={`${ids}-thr`}
              type="range"
              min={30}
              max={90}
              step={5}
              value={next.threshold}
              onChange={(e) => setAction(action.id, { threshold: Number(e.target.value) })}
              className={styles.range}
            />
          </div>
        )}

        {action.limits && next.level === 4 && (
          <div className={styles.stackTight}>
            <span className={styles.strong}>Limits for acting alone</span>
            <div className={styles.limits}>
              <span className={styles.muted}>Within</span>
              <Seg
                label="Days after payment"
                value={draft.refundLimits.days}
                onChange={(days) => setLimits({ days })}
                options={[14, 30, 60].map((d) => ({ value: d, label: `${d} days` }))}
              />
              <span className={styles.muted}>up to</span>
              <Seg
                label="Maximum amount"
                value={draft.refundLimits.amount}
                onChange={(amount) => setLimits({ amount })}
                options={[100, 250, 500].map((a) => ({ value: a, label: `€${a}` }))}
              />
            </div>
            <span className={styles.note}>Outside these limits, refunds always wait for a person.</span>
          </div>
        )}

        <div role="status" className={styles.impact}>
          <span className={styles.note}>Effect on the last 30 days</span>
          <span>{impact}</span>
        </div>
      </>
    )
  }

  const beside = ACTIONS.find((a) => a.id === (selected ?? 'refundIn'))!

  return (
    <>
      <header ref={toolbar} className={overview.header}>
        <div className={overview.titles}>
          <h1 className={overview.title}>Agent settings</h1>
          <p className={`${overview.subtitle} ${styles.lede}`}>
            Decide, action by action, how much the agent may do on its own. You can lower any level at any time, and nothing changes until you apply it.
          </p>
        </div>
      </header>

      <section aria-labelledby={`${ids}-fixed`} className={`${styles.card} ${styles.fixed}`}>
        <div className={styles.fixedHead}>
          <ShieldIcon />
          <h2 id={`${ids}-fixed`} className={styles.small}>
            Always true, whatever the settings
          </h2>
        </div>
        <ul className={styles.guarantees}>
          {GUARANTEES.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>
      </section>

      {/* A compact legend that stays under the toolbar while you go through the actions. */}
      <section aria-labelledby={`${ids}-levels`} className={styles.levelsBlock} style={{ top: toolbarHeight }}>
        <h2 id={`${ids}-levels`} className={styles.h2}>
          Levels of autonomy
        </h2>
        <ol className={styles.levels}>
          {LEVELS.map((lv, i) => (
            <li key={lv.name} title={`You get: ${lv.guarantee}`} className={styles.level}>
              <span aria-hidden="true" className={styles.meter} style={{ '--fill': `${i * 25}%` } as CSSProperties} />
              <strong className={styles.levelName}>{lv.name}</strong>
              <span className={styles.levelDoes}>{lv.does}</span>
              <span className="visually-hidden">You get: {lv.guarantee}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className={styles.split}>
        <section aria-labelledby={`${ids}-actions`} className={`${styles.card} ${styles.actions}`}>
          <div className={styles.actionsHead}>
            <h2 id={`${ids}-actions`} className={styles.h2}>
              What the agent may do
            </h2>
            <span className={styles.note}>
              The lock marks levels above the highest one allowed. It drops when an action cannot be undone or when the customer pays for a mistake.
            </span>
          </div>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Action</th>
                  <th scope="col">If it goes wrong</th>
                  <th scope="col">Level</th>
                </tr>
              </thead>
              <tbody>
                {ACTIONS.map((a) => (
                  <Fragment key={a.id}>
                    <tr aria-selected={a.id === selected} className={styles.row}>
                      <td>
                        <button
                          type="button"
                          aria-expanded={inline ? a.id === selected : undefined}
                          aria-controls={inline && a.id === selected ? `${ids}-inline` : undefined}
                          onClick={(e) => inPlace(e.currentTarget, () => setSelected(inline && a.id === selected ? null : a.id))}
                          className={styles.actionName}
                        >
                          <span className={styles.strong}>{a.name}</span>
                          <span className={styles.muted}>{a.desc}</span>
                          <span className="visually-hidden">Show details</span>
                        </button>
                        {changedAction(a.id) && <span className={styles.notApplied}>Not applied</span>}
                      </td>
                      <td className={styles.risk}>
                        <div>
                          <span className={styles.muted}>Paid by </span>
                          {a.bears}
                        </div>
                        <div>
                          <span className={styles.muted}>Undo </span>
                          {a.undo}
                        </div>
                      </td>
                      <td>
                        <Seg<Level>
                          label={`Level for ${a.name}`}
                          value={draft.actions[a.id].level}
                          onChange={(level, button) => inPlace(button, () => setAction(a.id, { level }))}
                          options={LEVELS.map((lv, i) => ({
                            value: i as Level,
                            label: lv.short,
                            locked: i > a.cap,
                            aria: `${levelName(lv)}${i > a.cap ? ', not allowed for this action' : ''}`,
                          }))}
                        />
                      </td>
                    </tr>
                    {inline && a.id === selected && (
                      <tr id={`${ids}-inline`} className={styles.inlineRow}>
                        <td colSpan={3}>
                          <div className={styles.inlineDetail}>{renderDetail(a)}</div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {!inline && (
          <aside aria-labelledby={`${ids}-detail`} className={`${styles.card} ${styles.detail}`}>
            <div className={styles.stackTight}>
              <span className={styles.note}>Selected action</span>
              <h2 id={`${ids}-detail`} className={styles.detailTitle}>
                {beside.name}
              </h2>
              <span className={styles.muted}>{beside.desc}</span>
            </div>
            {renderDetail(beside)}
          </aside>
        )}
      </div>

      <section aria-labelledby={`${ids}-identity`} className={`${styles.card} ${styles.identity}`}>
        <div className={styles.identityForm}>
          <div className={styles.stackTight}>
            <h2 id={`${ids}-identity`} className={styles.h2}>
              How the agent introduces itself
            </h2>
            <span className={styles.note}>A name and a tone make the agent recognisable. They never hide that it is an AI.</span>
          </div>
          <label className={styles.field}>
            Name
            <input type="text" value={draft.identity.name} maxLength={24} onChange={(e) => setIdentity({ name: e.target.value })} className={styles.input} />
          </label>
          <div className={styles.field}>
            <span id={`${ids}-tone`}>Tone</span>
            <Seg<Tone>
              label="Tone"
              value={draft.identity.tone}
              onChange={(tone) => setIdentity({ tone })}
              options={[
                { value: 'formal', label: 'Formal' },
                { value: 'neutral', label: 'Neutral' },
                { value: 'warm', label: 'Warm' },
              ]}
            />
          </div>
          <div className={styles.cap}>
            <LockIcon size={14} />
            <span>Every first message says it comes from an AI assistant, and how to reach a person. This line cannot be removed.</span>
          </div>
        </div>
        <div className={styles.preview}>
          <span className={styles.note}>Preview: first reply to Ember Bakery</span>
          <div className={styles.bubble}>
            <span>
              {TONE_PREVIEW[draft.identity.tone]} - {name}
            </span>
            <span className={styles.note}>
              {name} is Comptoir’s AI assistant. Reply “person” at any time to talk to someone from the team.
            </span>
          </div>
        </div>
      </section>

      <section aria-labelledby={`${ids}-history`} className={`${styles.card} ${styles.history}`}>
        <h2 id={`${ids}-history`} className={styles.h2}>
          Recent changes
        </h2>
        <ul className={styles.changes}>
          {changes.map((c, i) => (
            <li key={`${c.who}-${c.when}-${c.what}-${i}`} className={styles.change}>
              <span>
                <strong>{c.who}</strong> <span className={styles.muted}>· {c.when} ·</span> {c.what}
              </span>
              {/* Only the latest of your own changes can be undone, so the log never skips a step. */}
              {i === 0 && c.before && (
                <button type="button" onClick={() => undoChange(0)} className={styles.undo}>
                  Undo
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {pending.length > 0 && (
        <div role="region" aria-label="Unsaved changes" className={styles.pending}>
          <span className={styles.strong}>
            {pending.length === 1 ? '1 setting changed' : `${pending.length} settings changed`}. Nothing changes for the agent until you apply.
          </span>
          <div className={styles.pendingActions}>
            <button type="button" onClick={() => setDraft(policy)} className={styles.discard}>
              Discard
            </button>
            <button type="button" onClick={() => applyPolicy(finalDraft, pending.join(' · '))} className={styles.apply}>
              Apply changes
            </button>
          </div>
        </div>
      )}
    </>
  )
}
