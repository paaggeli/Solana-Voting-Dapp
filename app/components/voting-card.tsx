"use client"; // This file runs in the browser, not on the server

// React core hooks
import { useState, useCallback } from "react";

// Solana React hooks for wallet connection and sending transactions
import {
  useWalletConnection,   // gives us wallet info and connection status
  useSendTransaction,    // gives us the send function for transactions
} from "@solana/react-hooks";

// Converts a wallet account into a proper TransactionSigner
// that can sign transactions using the wallet browser extension
import { useWalletAccountTransactionSendingSigner } from "@solana/react";

// TypeScript type only — no runtime code added
// Describes the shape of a connected wallet account
import type { UiWalletAccount } from "@wallet-standard/react";

// Codama generated instruction builders for our voting program
// These handle discriminators, serialization, and PDA derivation automatically
import {
  getInitializePollInstructionAsync,
  getInitializeCandidateInstructionAsync,
  getVoteInstructionAsync,
} from "../generated/voting";

// ===================================================
// INNER COMPONENT
// Only renders when wallet is connected, so
// wallet.account is guaranteed to exist here.
// This lets us safely call hooks that require
// a real wallet account.
// ===================================================
function VotingForm({ account }: { account: UiWalletAccount }) {
  // send     → function to submit a transaction to Solana
  // isSending → true while a transaction is being confirmed
  const { send, isSending } = useSendTransaction();

  // Convert the wallet account into a TransactionSigner
  // A TransactionSigner can sign transactions using the
  // wallet's private key through the browser extension.
  // "solana:devnet" tells it which network to sign for.
  const signer = useWalletAccountTransactionSendingSigner(
    account,
    "solana:devnet"
  );

  // ===================================================
  // STATE — one variable per form field
  // useState("") creates a reactive variable with "" as
  // initial value. When it changes, React re-renders.
  // Pattern: const [value, setValue] = useState(initial)
  // ===================================================

  // Create Poll form fields
  const [pollId, setPollId] = useState("");
  const [description, setDescription] = useState("");
  const [pollStart, setPollStart] = useState("");
  const [pollEnd, setPollEnd] = useState("");

  // Add Candidate form fields
  const [candidatePollId, setCandidatePollId] = useState("");
  const [candidateName, setCandidateName] = useState("");

  // Cast Vote form fields
  const [votePollId, setVotePollId] = useState("");
  const [voteCandidate, setVoteCandidate] = useState("");

  // Shared status message shown at the bottom of the UI
  const [txStatus, setTxStatus] = useState<string | null>(null);

  // ===================================================
  // HANDLER — Create Poll
  // useCallback wraps the function to prevent it from
  // being recreated on every render. The array at the
  // end lists dependencies — the function only recreates
  // when one of those values changes.
  // ===================================================
  const handleCreatePoll = useCallback(async () => {
    // Guard — exit early if any required field is missing
    if (!pollId || !description || !pollStart || !pollEnd) return;

    try {
      setTxStatus("Building transaction...");

      // Build the instruction using Codama generated function.
      // The Async version automatically derives the poll PDA
      // from pollId — we don't need to do it manually.
      const instruction = await getInitializePollInstructionAsync({
        signer,
        pollId: BigInt(pollId), // convert string input to BigInt (u64 in Rust)
        description,
        // Convert datetime-local string to Unix timestamp in seconds:
        // new Date(pollStart).getTime() → milliseconds since 1970
        // / 1000 → convert to seconds
        // Math.floor() → remove decimals
        // BigInt() → convert to BigInt for u64
        pollStart: BigInt(Math.floor(new Date(pollStart).getTime() / 1000)),
        pollEnd: BigInt(Math.floor(new Date(pollEnd).getTime() / 1000)),
      });

      setTxStatus("Awaiting signature...");

      // Send the transaction to Solana devnet.
      // This triggers the wallet extension to ask the user to approve.
      const signature = await send({ instructions: [instruction] });

      // signature?.slice(0, 20) shows just the first 20 chars
      // of the transaction signature for display purposes
      setTxStatus(`Poll created! Signature: ${signature?.slice(0, 20)}...`);

      // Reset form fields after success
      setPollId("");
      setDescription("");
      setPollStart("");
      setPollEnd("");
    } catch (err) {
      console.error("Create poll failed:", err);
      // err instanceof Error checks if it's a proper Error object
      // before trying to access .message
      setTxStatus(
        `Error: ${err instanceof Error ? err.message : "Unknown error"}`
      );
    }
  // Dependencies — useCallback recreates this function
  // only when one of these values changes
  }, [signer, pollId, description, pollStart, pollEnd, send]);

  // ===================================================
  // HANDLER — Add Candidate
  // Same pattern as handleCreatePoll.
  // Codama's async function automatically derives both
  // the poll PDA and candidate PDA from pollId + candidateName.
  // ===================================================
  const handleAddCandidate = useCallback(async () => {
    if (!candidatePollId || !candidateName) return;

    try {
      setTxStatus("Building transaction...");

      const instruction = await getInitializeCandidateInstructionAsync({
        signer,
        pollId: BigInt(candidatePollId),
        candidateName,
      });

      setTxStatus("Awaiting signature...");
      const signature = await send({ instructions: [instruction] });
      setTxStatus(`Candidate added! Signature: ${signature?.slice(0, 20)}...`);

      setCandidatePollId("");
      setCandidateName("");
    } catch (err) {
      console.error("Add candidate failed:", err);
      setTxStatus(
        `Error: ${err instanceof Error ? err.message : "Unknown error"}`
      );
    }
  }, [signer, candidatePollId, candidateName, send]);

  // ===================================================
  // HANDLER — Cast Vote
  // Same pattern. Codama derives both PDAs automatically.
  // ===================================================
  const handleVote = useCallback(async () => {
    if (!votePollId || !voteCandidate) return;

    try {
      setTxStatus("Building transaction...");

      const instruction = await getVoteInstructionAsync({
        signer,
        pollId: BigInt(votePollId),
        candidateName: voteCandidate,
      });

      setTxStatus("Awaiting signature...");
      const signature = await send({ instructions: [instruction] });
      setTxStatus(`Vote cast! Signature: ${signature?.slice(0, 20)}...`);

      setVotePollId("");
      setVoteCandidate("");
    } catch (err) {
      console.error("Vote failed:", err);
      setTxStatus(
        `Error: ${err instanceof Error ? err.message : "Unknown error"}`
      );
    }
  }, [signer, votePollId, voteCandidate, send]);

  // ===================================================
  // JSX — the UI
  // JSX is HTML-like syntax that React compiles to
  // JavaScript. {} lets you embed JavaScript expressions.
  // ===================================================
  return (
    <div className="w-full max-w-3xl space-y-6">

      {/* ---- Create Poll Section ---- */}
      <section className="space-y-4 rounded-2xl border border-border-low bg-card p-6 shadow-[0_20px_80px_-50px_rgba(0,0,0,0.35)]">
        <div className="space-y-1">
          <p className="text-lg font-semibold">Create Poll</p>
          <p className="text-sm text-muted">
            Initialize a new on-chain poll with a unique ID.
          </p>
        </div>
        <div className="space-y-3">
          {/*
            Controlled input — value is always driven by state.
            value={pollId}              → display current state
            onChange={e => setPollId()} → update state when user types
            disabled={isSending}        → lock input while tx is pending
          */}
          <input
            type="number"
            placeholder="Poll ID (unique number)"
            value={pollId}
            onChange={(e) => setPollId(e.target.value)}
            disabled={isSending}
            className="w-full rounded-lg border border-border-low bg-card px-4 py-2.5 text-sm outline-none transition placeholder:text-muted focus:border-foreground/30 disabled:opacity-60"
          />
          <input
            type="text"
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={isSending}
            className="w-full rounded-lg border border-border-low bg-card px-4 py-2.5 text-sm outline-none transition placeholder:text-muted focus:border-foreground/30 disabled:opacity-60"
          />
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-muted">Start date</label>
              {/* datetime-local gives a date+time picker in the browser */}
              <input
                type="datetime-local"
                value={pollStart}
                onChange={(e) => setPollStart(e.target.value)}
                disabled={isSending}
                className="w-full rounded-lg border border-border-low bg-card px-4 py-2.5 text-sm outline-none transition focus:border-foreground/30 disabled:opacity-60"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted">End date</label>
              <input
                type="datetime-local"
                value={pollEnd}
                onChange={(e) => setPollEnd(e.target.value)}
                disabled={isSending}
                className="w-full rounded-lg border border-border-low bg-card px-4 py-2.5 text-sm outline-none transition focus:border-foreground/30 disabled:opacity-60"
              />
            </div>
          </div>
          {/*
            Button is disabled when:
            - isSending → transaction is pending
            - any required field is empty
            Text changes based on isSending state using ternary operator:
            condition ? value_if_true : value_if_false
          */}
          <button
            onClick={handleCreatePoll}
            disabled={isSending || !pollId || !description || !pollStart || !pollEnd}
            className="w-full rounded-lg bg-foreground px-5 py-2.5 text-sm font-medium text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isSending ? "Confirming..." : "Create Poll"}
          </button>
        </div>
      </section>

      {/* ---- Add Candidate Section ---- */}
      <section className="space-y-4 rounded-2xl border border-border-low bg-card p-6 shadow-[0_20px_80px_-50px_rgba(0,0,0,0.35)]">
        <div className="space-y-1">
          <p className="text-lg font-semibold">Add Candidate</p>
          <p className="text-sm text-muted">
            Add a candidate to an existing poll.
          </p>
        </div>
        <div className="space-y-3">
          <input
            type="number"
            placeholder="Poll ID"
            value={candidatePollId}
            onChange={(e) => setCandidatePollId(e.target.value)}
            disabled={isSending}
            className="w-full rounded-lg border border-border-low bg-card px-4 py-2.5 text-sm outline-none transition placeholder:text-muted focus:border-foreground/30 disabled:opacity-60"
          />
          <input
            type="text"
            placeholder="Candidate name"
            value={candidateName}
            onChange={(e) => setCandidateName(e.target.value)}
            disabled={isSending}
            className="w-full rounded-lg border border-border-low bg-card px-4 py-2.5 text-sm outline-none transition placeholder:text-muted focus:border-foreground/30 disabled:opacity-60"
          />
          <button
            onClick={handleAddCandidate}
            disabled={isSending || !candidatePollId || !candidateName}
            className="w-full rounded-lg bg-foreground px-5 py-2.5 text-sm font-medium text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isSending ? "Confirming..." : "Add Candidate"}
          </button>
        </div>
      </section>

      {/* ---- Cast Vote Section ---- */}
      <section className="space-y-4 rounded-2xl border border-border-low bg-card p-6 shadow-[0_20px_80px_-50px_rgba(0,0,0,0.35)]">
        <div className="space-y-1">
          <p className="text-lg font-semibold">Cast Vote</p>
          <p className="text-sm text-muted">
            Vote for a candidate in an existing poll.
          </p>
        </div>
        <div className="space-y-3">
          <input
            type="number"
            placeholder="Poll ID"
            value={votePollId}
            onChange={(e) => setVotePollId(e.target.value)}
            disabled={isSending}
            className="w-full rounded-lg border border-border-low bg-card px-4 py-2.5 text-sm outline-none transition placeholder:text-muted focus:border-foreground/30 disabled:opacity-60"
          />
          <input
            type="text"
            placeholder="Candidate name"
            value={voteCandidate}
            onChange={(e) => setVoteCandidate(e.target.value)}
            disabled={isSending}
            className="w-full rounded-lg border border-border-low bg-card px-4 py-2.5 text-sm outline-none transition placeholder:text-muted focus:border-foreground/30 disabled:opacity-60"
          />
          <button
            onClick={handleVote}
            disabled={isSending || !votePollId || !voteCandidate}
            className="w-full rounded-lg bg-foreground px-5 py-2.5 text-sm font-medium text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isSending ? "Confirming..." : "Cast Vote"}
          </button>
        </div>
      </section>

      {/*
        Transaction status message.
        Only renders when txStatus is not null.
        {txStatus && <div>...} means:
        "if txStatus is truthy, render this div"
      */}
      {txStatus && (
        <div className="rounded-lg border border-border-low bg-cream/50 px-4 py-3 text-sm">
          {txStatus}
        </div>
      )}
    </div>
  );
}

// ===================================================
// OUTER COMPONENT
// Handles connected vs disconnected state.
// Exported because page.tsx imports it.
// VotingForm is not exported because only VotingCard uses it.
// ===================================================
export function VotingCard() {
  // wallet  → the connected wallet object (null if not connected)
  // status  → "connected" | "connecting" | "disconnected"
  const { wallet, status } = useWalletConnection();

  // Show not-connected UI if wallet is missing
  if (status !== "connected" || !wallet) {
    return (
      <section className="w-full max-w-3xl space-y-4 rounded-2xl border border-border-low bg-card p-6 shadow-[0_20px_80px_-50px_rgba(0,0,0,0.35)]">
        <div className="space-y-1">
          <p className="text-lg font-semibold">Voting Program</p>
          <p className="text-sm text-muted">
            Connect your wallet to create polls and vote.
          </p>
        </div>
        <div className="rounded-lg bg-cream/50 p-4 text-center text-sm text-muted">
          Wallet not connected
        </div>
      </section>
    );
  }

  // At this point wallet is guaranteed to exist.
  // Pass wallet.account to VotingForm.
  // "as unknown as UiWalletAccount" is a TypeScript type cast —
  // forces the type to match even though two packages define
  // slightly different but compatible wallet account shapes.
  // "as unknown" is needed as an intermediate step because
  // TypeScript won't allow casting directly between incompatible types.
  return <VotingForm account={wallet.account as unknown as UiWalletAccount} />;
}