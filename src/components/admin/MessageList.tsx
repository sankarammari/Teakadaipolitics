"use client";

import { Archive, Inbox, Mail, MailOpen, Reply, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { deleteMessage, setMessageStatus } from "@/app/admin/actions";

type Status = "new" | "read" | "archived";
interface Message {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: Status;
  createdAt: string;
}

const btn = "inline-flex items-center gap-1.5 rounded-full border border-rule px-3 py-1 text-sm font-semibold hover:border-ink disabled:opacity-50";

export function MessageList({ messages, canDelete }: { messages: Message[]; canDelete: boolean }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      const res = await fn();
      setError(res.ok ? null : (res.error ?? "பிழை"));
    });

  const open = (m: Message) => {
    setOpenId(openId === m.id ? null : m.id);
    if (m.status === "new") run(() => setMessageStatus(m.id, "read"));
  };

  if (!messages.length) {
    return (
      <p className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-rule p-10 text-center text-ink-soft">
        <Inbox className="size-8" aria-hidden /> இங்கே செய்திகள் இல்லை.
      </p>
    );
  }

  return (
    <div>
      {error && (
        <p role="alert" className="mb-3 text-sm font-semibold text-opinion">
          {error}
        </p>
      )}
      <ul className="divide-y divide-rule overflow-hidden rounded-2xl border border-rule bg-card">
        {messages.map((m) => {
          const isOpen = openId === m.id;
          return (
            <li key={m.id}>
              <button type="button" onClick={() => open(m)} aria-expanded={isOpen} className="flex w-full items-start gap-3 px-4 py-3.5 text-left hover:bg-paper-deep/60">
                {m.status === "new" ? <Mail className="mt-0.5 size-4 shrink-0 text-tea" aria-label="புதியது" /> : <MailOpen className="mt-0.5 size-4 shrink-0 text-ink-soft" aria-hidden />}
                <span className="min-w-0 flex-1">
                  <span className={`block truncate ${m.status === "new" ? "font-bold" : "font-semibold"}`}>{m.subject}</span>
                  <span className="block truncate text-sm text-ink-soft">
                    {m.name} · {m.email}
                  </span>
                </span>
                <time dateTime={m.createdAt} className="shrink-0 text-xs text-ink-soft">
                  {new Date(m.createdAt).toLocaleString("ta-IN", { dateStyle: "medium", timeStyle: "short" })}
                </time>
              </button>
              {isOpen && (
                <div className="border-t border-rule bg-paper/60 px-4 py-4 sm:pl-11">
                  <p className="whitespace-pre-wrap break-words leading-relaxed">{m.message}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`} className={`${btn} border-ink`}>
                      <Reply className="size-4" aria-hidden /> பதில் அனுப்பு
                    </a>
                    {m.status !== "new" && (
                      <button type="button" disabled={pending} onClick={() => run(() => setMessageStatus(m.id, "new"))} className={btn}>
                        <Mail className="size-4" aria-hidden /> படிக்காததாகக் குறி
                      </button>
                    )}
                    {m.status !== "archived" ? (
                      <button type="button" disabled={pending} onClick={() => run(() => setMessageStatus(m.id, "archived"))} className={btn}>
                        <Archive className="size-4" aria-hidden /> காப்பகத்துக்கு
                      </button>
                    ) : (
                      <button type="button" disabled={pending} onClick={() => run(() => setMessageStatus(m.id, "read"))} className={btn}>
                        <Inbox className="size-4" aria-hidden /> Inbox-க்குத் திருப்பு
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => confirm("இந்தச் செய்தியை நிரந்தரமாக நீக்கவா?") && run(() => deleteMessage(m.id))}
                        className={`${btn} text-opinion hover:border-opinion`}
                      >
                        <Trash2 className="size-4" aria-hidden /> நீக்கு
                      </button>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
