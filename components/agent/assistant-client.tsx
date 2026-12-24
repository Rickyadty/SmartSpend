"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Send,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import type { AgentAction } from "@/types/database";
import type { AgentStepLog } from "@/server/agent/tools";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  FadeIn,
  SOFT_EASE,
  SOFT_SPRING,
  StaggerItem,
  StaggerList,
} from "@/components/ui/motion";
import { ProposalCard } from "@/components/agent/proposal-card";

const EXAMPLE_PROMPTS = [
  "Analisis pengeluaran saya bulan ini dan buatkan rencana anggaran bulan depan agar saya bisa menabung.",
  "Evaluasi pemakaian budget kategori saya bulan ini.",
  "Hitung berapa kapasitas tabungan saya bulan ini.",
] as const;

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  steps?: AgentStepLog[];
  proposals?: AgentAction[];
  isUnavailable?: boolean;
}

export interface AssistantClientProps {
  initialPendingActions: AgentAction[];
  initialPrompt?: string;
}

export function AssistantClient({
  initialPendingActions,
  initialPrompt = "",
}: AssistantClientProps) {
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [pendingActions, setPendingActions] = React.useState<AgentAction[]>(
    initialPendingActions
  );
  const [instruction, setInstruction] = React.useState<string>(initialPrompt);
  const [isSending, setIsSending] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLTextAreaElement | null>(null);

  const handleActionUpdated = (updated: AgentAction) => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.proposals
          ? {
              ...msg,
              proposals: msg.proposals.map((p) =>
                p.id === updated.id ? updated : p
              ),
            }
          : msg
      )
    );
    setPendingActions((prev) => {
      const exists = prev.some((p) => p.id === updated.id);
      if (!exists) {
        return updated.status === "pending" ? [updated, ...prev] : prev;
      }
      return prev
        .map((p) => (p.id === updated.id ? updated : p))
        .filter((p) => p.status === "pending");
    });
  };

  const handleRequestRevision = (action: AgentAction) => {
    const periodText =
      action.payload.period_start && action.payload.period_end
        ? `${action.payload.period_start} s.d. ${action.payload.period_end}`
        : "periode terkait";
    setInstruction(
      `Tolong revisi proposal budget untuk periode ${periodText}. Sesuaikan kembali batas kategori agar lebih realistis.`
    );
    inputRef.current?.focus();
  };

  const sendInstruction = async (text: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 2) {
      setFormError("Tulis instruksi minimal 2 karakter.");
      return;
    }

    setFormError(null);
    setIsSending(true);
    const userMsgId = `u-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", content: trimmed },
    ]);
    setInstruction("");

    try {
      const response = await fetch("/api/agent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instruction: trimmed }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        response?: string;
        steps?: AgentStepLog[];
        proposals?: AgentAction[];
        error?: string;
        code?: string;
      };

      if (!response.ok) {
        const isUnavailable =
          response.status === 503 || data.code === "AI_UNAVAILABLE";
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content:
              data.error ??
              "AI sedang tidak tersedia. Pencatatan dan budget tetap bisa dipakai.",
            isUnavailable,
          },
        ]);
        return;
      }

      const newProposals = data.proposals ?? [];
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.response ?? "Analisis selesai.",
          steps: data.steps ?? [],
          proposals: newProposals,
        },
      ]);

      if (newProposals.length > 0) {
        setPendingActions((prev) => [
          ...newProposals.filter((p) => p.status === "pending"),
          ...prev,
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content:
            "AI sedang tidak tersedia. Pencatatan dan budget tetap bisa dipakai.",
          isUnavailable: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending) {
      return;
    }
    void sendInstruction(instruction);
  };

  return (
    <div className="space-y-6">
      <FadeIn y={10}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-[28px] font-bold leading-tight text-[var(--text)]">
              SmartSpend AI
            </h1>
            <p className="mt-1 text-[16px] text-[var(--text-muted)]">
              Minta analisis pengeluaran atau susun proposal budget. Perubahan
              budget hanya diterapkan setelah Anda menekan tombol Setujui.
            </p>
          </div>
          <motion.div
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            transition={SOFT_SPRING}
          >
            <Link
              href="/approvals"
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              Persetujuan ({pendingActions.length})
            </Link>
          </motion.div>
        </div>
      </FadeIn>

      {/* Contoh instruksi */}
      <FadeIn delay={0.08} y={12}>
        <Card>
          <CardHeader className="mb-2">
            <CardTitle className="text-[16px]">Contoh Instruksi</CardTitle>
            <CardDescription>
              Pilih salah satu contoh atau ketik pertanyaan Anda sendiri di bawah.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2.5">
            {EXAMPLE_PROMPTS.map((prompt) => (
              <motion.button
                key={prompt}
                type="button"
                whileHover={isSending ? undefined : { y: -1 }}
                whileTap={isSending ? undefined : { scale: 0.98 }}
                transition={SOFT_SPRING}
                disabled={isSending}
                onClick={() => {
                  setInstruction(prompt);
                  inputRef.current?.focus();
                }}
                className="neu-raised-sm rounded-[12px] border border-[var(--border)] px-3.5 py-2.5 text-left text-[14px] font-medium text-[var(--text)] hover:bg-[#d8dbe8] disabled:opacity-60"
              >
                {prompt}
              </motion.button>
            ))}
          </CardContent>
        </Card>
      </FadeIn>

      {/* Percakapan */}
      <div
        className="space-y-4"
        aria-live="polite"
        aria-label="Balasan SmartSpend AI"
      >
        {messages.map((msg) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: SOFT_EASE }}
            className={
              msg.role === "user" ? "flex justify-end" : "space-y-4"
            }
          >
            {msg.role === "user" ? (
              <div className="max-w-2xl rounded-[16px] bg-[var(--text)] px-4 py-3 text-[15px] text-white">
                {msg.content}
              </div>
            ) : msg.isUnavailable ? (
              <Card className="border border-[var(--warning)] bg-[#f2e5ce]">
                <CardContent className="space-y-3 py-1">
                  <div className="flex items-start gap-2.5 text-[var(--warning)]">
                    <AlertTriangle
                      className="mt-0.5 h-5 w-5 shrink-0"
                      aria-hidden="true"
                    />
                    <p className="font-semibold">{msg.content}</p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <motion.div
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.97 }}
                      transition={SOFT_SPRING}
                    >
                      <Link
                        href="/transactions"
                        className={buttonVariants({ variant: "secondary", size: "sm" })}
                      >
                        Buka Transaksi
                      </Link>
                    </motion.div>
                    <motion.div
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.97 }}
                      transition={SOFT_SPRING}
                    >
                      <Link
                        href="/budgets"
                        className={buttonVariants({ variant: "secondary", size: "sm" })}
                      >
                        Buka Budget
                      </Link>
                    </motion.div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                <Card>
                  <CardContent className="space-y-3">
                    {msg.steps && msg.steps.length > 0 && (
                      <div className="neu-inset rounded-[12px] p-3">
                        <p className="mb-2 text-[13px] font-bold text-[var(--text)]">
                          Langkah Agent
                        </p>
                        <ol className="space-y-1.5 text-[14px]">
                          {msg.steps.map((step, idx) => (
                            <motion.li
                              key={`${step.tool}-${idx}`}
                              initial={{ opacity: 0, x: -6 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{
                                duration: 0.24,
                                delay: Math.min(idx * 0.05, 0.25),
                                ease: SOFT_EASE,
                              }}
                              className="flex flex-wrap items-center gap-2"
                            >
                              {step.status === "completed" ? (
                                <CheckCircle2
                                  className="h-4 w-4 shrink-0 text-[var(--success)]"
                                  aria-hidden="true"
                                />
                              ) : step.status === "blocked" ? (
                                <ShieldAlert
                                  className="h-4 w-4 shrink-0 text-[var(--warning)]"
                                  aria-hidden="true"
                                />
                              ) : (
                                <XCircle
                                  className="h-4 w-4 shrink-0 text-[var(--danger)]"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="font-semibold text-[var(--text)]">
                                {step.label}
                              </span>
                              {step.detail && (
                                <span className="text-[var(--text-muted)]">
                                  ({step.detail})
                                </span>
                              )}
                            </motion.li>
                          ))}
                        </ol>
                      </div>
                    )}
                    <div className="whitespace-pre-wrap text-[15px] leading-relaxed text-[var(--text)]">
                      {msg.content}
                    </div>
                  </CardContent>
                </Card>

                {msg.proposals &&
                  msg.proposals.map((proposal) => (
                    <ProposalCard
                      key={proposal.id}
                      action={proposal}
                      onActionUpdated={handleActionUpdated}
                      onRequestRevision={handleRequestRevision}
                    />
                  ))}
              </div>
            )}
          </motion.div>
        ))}

        <AnimatePresence>
          {isSending && (
            <motion.div
              key="agent-processing"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: SOFT_EASE }}
            >
              <Card aria-busy="true">
                <CardContent className="flex flex-col gap-2 py-2 text-[14px] text-[var(--text)]">
                  <div className="flex items-center gap-2.5 font-semibold">
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    SmartSpend AI sedang memproses...
                  </div>
                  <p className="text-[var(--text-muted)]">
                    Mengambil transaksi → Menganalisis kategori → Menyusun proposal
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Form instruksi */}
      <FadeIn delay={0.14} y={12}>
        <Card>
          <form onSubmit={handleSubmit} noValidate className="space-y-3">
            <Label htmlFor="agent-instruction">Instruksi untuk SmartSpend AI</Label>
            <textarea
              ref={inputRef}
              id="agent-instruction"
              rows={3}
              maxLength={1000}
              value={instruction}
              onChange={(event) => {
                setInstruction(event.target.value);
                if (formError) {
                  setFormError(null);
                }
              }}
              placeholder="Contoh: Analisis pengeluaran saya bulan ini dan buatkan rencana anggaran bulan depan."
              className="neu-input w-full resize-y px-3.5 py-2.5 text-[16px] placeholder:text-[var(--text-muted)] disabled:opacity-60"
              disabled={isSending}
              aria-invalid={Boolean(formError)}
              aria-describedby={formError ? "agent-instruction-error" : undefined}
            />
            <AnimatePresence>
              {formError && (
                <motion.p
                  key="agent-instruction-error"
                  id="agent-instruction-error"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: SOFT_EASE }}
                  className="text-[14px] font-medium text-[var(--danger)]"
                >
                  {formError}
                </motion.p>
              )}
            </AnimatePresence>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[13px] text-[var(--text-muted)]">
                Persetujuan perubahan budget selalu melalui tombol pada kartu
                proposal, bukan teks chat.
              </span>
              <motion.div
                whileHover={isSending ? undefined : { y: -1 }}
                whileTap={isSending ? undefined : { scale: 0.97 }}
                transition={SOFT_SPRING}
              >
                <Button type="submit" disabled={isSending}>
                  {isSending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Mengirim...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      Kirim Instruksi
                    </>
                  )}
                </Button>
              </motion.div>
            </div>
          </form>
        </Card>
      </FadeIn>

      {/* Ringkasan proposal pending yang sudah ada */}
      <AnimatePresence>
        {pendingActions.length > 0 && messages.length === 0 && (
          <motion.section
            key="pending-proposals-section"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: SOFT_EASE }}
            className="space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[20px] font-bold text-[var(--text)]">
                Proposal Menunggu Persetujuan
              </h2>
              <Badge variant="pending">{pendingActions.length} menunggu</Badge>
            </div>
            <StaggerList
              className="space-y-3"
              delayChildren={0.04}
              staggerChildren={0.07}
            >
              {pendingActions.slice(0, 2).map((action) => (
                <StaggerItem key={action.id}>
                  <ProposalCard
                    action={action}
                    onActionUpdated={handleActionUpdated}
                    onRequestRevision={handleRequestRevision}
                  />
                </StaggerItem>
              ))}
            </StaggerList>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
