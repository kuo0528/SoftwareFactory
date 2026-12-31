# Multica 本機桌面版 + Antigravity CLI 導入手冊

本手冊針對你的環境（**Multica 本機桌面版 + Antigravity Coding Agent CLI `agy` + `kuo0528/SoftwareFactory`**）整理完整啟用步驟。

---

## 步驟 1：確認本機環境與 `agy` Runtime

1. 在本機終端機確認 `agy`（Antigravity CLI）、`git`、`gh` 與 Node.js 22+ 皆可使用：
   ```bash
   agy --version
   node -v
   gh auth status
   ```
2. 打開 **Multica 本機桌面版**（桌面版會自動啟動本機 Daemon）。
3. 前往 **Team → Runtimes**，確認你的本機已上線且偵測到 **Antigravity CLI (`agy`)**。

---

## 步驟 2：為 Antigravity CLI 安裝 `pstack`（可選但強烈建議）

安裝社群相容版 `pstack` 外掛，讓 Builder 與其他代理可使用 `/pstack:setup-pstack` 與 `/pstack:poteto-mode`（外掛版前綴為 `/pstack:<name>`，不會與 Antigravity 內建 `/swarm` 衝突）：

```bash
agy plugin install https://github.com/backnotprop/pstack
```

安裝後在 `agy` 中執行：
- `/pstack:setup-pstack`：設定各角色的模型層級與預算（寫入 `~/.agents/pstack-models.md`）。

---

## 步驟 3：一鍵匯入 Software Factory Squad（5 位機器人）

本儲存庫內的 `multica/software-factory/` 已完全依照 Multica 官方 `SQUAD.md` 規格封裝，包含 `Matcha`（主管）、`Intake`、`Builder`、`Verifier`、`Cleaner` 與隨附技能。

1. 在 Multica 桌面版前往 **Squads** 頁面，點擊右上角 **`+` → Import squad（匯入小隊）**。
2. 選擇以下任一來源：
   - **本機資料夾**：選取你 clone 下來的 `SoftwareFactory/multica/software-factory` 資料夾；或
   - **公開 GitHub 連結**：貼上 `https://github.com/kuo0528/SoftwareFactory/tree/main/multica/software-factory`。
3. 指定你本機上已掛載 `agy` Runtime 的既有 Agent 執行匯入；若它詢問對應關係：
   - Runtime：全部對應到你本機的 **Antigravity CLI (`agy`)**；
   - Human slot (`@owner`)：對應到你自己的 Multica 帳號。
4. 匯入完成後，確認 **Squad Collaboration mode** 為 **`Leader assigns`**（由 Matcha 統一路由調度）。

---

## 步驟 4：建立專案並套用 5 欄看板 Workflow

1. 在 Multica 建立專案 `SoftwareFactory`，並在 **Project resources** 連結本機儲存庫路徑與 GitHub 倉庫 `kuo0528/SoftwareFactory`。
2. 前往 **Settings → Workflows → New workflow**，照 [`multica/workflows/software-factory-workflow.md`](../multica/workflows/software-factory-workflow.md) 建立五個欄位與自動交接：
   - `已規劃 (Planned)` → 交給 Squad `Software Factory`（Matcha 路由，必要時找 Intake）
   - `開發中 (In Progress)` → 交給 `Builder`
   - `驗證中 (Verifying)` → 交給 `Verifier`
   - `需要你 (Needs You)` → 交給 `@owner`（你自己）
   - `已合併 (Merged)` → 終點（Bug 合併後觸發 `Cleaner`）
3. 回到 `SoftwareFactory` 專案，切換專案 Workflow 為這套新建的流程。

---

## 步驟 5：啟用 GitHub 整合、標籤與分支保護

1. 在 Multica 前往 **Settings → Integrations → GitHub**，授權 `kuo0528/SoftwareFactory`。
2. 建立標準標籤（本機執行一次即可，或於 GitHub 介面建立 `.github/labels.json` 內的 5 個標籤）：
   ```bash
   jq -c '.[]' .github/labels.json | while read -r row; do
     name=$(echo "$row" | jq -r '.name')
     color=$(echo "$row" | jq -r '.color')
     desc=$(echo "$row" | jq -r '.description')
     gh label create "$name" -R kuo0528/SoftwareFactory --color "$color" --description "$desc" --force
   done
   ```
3. 在 GitHub 儲存庫 **Settings → General → Pull Requests**：
   - 勾選 **Allow squash merging**
   - 勾選 **Automatically delete head branches**
4. 在 GitHub 儲存庫 **Settings → Rules / Branches** 為 `main` 開啟保護：
   - Require a pull request before merging
   - Require status checks to pass before merging：勾選 **`Validate, Lint & Unit Tests`** 與 **`PR Guardrails & Video Proof Gate`**
   - 勾選 **Require review from Code Owners**（讓 `.github/CODEOWNERS` 對 Auth、金流、CI、Lint 與工廠規則強制鎖住）
5. 在 GitHub 儲存庫 **Settings → Actions → General → Workflow permissions**：
   - 勾選 **Read and write permissions**（讓 `factory-gate.yml` 能自動標記 `needs-human-approval`，且 `auto-merge.yml` 能自動合併符合資格的小修補／清理 PR）。

---

## 步驟 6：安裝驗證依賴與設定 Autopilots

1. 在本機儲存庫目錄安裝 Playwright 與瀏覽器：
   ```bash
   npm install
   npx playwright install chromium
   ```
2. （可選）安裝 [Bombadil](https://github.com/antithesishq/bombadil) 並確認 `bombadil --help` 可執行。
3. 在 Multica 前往 **Auto → New Autopilot** 建立兩條排程與一條 Webhook：
   - **每日驗證地圖巡檢**：複製 [`multica/autopilots/daily-verify-maintenance.md`](../multica/autopilots/daily-verify-maintenance.md)（指派給 `Verifier`，`0 8 * * *`，`Asia/Taipei`）
   - **夜間清理與防呆**：複製 [`multica/autopilots/nightly-garden-cleanup.md`](../multica/autopilots/nightly-garden-cleanup.md)（指派給 `Cleaner`，`0 2 * * *`，`Asia/Taipei`）
   - **GitHub Issue 自動收件（選用）**：建立 Webhook Autopilot 指派給 `Intake`，匯入 [`multica/autopilots/github-issue-intake-webhook.json`](../multica/autopilots/github-issue-intake-webhook.json) 過濾條件，並把產生的 Webhook URL 貼進 GitHub Repo Settings → Webhooks（切記不要把 Webhook URL 提交到公開儲存庫）。

---

## 步驟 7：啟動夜班

在 Multica 把任務開卡並指派給 `Software Factory` 小隊（或直接 `@Matcha`）：

> 「我要去睡了。請按照 Software Factory 規則推進 `Planned` 裡的小修補與清理卡片，就算 CI 偶爾不穩定也一樣。記住三條護欄：登入與付款一律停在『需要你』等我點頭、一個錯誤一個 PR、沒有驗證短片絕不合併。早上給我一份進度總結。」
