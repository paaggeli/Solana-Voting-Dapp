# Anchor Voting Program

An on-chain voting program built with [Anchor](https://www.anchor-lang.com/).

## Program Overview

The voting program has three instructions:

| Instruction | What it does |
|---|---|
| `initialize_poll` | Creates a new poll with a description and start/end timestamps |
| `initialize_candidate` | Adds a candidate to an existing poll |
| `vote` | Casts a vote for a candidate |

### Account structure

**Poll account** — one per poll, stores:
- `poll_id` — unique identifier
- `description` — what the poll is about (max 280 characters)
- `poll_start` — Unix timestamp for when voting opens
- `poll_end` — Unix timestamp for when voting closes
- `candidate_amount` — how many candidates have been added

**Candidate account** — one per candidate per poll, stores:
- `candidate_name` — the candidate's name (max 32 characters)
- `candidate_votes` — how many votes this candidate has received

### PDA seeds
```
Poll PDA:      [poll_id as bytes]
Candidate PDA: [poll_id as bytes, candidate_name as bytes]
```

Each user gets unique poll and candidate accounts derived deterministically
from these seeds — no account address needs to be stored or passed around manually.

## Program ID

The program ID in `lib.rs` and `Anchor.toml` is set to `YOUR_PROGRAM_ID_HERE`.
You need to generate your own and deploy. See the setup steps below.

## Setup and Deployment

### 1. Build the program

Generates a new keypair automatically if none exists:
```bash
anchor build
```

### 2. Sync the program ID everywhere

Updates `declare_id!` in `lib.rs` and `Anchor.toml` automatically:
```bash
anchor keys sync
```

### 3. Build again with the correct ID
```bash
anchor build
```

### 4. Get devnet SOL

You'll need approximately 2-3 SOL for deployment:
```bash
solana airdrop 2 --url devnet
```

### 5. Deploy
```bash
anchor deploy --provider.cluster devnet
```

### 6. Regenerate the TypeScript client

After deploying, regenerate the frontend client from the project root:
```bash
cd ..
npm run codama:js
```

## Testing

Tests use [LiteSVM](https://github.com/LiteSVM/litesvm) — a fast in-memory Solana VM.
Tests are written in Rust and live alongside the program code.

### Run tests
```bash
# From the anchor directory — build first so the .so file exists
anchor build
cargo test

# With program log output
cargo test -- --nocapture
```

### Test dependencies (Cargo.toml)
```toml
[dev-dependencies]
litesvm = "0.10.0"
solana-system-interface = "3.1.0"
solana-address = "2.3.0"
solana-instruction = "3.2.0"
solana-keypair = "3.1.2"
solana-message = "3.1.0"
solana-signer = "3.0.0"
solana-transaction = "=3.1.0"
```

### Why these specific versions?

These versions were carefully aligned to avoid type mismatches between the
modern Solana component crates. The key issue is that `solana-address` v2
uses the `Address` type while older crates use `Pubkey` — using these exact
versions ensures they all use compatible types.

### Converting Anchor's program ID type

Anchor generates the program ID as the old `Pubkey` type. The tests convert
it to the new `Address` type at compile time:
```rust
use crate::ID as PROGRAM_ID_PUBKEY;
const PROGRAM_ID: Address = Address::new_from_array(PROGRAM_ID_PUBKEY.to_bytes());
```

## Program source
```
programs/voting/src/
├── lib.rs      # Program instructions, account structs, constraints
└── tests.rs    # LiteSVM tests
```