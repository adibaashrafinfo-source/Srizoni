"use client";

import { useRef, useState } from "react";

/**
 * Product photos: choose files (they upload one after another to POST /api/uploads), see them,
 * make one the main photo, reorder, remove. A link can still be added for a photo hosted elsewhere.
 * The first photo is the main one. The parent keeps the list; this only edits it.
 */

export const MAX_IMAGES = 8;
const MAX_BYTES = 5 * 1024 * 1024;

export default function ImageUploader({
  images,
  onChange,
  error,
}: {
  images: string[];
  onChange: (next: string[]) => void;
  error?: string;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [messages, setMessages] = useState<string[]>([]);
  const [link, setLink] = useState("");
  // The parent's list can change while files are uploading, so uploads append through the latest value.
  const latest = useRef(images);
  latest.current = images;

  function add(url: string) {
    if (latest.current.length >= MAX_IMAGES || latest.current.includes(url)) return;
    latest.current = [...latest.current, url];
    onChange(latest.current);
  }

  async function onFiles(list: FileList | null) {
    const files = Array.from(list ?? []);
    if (fileInput.current) fileInput.current.value = "";
    if (files.length === 0) return;
    const problems: string[] = [];
    const room = MAX_IMAGES - latest.current.length;
    if (files.length > room) problems.push(`Only ${MAX_IMAGES} photos fit. ${files.length - room} not added.`);
    setMessages([]);
    for (const file of files.slice(0, Math.max(room, 0))) {
      if (file.size > MAX_BYTES) {
        problems.push(`${file.name}: bigger than 5 MB.`);
        continue;
      }
      setUploading((n) => n + 1);
      try {
        const body = new FormData();
        body.append("file", file);
        const res = await fetch("/api/uploads", { method: "POST", body });
        const data = await res.json().catch(() => ({}));
        if (res.ok && typeof data.url === "string") add(data.url);
        else problems.push(`${file.name}: ${typeof data.error === "string" ? data.error : "could not upload."}`);
      } catch {
        problems.push(`${file.name}: network error.`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
    setMessages(problems);
  }

  function move(i: number, to: number) {
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    const [item] = next.splice(i, 1);
    next.splice(to, 0, item);
    onChange(next);
  }

  function addLink() {
    const url = link.trim();
    if (!url) return;
    if (!/^https?:\/\/\S+$/.test(url) && !/^\/[^\s?#]*$/.test(url)) {
      setMessages(["That link is not valid. Use a full https:// link."]);
      return;
    }
    if (url.length > 191) {
      setMessages(["That link is too long (191 characters at most)."]);
      return;
    }
    setMessages([]);
    add(url);
    setLink("");
  }

  const full = images.length >= MAX_IMAGES;

  return (
    <div className="portal-form__field">
      <span className="portal-form__label" id="images-label">
        Photos
      </span>
      {images.length > 0 ? (
        <ul className="image-uploader__list" aria-labelledby="images-label">
          {images.map((url, i) => (
            <li key={url} className="image-uploader__item">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`Photo ${i + 1}`} className="image-uploader__thumb" />
              {i === 0 ? <span className="image-uploader__main">Main photo</span> : null}
              <div className="image-uploader__actions">
                <button type="button" className="btn btn--outline btn--small" onClick={() => move(i, 0)} disabled={i === 0} aria-label={`Make photo ${i + 1} the main photo`}>
                  Main
                </button>
                <button type="button" className="btn btn--outline btn--small" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move photo ${i + 1} earlier`}>
                  ←
                </button>
                <button type="button" className="btn btn--outline btn--small" onClick={() => move(i, i + 1)} disabled={i === images.length - 1} aria-label={`Move photo ${i + 1} later`}>
                  →
                </button>
                <button type="button" className="btn btn--outline btn--small" onClick={() => onChange(images.filter((_, idx) => idx !== i))} aria-label={`Remove photo ${i + 1}`}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="image-uploader__add">
        <input
          ref={fileInput}
          id="image-files"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="image-uploader__file"
          onChange={(e) => void onFiles(e.target.files)}
          disabled={full || uploading > 0}
        />
        <label htmlFor="image-files" className={full || uploading > 0 ? "btn btn--outline is-disabled" : "btn btn--outline"}>
          {uploading > 0 ? `Uploading ${uploading}…` : "Choose photos"}
        </label>
        <span className="portal-form__hint">
          {images.length} of {MAX_IMAGES}. JPEG, PNG or WebP, up to 5 MB each. The first photo is the main one.
        </span>
      </div>

      <details className="image-uploader__link">
        <summary>Add a photo by link instead</summary>
        <div className="image-uploader__linkrow">
          <input
            className="portal-form__input"
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addLink();
              }
            }}
            placeholder="https://example.com/photo.jpg"
            aria-label="Photo link"
            disabled={full}
          />
          <button type="button" className="btn btn--outline" onClick={addLink} disabled={full}>
            Add
          </button>
        </div>
      </details>

      {messages.length > 0 ? (
        <ul className="portal-form__hint is-error image-uploader__problems" role="alert">
          {messages.map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ul>
      ) : null}
      {error ? <p className="portal-form__hint is-error">{error}</p> : null}
    </div>
  );
}
