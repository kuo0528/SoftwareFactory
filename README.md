# SoftwareFactory

為 `kuo0528/SoftwareFactory` 打造的**驗證優先（Verification-First）軟體工廠**，採用 **Multica 本機桌面版 + Antigravity Coding Agent CLI (`agy`) + GitHub Actions 硬規則守門**。

## 架構總覽

```text
  你 (@kuo0528) ── 設定目標 · 核准 Auth/金流/新功能 · 看驗證短片決策
        │
        ▼
  Matcha (主管機器人 / Squad Leader) ── 一行程式碼都不寫，只拆卡、派工與守門
   ├── Intake   (聽取意見) ── 彙整 Issue/回饋、用 how 讀懂舊碼、產出 1-Bug 規格卡
   ├── Builder  (建置)     ── 依 pstack / poteto-mode 獨立分支開發、1 Bug = 1 PR
   ├── Verifier (驗證)     ── 依 Feature Map 跑 Playwright 錄影 + Bombadil 破壞測試
   └── Cleaner  (清理防呆) ── 修錯後刪全庫舊壞範例、加 Lint/CI 硬規則、維護 brain/
```

### 看板流水線

`已規劃 (Planned)` → `開發中 (In Progress)` → `驗證中 (Verifying)` → `需要你 (Needs You)` → `已合併 (Merged)`

## 夜班自動合併規則

| PR 類型 / 條件 | 處理方式 |
| :--- | :--- |
| `bugfix` 或 `cleanup`（非 Auth／金流／密鑰／遷移／CI／Lint 路徑、CI 全綠、附驗證短片與 `verified-video` 標籤、屬於小型改動） | 由 `.github/workflows/auto-merge.yml` 自動 Squash 合併並刪除分支 |
| `feat`（新功能）、任何觸及 Auth／金流／權限／密鑰／DB 遷移／CI／Lint／工廠規則的 PR、或缺少驗證短片 | 強制加上 `needs-human-approval` 並停在「需要你」，等 `@kuo0528` 點頭 |

## 目錄結構

- `AGENTS.md`、`.agents/rules/`：Antigravity CLI 常駐規則與工廠護欄
- `.agents/skills/`：專案技能組（`verify-app` + Feature Map、`maintain-verification`、`how`、`brain`、`reflect`、`meditate`）
- `brain/`：Obsidian 相容的持久記憶庫（放無法寫成 Lint/CI 的專案經驗）
- `multica/software-factory/`：**Multica 標準可匯入 Squad 套件**（`SQUAD.md`、`agents/*.md`、`skills/`）
- `multica/workflows/`、`multica/autopilots/`、`.multica/environments.toml`：Multica 看板流程、排程與環境定義
- `verification/`：Agent 友善驗證 CLI（`control-app.mjs`）、Playwright 強制錄影設定與 Bombadil 指南
- `scripts/`：工廠結構驗證器、Anti-Slop 靜態掃描、PR 政策引擎與單元測試
- `.github/`：`CODEOWNERS`、Issue/PR 範本、標籤清單、`factory-gate.yml` 與 `auto-merge.yml`

## 快速驗證（本機）

```bash
npm run validate
npm run lint
npm test
npm run verify:doctor
```

## Multica 本機桌面版導入教學

完整逐步設定流程請見 [`docs/MULTICA_SETUP.md`](./docs/MULTICA_SETUP.md)。
