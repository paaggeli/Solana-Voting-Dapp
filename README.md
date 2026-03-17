# Solana Voting App

A on-chain voting dApp built with Anchor and Next.js. This project was created
while following a Solana development tutorial. The original [tutorial "Solana Developer Bootcamp 2024 - Learn Blockchain and Full Stack Web3 Development - Projects 1-9"](https://www.youtube.com/watch?v=amAq-WHAFs8) used outdated
tooling for testing and the frontend — this version updates both to use current
tools and practices.

## What was updated from the original tutorial

| Area | Tutorial used | This project uses |
|---|---|---|
| Testing | `anchor-bankrun` (deprecated) | `litesvm 0.10.0` |
| Frontend SDK | No Frontend | `@solana/kit` + `@solana/react-hooks` |
| Next.js | v14 | v16 |
| Test runner | TypeScript | Rust native tests |

## What the program does

Users can:
- **Create polls** — initialize an on-chain poll with a description and start/end timestamps
- **Add candidates** — add candidates to an existing poll
- **Vote** — cast a vote for a candidate in a poll

Each poll and candidate is stored in its own PDA (Program Derived Address) on Solana devnet.

## Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS v4 |
| Solana Client | `@solana/client`, `@solana/react-hooks`, `@solana/kit` |
| Program Client | Codama-generated type-safe client |
| Program | Anchor (Rust) |
| Testing | LiteSVM (Rust native tests) |

## Project Structure
```
├── app/
│   ├── components/
│   │   ├── providers.tsx       # Solana client + wallet setup (devnet)
│   │   └── voting-card.tsx     # Main voting UI component
│   ├── generated/voting/       # Codama-generated program client
│   │   ├── accounts/           # Poll and Candidate account types
│   │   ├── instructions/       # initializePoll, initializeCandidate, vote
│   │   ├── programs/           # Program address constant
│   │   └── shared/             # Shared utilities
│   └── page.tsx                # Main page
├── anchor/
│   ├── programs/voting/
│   │   └── src/
│   │       ├── lib.rs          # Anchor program (instructions + accounts)
│   │       └── tests.rs        # LiteSVM tests
│   └── Anchor.toml             # Anchor workspace config
└── codama.json                 # Codama client generation config
```

## Prerequisites

- [Rust](https://rustup.rs/)
- [Solana CLI](https://solana.com/docs/intro/installation)
- [Anchor CLI](https://www.anchor-lang.com/docs/installation)
- Node.js 18+
- A Solana browser wallet extension ([Phantom](https://phantom.app), [Solflare](https://solflare.com) etc.)
- Devnet SOL — get some free at [faucet.solana.com](https://faucet.solana.com)

## Getting Started

### 1. Clone and install dependencies
```bash
git clone <your-repo-url>
cd voting
npm install
```

### 2. Configure Solana CLI for devnet
```bash
solana config set --url devnet
```

### 3. Create a wallet if you don't have one
```bash
solana-keygen new
solana airdrop 2
```

### 4. Build the Anchor program

This generates a new program keypair automatically:
```bash
cd anchor
anchor build
```

### 5. Sync the program ID everywhere

This updates `declare_id!` in `lib.rs` and the address in `Anchor.toml` automatically:
```bash
anchor keys sync
```

### 6. Build again with the correct program ID
```bash
anchor build
```

### 7. Deploy to devnet

You'll need approximately 2-3 SOL on devnet for deployment:
```bash
anchor deploy
cd ..
```

### 8. Generate the TypeScript client
```bash
npm run codama:js
```

This reads your program's IDL and generates type-safe TypeScript code in `app/generated/voting/`.

### 9. Run the frontend
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), connect your wallet, and interact with your voting program on devnet.

---

If you want to do everything in one step after deploying:
```bash
npm run setup   # runs anchor build + codama:js together
npm run dev
```

## Testing

Tests are written in Rust using [LiteSVM](https://github.com/LiteSVM/litesvm) — a fast
in-memory Solana VM. No running validator needed.

### Run the tests
```bash
# Build the program first (tests need the compiled .so file)
cd anchor
anchor build

# Run all tests
cargo test

# Run tests with program log output
cargo test -- --nocapture
```

### Test file location
```
anchor/programs/voting/src/tests.rs
```

### What is tested

- `test_initialize_poll` — creates a poll and verifies candidate count starts at 0
- `test_initialize_candidate` — adds a candidate and verifies poll candidate count increments
- `test_vote` — casts a vote and verifies the candidate vote count increments
- `test_multiple_votes` — simulates 3 different users voting and verifies all votes counted
- `test_multiple_candidates` — creates 2 candidates and verifies votes are tracked independently

## Notes on tooling

### Why LiteSVM instead of anchor-bankrun?

`anchor-bankrun` is deprecated. LiteSVM is the current recommended replacement — it's faster,
actively maintained, and tests run directly in Rust without a JavaScript layer.

### Why Rust tests instead of Mocha?

The tutorial used Mocha (JavaScript) for testing via `anchor test`. This project uses
Rust native tests instead because:
- No JavaScript toolchain issues
- Tests live close to the program code
- Rust tests catch type errors at compile time
- LiteSVM integrates naturally with Rust

### Why `--no-turbopack`?

Turbopack (Next.js's new bundler) has compatibility issues with some Solana packages.
The dev script uses `--no-turbopack` to avoid these issues.

## Regenerating the client

If you modify the Anchor program, regenerate the TypeScript client:
```bash
npm run setup   # rebuilds program + regenerates client
```

## Learn More

- [Solana Docs](https://solana.com/docs) — core concepts and RPC
- [Anchor Docs](https://www.anchor-lang.com/docs) — program development framework
- [LiteSVM](https://github.com/LiteSVM/litesvm) — fast Solana VM for testing
- [Codama](https://github.com/codama-idl/codama) — type-safe client generation from IDL
- [framework-kit](https://github.com/solana-foundation/framework-kit) — React hooks used here
- [Solana Faucet](https://faucet.solana.com) — get free devnet SOL