import { useState } from "react";
import {
  ARTICLES,
  ARTICLE_LINKS,
  WRITERS,
  isHot,
  neighbours,
  type Article,
} from "../data/knowledge.ts";
import overview from "./Overview.module.css";
import styles from "./KnowledgeBase.module.css";

/**
 * What the agent knows, what it searched for in vain, and where a person
 * should write next. The agent never writes an article: a person decides who does.
 */

type View = "list" | "map";

const STATUS_LABEL = {
  published: "Published",
  draft: "Draft",
  missing: "Missing",
} as const;
const ORDER = { missing: 0, draft: 1, published: 2 } as const;
const byId = Object.fromEntries(ARTICLES.map((a) => [a.id, a])) as Record<
  string,
  Article
>;
const SORTED = [...ARTICLES].sort(
  (a, b) => ORDER[a.status] - ORDER[b.status] || b.handedOver - a.handedOver,
);
const FIRST_GAP = SORTED[0].id;
const W = 760;
const H = 420;

const ListIcon = () => (
  <svg
    aria-hidden="true"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
  >
    <line x1="8" y1="6" x2="21" y2="6" />
    <line x1="8" y1="12" x2="21" y2="12" />
    <line x1="8" y1="18" x2="21" y2="18" />
    <circle cx="3.5" cy="6" r="1" />
    <circle cx="3.5" cy="12" r="1" />
    <circle cx="3.5" cy="18" r="1" />
  </svg>
);
const MapIcon = () => (
  <svg
    aria-hidden="true"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
  >
    <circle cx="5" cy="6" r="2.5" />
    <circle cx="19" cy="7" r="2.5" />
    <circle cx="12" cy="18" r="2.5" />
    <line x1="7.3" y1="6.2" x2="16.5" y2="6.8" />
    <line x1="6.4" y1="8.1" x2="10.8" y2="15.8" />
    <line x1="17.6" y1="9.1" x2="13.4" y2="15.8" />
  </svg>
);

const line = ([a, b]: [string, string]) =>
  `M${byId[a].x} ${byId[a].y}L${byId[b].x} ${byId[b].y}`;

export function KnowledgeBase() {
  const [view, setView] = useState<View>("list");
  const [selected, setSelected] = useState<string | null>(FIRST_GAP);
  const [assigned, setAssigned] = useState<Record<string, string>>({});
  const [draftAssignee, setDraftAssignee] = useState<string | null>(null);
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});

  const select = (id: string) => {
    setSelected((cur) => (cur === id ? null : id));
    setDraftAssignee(null);
  };
  const statusLabel = (a: Article) =>
    a.status === "missing" && assigned[a.id]
      ? "Missing · assigned"
      : STATUS_LABEL[a.status];
  const chip = (a: Article) => (
    <span className={styles.chip} data-status={a.status}>
      {statusLabel(a)}
    </span>
  );

  const missing = ARTICLES.filter((a) => a.status === "missing");
  const unowned = missing.filter((a) => !assigned[a.id]).length;
  const summary = `${ARTICLES.length - missing.length} articles · ${missing.length} missing, ${unowned} without an owner`;
  const detail = selected ? byId[selected] : null;
  const related = detail
    ? new Set([detail.id, ...neighbours(detail.id)])
    : null;
  const assignee = draftAssignee ?? (detail && assigned[detail.id]) ?? "";

  return (
    <>
      <header className={overview.header}>
        <div className={overview.titles}>
          <h1 className={overview.title}>Knowledge base</h1>
          <p className={overview.subtitle}>
            What the agent knows, what it searched for in vain, and where a
            person should write next.
          </p>
        </div>
      </header>

      <div className={styles.wrap}>
        <section className={styles.main} aria-labelledby="kb-title">
          <div className={styles.bar}>
            <div className={styles.barTitles}>
              <h2 id="kb-title" className={styles.h2}>
                Articles and gaps, last 30 days
              </h2>
              <span className={styles.note}>{summary}</span>
            </div>
            <div className={styles.seg} role="group" aria-label="View">
              <button
                type="button"
                aria-pressed={view === "list"}
                onClick={() => setView("list")}
              >
                <ListIcon />
                <span className="wl" data-label="List">
                  List
                </span>
              </button>
              <button
                type="button"
                aria-pressed={view === "map"}
                onClick={() => setView("map")}
              >
                <MapIcon />
                <span className="wl" data-label="Map">
                  Map
                </span>
              </button>
            </div>
          </div>

          {view === "map" ? (
            <>
              <div className={styles.mapFrame}>
                <div
                  className={styles.map}
                  data-selected={!!detail}
                  role="group"
                  aria-label="Map of articles. Lines join articles used in the same conversation."
                >
                  <svg
                    viewBox={`0 0 ${W} ${H}`}
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      className={styles.edge}
                      d={ARTICLE_LINKS.map(line).join(" ")}
                    />
                    {detail && (
                      <path
                        className={styles.edgeOn}
                        d={ARTICLE_LINKS.filter((e) => e.includes(detail.id))
                          .map(line)
                          .join(" ")}
                      />
                    )}
                  </svg>
                  {ARTICLES.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      className={styles.node}
                      style={{
                        left: `${((a.x / W) * 100).toFixed(2)}%`,
                        top: `${((a.y / H) * 100).toFixed(2)}%`,
                      }}
                      data-status={a.status}
                      data-hot={isHot(a)}
                      data-dim={!!related && !related.has(a.id)}
                      data-related={!!related && related.has(a.id)}
                      data-side={a.labelSide ?? (a.x > 500 ? "left" : "right")}
                      data-assigned={!!assigned[a.id]}
                      aria-pressed={a.id === selected}
                      aria-label={`${a.title}, ${statusLabel(a)}, used in ${a.uses} conversations, ${a.handedOver} ended with a person`}
                      onClick={() => select(a.id)}
                    >
                      <span className={styles.dot} />
                      <span className={styles.label}>
                        {a.title}
                        {a.status === "missing" && (
                          <span className={styles.count}>
                            {assigned[a.id]
                              ? `· ${assigned[a.id].split(" ")[0]}`
                              : `× ${a.uses}`}
                          </span>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <div className={styles.legend}>
                <span>
                  <i data-status="published" />
                  Published
                </span>
                <span>
                  <i data-status="draft" />
                  Draft
                </span>
                <span>
                  <i data-status="missing" />
                  Missing: the agent searched for it
                </span>
                <span>
                  <i data-hot="true" />
                  Often ends with a person
                </span>
                <span>Lines: used in the same conversation</span>
              </div>
            </>
          ) : (
            <div role="group" aria-label="Articles, missing first">
              <div className={styles.head} aria-hidden="true">
                <span>Article</span>
                <span>Status</span>
                <span className={styles.right}>Used</span>
                <span className={styles.right}>To a person</span>
              </div>
              {SORTED.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className={styles.row}
                  aria-pressed={a.id === selected}
                  onClick={() => select(a.id)}
                >
                  <span className={styles.rowText}>
                    <span className={styles.rowTitle}>{a.title}</span>
                    <span className={styles.rowSub}>
                      {a.status === "missing"
                        ? assigned[a.id]
                          ? `Assigned to ${assigned[a.id]}`
                          : `Latest: ${a.latest}`
                        : a.summary}
                    </span>
                  </span>
                  {chip(a)}
                  <span className={styles.num}>{a.uses}</span>
                  <span
                    className={styles.num}
                    data-alert={a.status === "missing" || isHot(a)}
                  >
                    {a.handedOver}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <aside
          className={styles.side}
          aria-labelledby="kb-detail-title"
          aria-live="polite"
        >
          {detail ? (
            <>
              <div className={styles.stackTight}>
                {chip(detail)}
                <h2 id="kb-detail-title" className={styles.detailTitle}>
                  {detail.title}
                </h2>
                <span className={styles.what}>{detail.summary}</span>
              </div>
              <div className={styles.stats}>
                <div className={styles.stat}>
                  <span className={styles.note}>
                    {detail.status === "missing" ? "Times searched" : "Used in"}
                  </span>
                  <span className={styles.statValue}>{detail.uses}</span>
                </div>
                <div className={styles.stat}>
                  <span className={styles.note}>Ended with a person</span>
                  <span
                    className={styles.statValue}
                    data-alert={detail.status === "missing" || isHot(detail)}
                  >
                    {detail.handedOver}
                  </span>
                </div>
              </div>
              <span className={styles.note}>Latest: {detail.latest}</span>

              {detail.status === "missing" ? (
                <div className={styles.decide}>
                  <span className={styles.decideTitle}>
                    A person decides who writes it
                  </span>
                  <span className={styles.note}>
                    The agent will not write a help article on its own. Until
                    one exists, these conversations keep going to a person.
                  </span>
                  <label className={styles.field}>
                    Assign to
                    <select
                      value={assignee}
                      onChange={(e) => setDraftAssignee(e.target.value)}
                    >
                      <option value="">Choose a person</option>
                      {WRITERS.map((w) => (
                        <option key={w.name} value={w.name}>
                          {w.name}, {w.role}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className={styles.actions}>
                    <button
                      type="button"
                      className={styles.primary}
                      disabled={!assignee || assignee === assigned[detail.id]}
                      onClick={() => {
                        setAssigned({ ...assigned, [detail.id]: assignee });
                        setDraftAssignee(null);
                      }}
                    >
                      Assign
                    </button>
                    <span className={styles.note}>
                      {assigned[detail.id]
                        ? `Assigned to ${assigned[detail.id]}. They are told which conversations to read.`
                        : "Nobody owns this yet."}
                    </span>
                  </div>
                  {detail.conversationId && (
                    <a
                      className={styles.link}
                      href={`#/conversations/${detail.conversationId}`}
                    >
                      Open the latest conversation
                    </a>
                  )}
                </div>
              ) : (
                <div className={styles.actions}>
                  <a
                    className={styles.secondary}
                    href={
                      detail.conversationId
                        ? `#/conversations/${detail.conversationId}`
                        : "#/conversations"
                    }
                  >
                    See the conversations
                  </a>
                  <button
                    type="button"
                    className={styles.secondary}
                    aria-pressed={!!flagged[detail.id]}
                    onClick={() =>
                      setFlagged({
                        ...flagged,
                        [detail.id]: !flagged[detail.id],
                      })
                    }
                  >
                    {flagged[detail.id]
                      ? "Flagged as outdated"
                      : "Flag as outdated"}
                  </button>
                </div>
              )}

              <div className={styles.links}>
                <span className={styles.linksTitle}>
                  Used in the same conversations as
                </span>
                {neighbours(detail.id).map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={styles.linkRow}
                    onClick={() => {
                      setSelected(id);
                      setDraftAssignee(null);
                    }}
                  >
                    <span>{byId[id].title}</span>
                    {chip(byId[id])}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <h2 id="kb-detail-title" className={styles.h2}>
                Pick an article
              </h2>
              <span className={styles.what}>
                Start with the missing ones: each was searched by the agent,
                found nothing, and sent the customer to a person.
              </span>
            </>
          )}
        </aside>
      </div>

      <p className={styles.footnote}>
        The article editor itself is not part of this prototype: it is about
        supervising the agent.
      </p>
    </>
  );
}
