# cs_learning
computer science leaning
# cs_learning_v1.0 · CS Knowledge Hub

把计算机专业的八门核心课拆成章节和知识点，配上阅读进度、随堂测验和一张能走完的知识地图。

纯静态站点：没有后端、没有构建步骤，双击 `index.html` 就能跑。

---

## 功能

**首页**

- 首屏一句主张 + 8 门课的编号索引（01–08，带章节数与知识点数）
- 三格实时数据：继续上次读到哪、连续学习天数、待复习错题数

**课程总览**

- Bento 网格排布，8 门课里两门占两格作主推
- 按方向筛选：硬件 / 软件 / 智能，支持 `courses.html?cat=ai` 深链

**课程详情**（8 个页面共用一套结构）

- 三栏：左栏三级目录、中栏正文与知识点、右栏本章进度与站内入口
- 滚动即标记已读（IntersectionObserver），顶部有滚动进度条
- 底部 sticky 步骤条：回课程总览、上一门、下一门

**随堂测验**

- 每门课内置题目，提交后立即出对错与解析
- 成绩写回进度，错题数同步到首页与知识地图

**知识地图**

- 8 门课横向排成一条路，奇数关卡上浮、偶数下沉
- 三种状态：已通关 / 进行中 / 可进入；有错题的关卡多一个同色实心点
- 支持按住拖拽、滚轮横向滚动；地图 / 列表双视图可切换并记住偏好
- 窄屏自动改为纵向列表

**收藏**

- 表格内拖拽排序、双击备注列直接编辑、单条删除
- 顺序与备注一并持久化

**登录 / 注册**

- 字段级校验，错误提示落在字段下方
- 密码可显示/隐藏，登录态显示在顶部导航并可退出

**留言反馈**

- 200 字上限实时递减计数
- 提交后进入下方清单，按时间倒序

**全局**

- `Ctrl + K`（macOS 为 `⌘ + K`）命令面板，索引 8 门课 / 36 章 / 130+ 知识点
- 全键盘操作：`↑` `↓` 选择、`Enter` 跳转、`Esc` 关闭

---

## 技术栈

原生 HTML5 + CSS3 + JavaScript，零框架、零依赖、零构建。

| 能力       | 实现方式                                               |
| ---------- | ------------------------------------------------------ |
| 页面布局   | CSS Grid / Flex，Bento 网格，三档断点 1180 / 980 / 760 |
| 主题系统   | CSS 自定义属性，三色 + 同色明度阶梯                    |
| 阅读进度   | `IntersectionObserver` 监听知识点进入视口              |
| 顶部进度条 | `animation-timeline: scroll()`，不支持时降级为 JS 计算 |
| 状态管理   | 自建 `CSStore`（读写 user / favs / progress）          |
| 持久化     | `localStorage`，全部键带 `cs_` 前缀                    |
| 命令面板   | 运行时建立的扁平索引 + 键盘事件分发                    |
| 数据驱动   | 页面内容由 `js/data.js` 渲染，改数据即改站             |

---

## 目录结构

```
cs_learning_v1.0/
├── index.html              首页
├── courses.html            课程总览
├── mindmap.html            知识地图
├── favorites.html          我的收藏
├── login.html              登录 / 注册
├── contact.html            留言反馈
├── composition.html        计算机组成原理
├── datastructure.html      数据结构与算法
├── os.html                 操作系统
├── network.html            计算机网络
├── ai.html                 人工智能导论
├── ml.html                 机器学习
├── dl.html                 深度学习
├── pattern.html            模式识别
├── css/
│   └── style.css           全站样式（含响应式与降级）
├── js/
│   ├── data.js             课程数据（唯一数据源）
│   ├── main.js             导航、页脚、命令面板、卡片、详情、进度
│   ├── quiz.js             随堂测验
│   └── mindmap.js          知识地图
├── images/                 课程配图
└── media/
    └── video.mp4           课程导览片（preload="none"，不计入首屏）
```

---

## 快速开始

```bash
# 方式一：直接打开
双击 index.html

# 方式二：起一个本地服务器（推荐，避免个别浏览器的 file:// 限制）
python -m http.server 8000
# 然后访问 http://localhost:8000
```

无需 npm install，无构建产物。

---

## 数据与本地存储

`js/data.js` 是唯一内容源，结构如下：

```js
{
  id: "os", file: "os.html", title: "操作系统", short: "OS",
  category: "software",           // hardware | software | ai
  summary: "…", keywords: ["进程", "内存", "文件系统"],
  chapters: [{
    title: "…", desc: "…",
    points: [{ t: "…", d: "…", points: [], tip: "…", code: "…", codeLabel: "…", figure: "…" }],
    quiz: [{ q: "…", options: ["…"], answer: 1, explain: "…" }]
  }]
}
```

新增一门课只需在 `SITE.courses` 追加一条、复制任一课程页改 `data-course` 与标题，导航、总览、地图、命令面板会自动收录。

本地存储键：

| 键            | 内容                           |
| ------------- | ------------------------------ |
| `cs_user`     | 当前登录用户名                 |
| `cs_users`    | 注册用户列表                   |
| `cs_fav`      | 收藏的课程及顺序               |
| `cs_fav_note` | 收藏备注                       |
| `cs_messages` | 留言清单                       |
| `cs_map_view` | 知识地图视图偏好（map / list） |

以上数据仅存在本机浏览器，不上传任何服务器，清除浏览器数据即清空。

---

## 设计系统

| 变量      | 值        | 用途                     |
| --------- | --------- | ------------------------ |
| `--ink`   | `#0b0b0c` | 底色                     |
| `--paper` | `#f2efe8` | 主文字                   |
| `--lime`  | `#c9f24d` | 强调、当前状态、考点标记 |

层级不靠新增颜色，靠同色的明度阶梯：`--ink-92 / --ink-84`、`--paper-76 / --paper-56 / --paper-38`、`--line / --line-2`。全站任意一屏的颜色不超过这三种加上它们的透明度变化。

字体：正文用系统无衬线，编号、标签、数据用等宽字体。

---

## 浏览器兼容

- 基准：Chrome / Edge 最新版，Firefox、Safari 现代版本可用
- 滚动驱动动画（`animation-timeline`）不支持时自动降级为 JS 监听，视觉一致
- 尊重 `prefers-reduced-motion`，动画时长归零
- 响应式断点 1180 / 980 / 760，移动端导航收起、地图转为纵向列表

---

## 已知限制

- 无后端：登录、收藏、留言都是本地演示，换设备或清缓存后不同步
- 课程内容为结构化摘要，适合快速建立框架，不能替代教材与课堂
- `media/video.mp4` 约 21 MB，已设 `preload="none"`，仅在点击播放时加载

---

## License

代码部分 MIT。课程文字内容为原创整理，转载请注明出处。
