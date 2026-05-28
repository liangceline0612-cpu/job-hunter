# AI 求职助手

帮助在校生/应届生评估自身能力与求职方向，对多个实习岗位按**技能匹配、方向契合、薪资、地点性价比、公司规模**等维度加权排序，并生成可执行的求职建议。

## 功能

| 模块 | 说明 |
|------|------|
| 我的档案 | 技能、项目、目标岗位、期望薪资、外地意愿、排序权重；**支持上传简历（PDF/DOCX/图片）自动填档** |
| 实习岗位 | 录入 JD、城市、薪资、公司规模；**支持岗位详情截图识别自动填表** |
| 智能排序 | 综合得分 + 薪资折算到家乡城市的购买力 |
| AI 建议 | 本地规则建议（免 API）或 OpenAI 兼容 API 深度分析 |

### 外地性价比

- 内置主要城市生活成本指数（相对比较，非官方 CPI）
- 将岗位城市月薪折算为你所在城市的**等效薪资**
- 结合「仅本地 / 邻近 / 一线 / 全国」意愿调整地点得分

## 快速开始

```bash
cd job-hunter
npm install
npm run dev
```

浏览器打开 http://localhost:5174

### 报错 Failed to fetch

浏览器不能直接请求硅基流动等 API（跨域 CORS）。请：

1. 用 `npm run dev` 或 `run-dev.bat` 启动（不要直接打开 dist 里的 html）
2. Base URL 填 `https://api.siliconflow.cn/v1`（必须带 `/v1`）
3. 确认 API Key 有效、账户有余额

### Windows PowerShell 报「禁止运行脚本」

若出现 `无法加载 npm.ps1，因为在此系统上禁止运行脚本`，任选其一：

1. **推荐**：双击项目里的 `run-dev.bat`，或在终端执行：
   ```powershell
   cd "d:\cursor test\job-hunter"
   npm.cmd run dev
   ```
2. **一劳永逸**（仅当前用户）：以管理员或普通 PowerShell 执行一次：
   ```powershell
   Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
   ```
   之后可直接使用 `npm run dev`。

## 使用流程

1. **我的档案**：上传简历自动提取信息，或手动填写；配置 API Key（档案页可展开设置）
2. **实习岗位**：上传 Boss/实习僧等截图自动填表，核对后添加；也可手动录入
3. **智能排序**：查看排名与各维度得分、地点分析
4. **AI 建议**：点击生成；若配置 API Key 可启用大模型深度建议

## LLM 配置（可选）

支持 OpenAI 及兼容接口（如 DeepSeek、通义、本地 Ollama 等）：

- Base URL：如 `https://api.openai.com/v1`
- API Key
- 模型名：如 `gpt-4o-mini`

数据保存在浏览器 `localStorage`，不会上传到除你所选 LLM 服务商以外的服务器。

## 技术栈

React 19 · TypeScript · Vite · Tailwind CSS
