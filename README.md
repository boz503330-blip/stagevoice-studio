# StageVoice Studio · 美式英文主持转型工作台

专为中文活动主持人转型美式英文主持打造的 Next.js 全栈 Web 应用。

## 核心功能
- **中文 → 地道美式主持词改写**：按场景风格（商务峰会 / 颁奖晚宴 / 轻松互动）进行美式舞台本土化改写，自动标注停顿（`/`、`//`）、重音词与舞台提示。
- **美式男声主持腔朗读**：服务端安全调用 **OpenAI `gpt-4o-mini-tts`**（注入对应场景的主持语气指令）或 **ElevenLabs** 电影级美式男声，支持逐句朗读、单句循环跟读、`0.75x–1.15x` 变速与主持气口停顿。
- **英文单词点击解析**：点击任意单词弹出美式 IPA 音标、单字发音、发音技巧（重音/连读）与主持搭配，一键收藏至生词本。
- **中英文互通提词器彩排**：支持 `纯英文` / `英中对照` / `中英对照` / `纯中文` 四模式切换、一键中英互换（快捷键 `L`）、空格滚屏、单句独立翻转与试听。
- **多场活动稿件库 + 词句本**：按场次与环节管理多份主持稿件，支持导出词句本 Markdown。
- **访问密码保护**：在服务端配置 `ACCESS_PASSCODE` 即可保护你的 API 额度。

## 一键部署到 Vercel（免费公网访问）
1. 将本仓库推送到你的 GitHub 账号。
2. 登录 [Vercel](https://vercel.com)，点击 **Add New → Project** 并导入该仓库。
3. 在 **Environment Variables** 中添加：
   - `OPENAI_API_KEY`（必填，用于翻译改写、查词和 `gpt-4o-mini-tts` 主持男声）
   - `ELEVENLABS_API_KEY`（可选，追求极致拟真美式男声时填入）
   - `ACCESS_PASSCODE`（推荐设置一个自定义密码，保护你的 API 额度）
4. 点击 **Deploy**，约 1 分钟即可获得专属 HTTPS 网址，电脑、iPad、手机均可直接打开使用（iOS Safari 点击「分享 → 添加到主屏幕」即可像 App 一样全屏排练）。

## 本地运行
```bash
cp .env.example .env.local
# 编辑 .env.local 填入 OPENAI_API_KEY
npm install
npm run dev
```
访问 `http://localhost:3000`。
