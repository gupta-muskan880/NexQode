# NexQode — Problem Bank Coverage & Validation Report

> **Updated:** 2026-12-28  
> **Scope:** Full audit of legacy `backend/seedData.json` (871 records) + 100 original verified DSA problems (`pilotProblems.js` 25 + `dsaPackPart1.js` 37 + `dsaPackPart2.js` 38).

## 1. Combined Problem Bank Summary (971 Total)

| Bank | Count | Difficulty | Automated Judging |
|---|---|---|---|
| **Original Verified DSA (`nq-001`..`nq-100`)** | **100** | Easy `48`, Medium `48`, Hard `4` | **100/100 judgeable** (`295` valid test cases: `112` public, `183` hidden) |
| **Legacy Seed Bank (`seedData.json`)** | **871** | Easy `120`, Medium `513`, Hard `238` | **0/871 judgeable** (fail closed with HTTP `422 Judging Unavailable`) |
| **Total (non-destructive)** | **971** | Easy `168`, Medium `561`, Hard `242` | **100 judgeable, 871 reference-only** |

Legacy breakdown by source: LeetCode `695`, GFG `70`, CSES `59`, AtCoder `25`, Interview Pattern `15`, Codeforces `7`.

## 2. Multi-Language Coverage (100 Original Problems)

| Language | Starter Templates | Reference Solutions | Local Execution Verification |
|---|---|---|---|
| JavaScript | `100/100` valid | `100/100` | **100/100 passed** (Node `v24.14.0`) |
| Python | `100/100` valid | `100/100` | **100/100 passed** (Python `3.12.10`) |
| Java 17 | `100/100` valid (`public class Main`) | `25/100` (`nq-001`..`nq-025`) | **25/25 passed** (OpenJDK `17.0.21.1`) |
| C++17 | `100/100` valid (`int main()`) | `25/100` (`nq-001`..`nq-025`) | Pending Linux CI (`g++.exe` Windows DLL relocation error locally) |
| C11 | `100/100` valid (`int main()`) | `0/100` | Pending authoring + Linux CI (`gcc.exe` Windows DLL relocation error locally) |

## 3. Editorial Report — Duplicate Pairs (Preserved Non-Destructively)

All IDs and user progress are preserved; no problems were deleted.

| Title | Pair | Difference & Recommended Editorial Action |
|---|---|---|
| `First Unique Character Index` | `nq-009` vs `nq-031` | `nq-009` has 4 tests + JS/PY/Java/C++17 solutions; `nq-031` has 3 tests + JS/PY. Keep `nq-009` canonical; alias/redirect or differentiate `nq-031` (e.g., stream/case-sensitive variant) in a future editorial pass. |
| `Longest Consecutive Sequence Length` | `nq-010` vs `nq-034` | `nq-010` has 3 tests + JS/PY/Java/C++17; `nq-034` has 4 tests (including `n=0` boundary) + JS/PY. Merge `n=0` test case into `nq-010` as canonical and repurpose `nq-034` (e.g., return actual sequence). |
| `Merge Two Sorted Lists` | `nq-018` vs `nq-061` | `nq-018` has 3 tests + JS/PY/Java/C++17; `nq-061` has 2 tests + JS/PY. Keep `nq-018` canonical; repurpose `nq-061` (e.g., merge *k* sorted lists). |

Title overlap with legacy `seedData.json` (13 entries): `nq-018`, `nq-020`, `nq-036`, `nq-038`, `nq-040`, `nq-045`, `nq-046`, `nq-056`, `nq-058`, `nq-061`, `nq-074`, `nq-075`, `nq-098` (legacy entries remain `Judging Unavailable`).

## 4. Production Hidden Test Guidance

For public deployments, store authoritative hidden test suites strictly in MongoDB or a restricted file referenced via `HIDDEN_TESTS_PATH` outside the repository.
