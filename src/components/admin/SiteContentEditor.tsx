"use client";

import { useState } from "react";
import {
  SITE_LINK_GROUPS,
  SITE_LINK_GROUP_LABELS,
  SITE_SETTING_KEYS,
  SITE_SETTING_META,
  type SiteLinkGroup,
  type SiteLinkItem,
  type SiteSettingKey,
} from "@/lib/site-config";
// Type-only import: erased at build time, so the server-only loader never reaches the client bundle.
import type { SiteContent } from "@/lib/site";

/**
 * Admin editor for storefront copy. Holds the whole content object in state and
 * saves it in one PUT, so the header, footer and promo bar always change together.
 */

type Row = Omit<SiteLinkItem, "id" | "sortOrder"> & { key: string };

let rowSeq = 0;
const nextKey = () => `row-${++rowSeq}`;

function toRows(content: SiteContent): Record<SiteLinkGroup, Row[]> {
  const out = {} as Record<SiteLinkGroup, Row[]>;
  for (const g of SITE_LINK_GROUPS) {
    out[g] = content.links[g].map((l) => ({
      key: nextKey(),
      group: l.group,
      label: l.label,
      href: l.href,
      isActive: l.isActive,
    }));
  }
  return out;
}

export default function SiteContentEditor({
  initial,
  readOnly,
}: {
  initial: SiteContent;
  readOnly: boolean;
}) {
  const [settings, setSettings] = useState<Record<SiteSettingKey, string>>(initial.settings);
  const [rows, setRows] = useState<Record<SiteLinkGroup, Row[]>>(() => toRows(initial));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const setSetting = (key: SiteSettingKey, value: string) =>
    setSettings((prev) => ({ ...prev, [key]: value }));

  const updateRow = (group: SiteLinkGroup, key: string, patch: Partial<Row>) =>
    setRows((prev) => ({
      ...prev,
      [group]: prev[group].map((r) => (r.key === key ? { ...r, ...patch } : r)),
    }));

  const addRow = (group: SiteLinkGroup) =>
    setRows((prev) => ({
      ...prev,
      [group]: [...prev[group], { key: nextKey(), group, label: "", href: "/", isActive: true }],
    }));

  const removeRow = (group: SiteLinkGroup, key: string) =>
    setRows((prev) => ({ ...prev, [group]: prev[group].filter((r) => r.key !== key) }));

  const moveRow = (group: SiteLinkGroup, index: number, delta: -1 | 1) =>
    setRows((prev) => {
      const list = [...prev[group]];
      const target = index + delta;
      if (target < 0 || target >= list.length) return prev;
      [list[index], list[target]] = [list[target], list[index]];
      return { ...prev, [group]: list };
    });

  const save = async () => {
    setSaving(true);
    setMessage(null);
    const links = SITE_LINK_GROUPS.flatMap((g) =>
      rows[g].map((r) => ({ group: g, label: r.label, href: r.href, isActive: r.isActive })),
    );
    try {
      const res = await fetch("/api/admin/site", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings, links }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail =
          typeof data.error === "string"
            ? data.error
            : "Some fields are invalid. Check the highlighted values and try again.";
        setMessage({ tone: "error", text: detail });
      } else {
        setMessage({ tone: "ok", text: "Saved. The storefront shows the new content now." });
      }
    } catch {
      setMessage({ tone: "error", text: "Could not reach the server. Your changes are still here; try again." });
    } finally {
      setSaving(false);
    }
  };

  const settingGroups = Array.from(new Set(SITE_SETTING_KEYS.map((k) => SITE_SETTING_META[k].group)));

  return (
    <form
      className="portal-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!readOnly) save();
      }}
    >
      {settingGroups.map((group) => (
        <section className="portal-panel" key={group} aria-labelledby={`grp-${group}`}>
          <div className="portal-panel__head">
            <h2 className="portal-panel__title" id={`grp-${group}`}>
              {group}
            </h2>
          </div>
          {SITE_SETTING_KEYS.filter((k) => SITE_SETTING_META[k].group === group).map((key) => {
            const meta = SITE_SETTING_META[key];
            const id = `setting-${key}`;
            return (
              <div className="portal-form__field" key={key}>
                <label className="portal-form__label" htmlFor={id}>
                  {meta.label}
                </label>
                {meta.kind === "long" ? (
                  <textarea
                    id={id}
                    className="portal-form__input"
                    rows={3}
                    maxLength={meta.max}
                    value={settings[key]}
                    onChange={(e) => setSetting(key, e.target.value)}
                    disabled={readOnly}
                  />
                ) : (
                  <input
                    id={id}
                    className="portal-form__input"
                    type={meta.kind === "url" ? "url" : "text"}
                    maxLength={meta.max}
                    value={settings[key]}
                    onChange={(e) => setSetting(key, e.target.value)}
                    disabled={readOnly}
                    placeholder={meta.kind === "url" ? "https://" : undefined}
                  />
                )}
              </div>
            );
          })}
        </section>
      ))}

      {SITE_LINK_GROUPS.map((group) => (
        <section className="portal-panel" key={group} aria-labelledby={`links-${group}`}>
          <div className="portal-panel__head">
            <h2 className="portal-panel__title" id={`links-${group}`}>
              {SITE_LINK_GROUP_LABELS[group]}
            </h2>
          </div>

          {rows[group].length === 0 && <p className="portal-panel__empty">No links in this group.</p>}

          {rows[group].map((row, index) => (
            <div className="portal-form__row" key={row.key}>
              <div className="portal-form__field">
                <label className="portal-form__label" htmlFor={`${row.key}-label`}>
                  Label
                </label>
                <input
                  id={`${row.key}-label`}
                  className="portal-form__input"
                  maxLength={80}
                  value={row.label}
                  onChange={(e) => updateRow(group, row.key, { label: e.target.value })}
                  disabled={readOnly}
                />
              </div>
              <div className="portal-form__field">
                <label className="portal-form__label" htmlFor={`${row.key}-href`}>
                  Link (path or https://)
                </label>
                <input
                  id={`${row.key}-href`}
                  className="portal-form__input"
                  maxLength={191}
                  value={row.href}
                  onChange={(e) => updateRow(group, row.key, { href: e.target.value })}
                  disabled={readOnly}
                />
              </div>
              <div className="portal-form__field">
                <label className="portal-form__label">
                  <input
                    type="checkbox"
                    checked={row.isActive}
                    onChange={(e) => updateRow(group, row.key, { isActive: e.target.checked })}
                    disabled={readOnly}
                  />{" "}
                  Show on site
                </label>
              </div>
              <div className="portal-form__actions">
                <button type="button" className="btn btn--outline" onClick={() => moveRow(group, index, -1)} disabled={readOnly || index === 0}>
                  Up
                </button>
                <button
                  type="button"
                  className="btn btn--outline"
                  onClick={() => moveRow(group, index, 1)}
                  disabled={readOnly || index === rows[group].length - 1}
                >
                  Down
                </button>
                <button type="button" className="btn btn--outline" onClick={() => removeRow(group, row.key)} disabled={readOnly}>
                  Remove
                </button>
              </div>
            </div>
          ))}

          <div className="portal-form__actions">
            <button type="button" className="btn btn--outline" onClick={() => addRow(group)} disabled={readOnly}>
              Add link
            </button>
          </div>
        </section>
      ))}

      <div className="portal-form__actions">
        {message && (
          <p className={message.tone === "error" ? "portal-form__error" : "portal-form__hint"} role="status">
            {message.text}
          </p>
        )}
        <button type="submit" className="btn btn--primary" disabled={readOnly || saving}>
          {saving ? "Saving…" : "Save all content"}
        </button>
      </div>
    </form>
  );
}
