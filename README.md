# Poupée Fitness — 法式复古洋娃娃健身工坊

法式复古洋娃娃风格的个人力量训练与体态记录 PWA 应用。支持塔罗牌阵式训练日程管理、组数与负重精准打卡、3D 动作示范与正背面发力部位可视化、男女双性别身体维度档案、六大训练目标数据统计以及 AI 训练周报分析。

---

## 界面预览

### 首页仪表盘与塔罗牌阵

| 首页仪表盘 | 塔罗牌组切换 | 训练日执行 |
| :---: | :---: | :---: |
| <img src="docs/screenshots/01-home-dashboard.png" alt="首页仪表盘" width="240" /> | <img src="docs/screenshots/02-training-deck.png" alt="塔罗牌组" width="240" /> | <img src="docs/screenshots/03-workout-session.png" alt="训练日执行" width="240" /> |
| 周打卡樱花徽章、五维力量雷达与本周负荷趋势 | 滑动切换训练日牌面，快速新建或进入训练 | 组数 / 次数 / 重量 / 休息秒数与负重基准选择 |

### 动作库、发力部位图与数据档案

| 动作库与器械筛选 | 动作详情与发力图 | 数据概览与身体维度 | 训练日历打卡 |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/04-exercise-library.png" alt="动作库" width="190" /> | <img src="docs/screenshots/05-exercise-detail.png" alt="动作详情与发力部位图" width="190" /> | <img src="docs/screenshots/06-overview-data.png" alt="数据概览" width="190" /> | <img src="docs/screenshots/07-calendar-checkin.png" alt="训练日历" width="190" /> |
| 支持按部位与固定器械精准筛选 | 3D 动作示范 + 正背面主导 / 协同肌群高亮 | 男女人体轮廓切换、围度指标与六维容量追踪 | 月度情绪印章与补录打卡管理 |

---

## 核心功能

### 1. 首页仪表面板（Cover Dashboard）
- **每周打卡樱花视图**：实时展示本周一至周日训练打卡状态与当月累计训练次数。
- **五维力量雷达**：追踪深蹲、卧推、硬拉、高翻、地雷管五项核心指标当前成绩与目标对比，支持点击直接编辑。
- **本周负荷趋势**：以平滑曲线可视化近七日训练 sRPE 负荷与每日容量变化。

### 2. 塔罗牌阵与训练日执行
- **塔罗牌训练日管理**：以滑牌交互浏览各训练分化日（拉/背、推/胸肩、臀腿、核心与有氧），支持自定义牌面与新建训练日。
- **实时组数计时与记录**：记录每组次数或时长、重量基准（含杆总重 / 单边 / 仅计加片 / 辅助减重）、组间休息计时与训练后情绪及 RPE 打卡。

### 3. 动作库与 3D 示范
- **300+ 标准化动作库**：涵盖力量、爆发力（奥林匹克举重与增强式训练）、固定器械（如悍马机、史密斯机、蝴蝶机、龙门架等）、有氧心肺及普拉提拉伸动作，统一整合 MoveKit 3D 与动作示范资源。
- **精细化器械搜索筛选**：支持按部位与细分固定器械类型（排除泛用分类后的具体器械别名联想搜索）快速定位动作，也可自定义新建动作并上传图片或关联参考视频。
- **动作详情与发力图谱**：内置视频 / 动图展示、B 站 / YouTube 参考视频解析嵌入、正背面交互式发力部位高亮（区分主导肌群与协同肌群）、外部发力感觉提示及单动作历史曲线。

### 4. 数据概览、男女身体维度与健康筛查
- **男女身体图切换**：在「身体维度」与个人数据编辑中支持「女 / 男」切换，实时预览并同步切换概览人体轮廓图与动作详情正背面肌群图。
- **核心身体指标**：记录身高、体重、胸腰臀围、肩宽、大腿 / 小腿围等指标，自动计算 BMI、腰臀比与身腿比，支持点击人体区域查看局部围度。
- **数据与偏好及 PAR-Q 健康筛查**：配置运动偏好、训练经验、场地与可用器械、伤病受限部位，以及 7 项 PAR-Q 健康筛查（心血管提示、运动胸痛、头晕或晕厥、骨关节医嘱限制、血压/心脏处方药、呼吸或代谢慢病、近期手术或特殊恢复）。
- **六大训练目标与 Markdown 导出**：按力量、爆发、肌肥大、肌耐力、心肺、活动度追踪有效组数、容量（MEV / MAV / MRV 地标）与 PR，并支持一键导出个人训练与身体数据 Markdown 报告。

### 5. 日历与离线 PWA 支持
- **训练日历**：按月查看训练印章、每日详情、补录历史训练与删除记录。
- **本地持久化与 PWA**：基于 `localStorage` 本地即时存储，配置 `vite-plugin-pwa` 支持安装至桌面与离线访问。

---

## 技术栈

| 类别 | 技术选型 |
| --- | --- |
| 前端框架 | React 19, TypeScript, Vite 8 |
| 样式与动效 | Tailwind CSS v4, Motion, GSAP, OGL (WebGL 流体渐融背景), canvas-confetti |
| 数据可视化 | Recharts, `@mjcdev/react-body-highlighter` |
| 图标 | Lucide React |
| 后端服务 | Node.js, Express, `tsx`, `@google/genai` (Gemini API 服务端代理) |
| PWA 构建 | `vite-plugin-pwa` |

---

## 本地运行

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env`，按需填入环境变量：

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

> 说明：仅在使用服务端 Gemini AI 分析或动作翻译能力时需要配置 `GEMINI_API_KEY`；其余本地训练记录、动作库浏览与数据统计功能均可零配置直接运行。

### 3. 启动开发服务器

```bash
npm run dev
```

服务默认监听 `http://localhost:3000`。

### 4. 构建与类型检查

```bash
npm run lint    # TypeScript 类型检查 (tsc --noEmit)
npm run build   # 构建前端资源与后端 server bundle
npm run start   # 运行生产构建产物 (node dist/server.cjs)
```

---

## 服务端接口概览

后端入口位于 `server.ts`，主要提供以下路由：

- `GET /api/health`：服务健康检查与 Gemini 密钥可用状态检测。
- `GET /api/open-exercises`：动作库检索与过滤接口，支持本地打包数据与开源动作资源回退。
- `GET /api/resolve-video`：安全解析 YouTube 与 B 站链接（支持 `b23.tv` 短链展开）并返回可嵌入播放器地址与标题。
- `POST /api/gemini/analyze`：调用 Gemini 模型生成周训练负荷分析与下周训练建议。
- `GET / POST /api/agent/plan` 与 `GET /api/agent/schema`：外部智能体训练计划结构化同步接口。

---

## 目录结构

```text
.
├── docs/
│   └── screenshots/                # 应用界面截图
├── public/                         # 静态资源、PWA 图标与牌面素材
├── scripts/                        # 动作库资源整合与校对脚本
├── src/
│   ├── components/
│   │   ├── common/                 # 弹窗框架、发力部位图、雷达图与趋势图表
│   │   ├── home/                   # 首页仪表盘、塔罗牌阵、训练日、数据概览、日历
│   │   ├── library/                # 动作库列表、动作详情、新建/编辑动作弹窗
│   │   ├── liquid-glass/           # 液态玻璃底栏与选择器组件
│   │   └── plans/                  # 动作挑选弹窗
│   ├── data/                       # 内置动作库、默认计划、配色与背景配置
│   ├── hooks/                      # 在线状态与 PWA 安装 Hook
│   ├── utils/                      # localStorage 持久化、音效、训练指标计算、视频解析
│   ├── App.tsx                     # 应用主入口与视图路由状态
│   └── types.ts                    # 核心 TypeScript 类型定义
├── server.ts                       # Express 后端服务与 Vite 开发中间件
├── vite.config.ts                  # Vite 与 PWA 构建配置
└── package.json
```
