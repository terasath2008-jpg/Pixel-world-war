# Pixel World War Global Leaderboard Security Specification

## 1. Data Invariants
1. Every document in `/leaderboard/{playerId}` belongs exclusively to one authenticated user whose `request.auth.uid == playerId` and `data.uid == request.auth.uid`.
2. `displayName` is a sanitized non-empty string (`1..40` chars) and must not store private account fields such as raw email addresses or credentials.
3. `bestLandPct` is a number strictly greater than `0` and at most `100`.
4. A player may only update their own document if the incoming `bestLandPct` is **strictly greater** than the existing `bestLandPct` (`incoming().bestLandPct > existing().bestLandPct`). Equal or lower scores are rejected.
5. `achievedAt` and `updatedAt` must equal `request.time` on both `create` and `update` so players cannot backdate timestamps to win tie-breakers.
6. Public reads (`get` and `list`) are allowed on `/leaderboard/{playerId}` because the collection contains zero PII and powers the shared global leaderboard.
7. Deletes are denied (`allow delete: if false`) so players cannot erase and re-create records.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Create**: Create `/leaderboard/user1` with `request.auth == null`.
2. **Identity Spoofing (Wrong Path)**: User `alice` creates `/leaderboard/bob` with `uid: "bob"`.
3. **Identity Spoofing (Wrong Body UID)**: User `alice` creates `/leaderboard/alice` with `uid: "bob"`.
4. **Shadow/Ghost Field Injection**: User `alice` creates `/leaderboard/alice` including extra field `isAdmin: true`.
5. **Equal Score Overwrite**: User `alice` updates `/leaderboard/alice` with `bestLandPct == existing().bestLandPct`.
6. **Lower Score Overwrite**: User `alice` updates `/leaderboard/alice` with `bestLandPct < existing().bestLandPct`.
7. **Out-of-Bounds Score (>100)**: User `alice` writes `bestLandPct: 150`.
8. **Zero or Negative Score**: User `alice` writes `bestLandPct: 0` or `-5`.
9. **Spoofed Tie-Break Timestamp**: User `alice` writes `achievedAt: Timestamp(1999-01-01)` instead of `serverTimestamp()`.
10. **Oversized Display Name / Nation Name**: User `alice` writes `displayName` of 500 chars or `startingNationName` of 500 chars.
11. **Invalid Nation Code Format**: User `alice` writes `startingNationCode: "invalid_code!"`.
12. **Unverified Email Write / Delete Attempt**: User `alice` with `email_verified: false` writes, or verified `alice` tries to `delete /leaderboard/alice`.
