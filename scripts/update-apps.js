#!/usr/bin/env node

const fs = require("node:fs/promises");
const { execFile } = require("node:child_process");
const path = require("node:path");
const { promisify } = require("node:util");

const ROOT = path.resolve(__dirname, "..");
const INDEX_PAGE = path.join(ROOT, "index.html");
const CACHE_FILE = path.join(ROOT, ".cache", "app-status.json");
const execFileAsync = promisify(execFile);
const MIN_UPDATE_INTERVAL = 3600000;
const MAX_RETRY_ATTEMPTS = 3;

const APPS = [
  { id: "wordpulse", name: "WordPulse", subtitle: "初高中英语词汇", appId: "6767762376", tagline: "看到陌生长难词，拆开词根也能猜出意思。", description: "围绕词根词缀、词源宇宙、先猜后揭、懒人模式和纯离线学习，把背单词从记忆负担变成破译体验。", chips: ["330+ 词根词缀", "5800+ 词汇", "词源故事"], icon: "assets/wordpulse.png", tile: "tile-word" },
  { id: "mathapex", name: "MathApex", subtitle: "初高中数学", appId: "6778461030", tagline: "用高阶思维打通初高中数学关键题。", description: "常规解与降维秒杀双解对照，结合公式宇宙、错题复习、数学英雄与数学发现。", chips: ["595 道压轴题", "150+ 公式", "双解对照"], icon: "assets/mathapex.png", tile: "tile-math" },
  { id: "physapex", name: "PhysApex", subtitle: "初高中物理", appId: "6779031451", storeRegion: "us", nonCnStore: true, tagline: "把守恒、对称、等效变成物理难题的上帝视角。", description: "用互动模拟沙盘、考点地图、错因诊断和智能复习，让物理从抽象公式回到可观察的现象。", chips: ["互动沙盘", "考点地图", "错因诊断"], icon: "assets/physapex.png", tile: "tile-phys" },
  { id: "chemapex", name: "ChemApex", subtitle: "初高中化学", appId: "6780327495", tagline: "看见反应背后的守恒棋局。", description: "从元素星图、方程式剧本库到化学神探，把推断题、守恒题和实验题拆成可复用的识局方法。", chips: ["元素星图", "守恒战例", "方程式库"], icon: "assets/chemapex.png", tile: "tile-chem" },
  { id: "bioapex", name: "BioApex", subtitle: "初高中生物", appId: "6780727579", tagline: "把背不完的生物变成逐个掌握的系统。", description: "过程剧场、考点图谱、遗传神探、稳态回路和易混辨析，帮助学生看见生命系统如何运转。", chips: ["过程剧场", "遗传神探", "解题武器"], icon: "assets/bioapex.png", tile: "tile-bio" },
  { id: "chinapex", name: "ChinApex", subtitle: "初高中语文", appId: "6781556016", tagline: "让语文从玄学变成可操作的采分点训练。", description: "原文定位、文言解码、默写星图、作文工坊和阅卷人之眼，让学生知道每一分到底从哪里来。", chips: ["采分点", "作文工坊", "文言解码"], icon: "assets/chinapex.png", tile: "tile-chin" },
  { id: "polapex", name: "PolApex", subtitle: "初高中道法 / 思想政治", appId: "6783150236", storeRegion: "us", nonCnStore: true, tagline: "把政治从背了就忘，变成可检索、可迁移、可输出。", description: "围绕高权重记忆、主体职责、材料切片、答案工厂和选择题排雷。", chips: ["材料切片", "答案工厂", "主体定位"], icon: "assets/polapex.png", tile: "tile-pol" },
  { id: "histapex", name: "HistApex", subtitle: "初高中历史", appId: "6783254820", tagline: "把时间线、制度线和材料题写法连成历史高分系统。", description: "用时间博物馆、史料相遇、历史规律、专题突破和答案模板，把背事件推进到解释变化与因果。", chips: ["时间博物馆", "史料题", "规律迁移"], icon: "assets/histapex.png", tile: "tile-hist" },
  { id: "geogapex", name: "GeogApex", subtitle: "初高中地理", appId: "6783594491", tagline: "把读图、定位、拆因果和综合题表达练成稳定流程。", description: "围绕空间定位、图表判读、自然过程、人文区位、区域发展和答案工厂，补齐选择题与综合题两条线。", chips: ["图表判读", "区位矩阵", "综合题模板"], icon: "assets/geogapex.png", tile: "tile-geog" },
  { id: "engapex", name: "EngApex", subtitle: "初高中英语", appId: "6784478791", tagline: "把语法填空、完形填空、阅读理解练成系统能力。", description: "围绕句法解码、完形线索、阅读题型和写作框架，让英语从语感变成可操作的解题流程。", chips: ["句法解码", "完形线索", "阅读题型"], icon: "assets/engapex.png", tile: "tile-eng" },
  { id: "chintop", name: "ChinTop", subtitle: "小初语文 · 五大专题", appId: "6815168238", tagline: "语文不是凭感觉：每个专题都有解题模型和错因定位。", description: "现代文阅读、文言文解码、古诗词鉴赏、考场作文升格、综合性学习五大专题，配逐题解析、错因复盘、能力地图与方法工具箱。", chips: ["五大专题", "307 道题库", "能力地图"], icon: "assets/chintop.png", tile: "tile-chintop" },
  { id: "mathtop", name: "MathTop", subtitle: "小初数学 · 知识点题组", appId: "6815153534", storePath: "id6815153534", storeRegion: "us", nonCnStore: true, bundleId: "com.mathtop.app", tagline: "88 个知识点各 10 道固定题组，答完就出解析。", description: "每个知识点从基础到变式再到应用，错题自动进「错题变身器」重做；配能力地图、三批仿真题与竞赛压轴等进阶模块。", chips: ["88 个知识点", "错题变身器", "能力地图"], icon: "assets/mathtop.png", tile: "tile-mathtop" },
  { id: "engtop", name: "EngTop", subtitle: "初高中英语 · 主线七关", appId: "6815115946", tagline: "提分雷达告诉你先打哪一关，错因诊断告诉你分丢在哪。", description: "主线七关覆盖语法填空、完形、七选五、阅读、应用文、读后续写与听力，配提分雷达、错因诊断、估分器与两个写作工坊。", chips: ["主线七关", "提分雷达", "写作工坊"], icon: "assets/engtop.png", tile: "tile-engtop" },
  { id: "speedtalk", name: "极速英语", subtitle: "SpeedTalk · 英语口语跟读", appId: "6835702180", storePath: "id6835702180", storeRegion: "us", nonCnStore: true, tagline: "每天 5 句，把“敢开口”练成肌肉记忆。", description: "8 大场景 4000+ 句地道表达，跟读评分、AI 点评与对练、间隔复习和速览模式一起工作；录音只在本机处理。", chips: ["8 大场景", "4000+ 句", "跟读评分"], icon: "assets/speedtalk.jpg", tile: "tile-speedtalk" },
  { id: "hearth", name: "Hearth 留声机", subtitle: "Apple Watch 录音整理", appId: "6824407344", storePath: "id6824407344", storeRegion: "us", nonCnStore: true, tagline: "把说过的话，写成拿得出手的文字。", description: "手表端持续录音与打点，回到 iPhone 本机转写；结合心率、HRV、睡眠与步数形成时间线，生成今日日记、那一刻回放和身体周记。", chips: ["Apple Watch", "本机转写", "时间线日记"], icon: "assets/hearth.jpg", tile: "tile-hearth" }
];

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("'", "&#39;");
}

function replaceGeneratedBlock(source, name, content) {
  const start = `<!-- APP_STATUS_${name}_START -->`;
  const end = `<!-- APP_STATUS_${name}_END -->`;
  const pattern = new RegExp(`(^[ \\t]*)${start}[\\s\\S]*?\\n^[ \\t]*${end}`, "m");
  const match = source.match(pattern);

  if (!match) {
    throw new Error(`Missing generated block markers for ${name}`);
  }

  const indent = match[1];
  const indented = content
    .split("\n")
    .map((line) => (line ? `${indent}${line}` : line))
    .join("\n");

  return source.replace(pattern, `${indent}${start}\n${indented}\n${indent}${end}`);
}

function generateContentHash(apps) {
  return apps.map((a) => `${a.id}:${a.status}:${a.appId || ""}`).sort().join("|");
}

async function readCache() {
  try {
    const data = await fs.readFile(CACHE_FILE, "utf8");
    return JSON.parse(data);
  } catch {
    return { lastUpdate: 0, contentHash: "", apps: [] };
  }
}

async function writeCache(cache) {
  await fs.mkdir(path.dirname(CACHE_FILE), { recursive: true });
  await fs.writeFile(CACHE_FILE, JSON.stringify(cache, null, 2));
}

async function fetchAppInfoWithRetry(app, attempt = 1) {
  if (!app.appId && !app.bundleId) return { ok: true, info: null };

  const query = app.appId ? `id=${app.appId}` : `bundleId=${app.bundleId}`;
  const storefronts = ["cn", "us"];
  let sawError = false;

  for (const country of storefronts) {
    const url = `https://itunes.apple.com/${country}/lookup?${query}`;
    const args = [
      "-fsSL",
      "--ipv4",
      "--retry", "3",
      "--retry-delay", "2",
      "--retry-all-errors",
      "--connect-timeout", "8",
      "--max-time", "25",
      "-H", "User-Agent: Mozilla/5.0 (compatible; KingTopSiteUpdater/1.0)",
      url
    ];

    try {
      const { stdout } = await execFileAsync("curl", args, { maxBuffer: 1024 * 1024 * 8 });
      const data = JSON.parse(stdout);
      if (data.resultCount > 0) {
        return { ok: true, info: data.results[0], country };
      }
    } catch (error) {
      sawError = true;
      console.warn(`Fetch failed for ${app.appId || app.bundleId} (${country}): ${error.message}`);
    }
  }

  if (sawError && attempt < MAX_RETRY_ATTEMPTS) {
    const backoffDelay = Math.pow(2, attempt) * 1000;
    console.warn(`Retrying ${app.appId || app.bundleId} (attempt ${attempt}/${MAX_RETRY_ATTEMPTS}) in ${backoffDelay}ms...`);
    await new Promise((resolve) => setTimeout(resolve, backoffDelay));
    return fetchAppInfoWithRetry(app, attempt + 1);
  }

  return sawError ? { ok: false } : { ok: true, info: null };
}

function collectPriorLiveAppIds(page) {
  const ids = new Set();
  const pattern = /apps\.apple\.com\/[a-z]{2}\/app\/(?:id)?(\d+)/g;
  let match;
  while ((match = pattern.exec(page)) !== null) {
    ids.add(match[1]);
  }
  return ids;
}

async function checkIconExists(iconPath) {
  if (!iconPath) return false;

  try {
    await fs.access(iconPath);
    return true;
  } catch {
    return false;
  }
}

async function fetchAllAppStatus(priorLiveIds) {
  const results = [];

  for (const app of APPS) {
    const result = await fetchAppInfoWithRetry(app);
    let status = app.status || "plan";
    let appInfo = null;
    let country = "cn";
    let resolvedAppId = app.appId;
    const iconPath = app.icon ? path.join(ROOT, app.icon) : null;
    const hasIcon = await checkIconExists(iconPath);

    if (result.ok && result.info) {
      status = "live";
      appInfo = result.info;
      country = result.country || "cn";
      if (!resolvedAppId && result.info.trackId) {
        resolvedAppId = String(result.info.trackId);
        console.log(`${app.name} resolved via bundleId ${app.bundleId} to appId ${resolvedAppId}.`);
      }
    } else if (!result.ok && resolvedAppId && priorLiveIds.has(resolvedAppId)) {
      status = "live";
      console.warn(`Preserving prior live status for ${app.name} after fetch failure.`);
    } else if (resolvedAppId && !app.status) {
      status = "review";
    }

    if (app.icon && !hasIcon) {
      console.warn(`Icon not found for ${app.name}: ${app.icon}, will use letter marker instead.`);
    }

    results.push({ ...app, appId: resolvedAppId, status, appInfo, hasIcon, country });
  }

  return results;
}

function appStoreUrl(appId, country = "cn", storePath = appId) {
  return `https://apps.apple.com/${country}/app/${storePath}`;
}

const NON_CN_STORE_NOTE = "暂未在大陆区 App Store 上架，请使用非大陆区 Apple ID 登录 App Store 后下载。";
const UPDATE_NOTE = "全产品线已适配 iPhone Duo 折叠屏，本次更新新增 100 道富有挑战的练习题。";
const UPDATE_BADGES = ["iPhone Duo 折叠屏", "新增 100 道挑战题"];

function storeNoteHtml(app) {
  return app.nonCnStore ? `<p class="store-note">${escapeHtml(app.name)} ${NON_CN_STORE_NOTE}</p>\n  ` : "";
}

function landingUrl(app) {
  return `${app.id}.html`;
}

function renderIconMark(app) {
  const letter = app.name.charAt(0).toUpperCase();
  return `<div class="icon-mark" aria-hidden="true">${letter}</div>`;
}

function renderProductCard(app) {
  const isLive = app.status === "live" && app.appId;
  const isPlan = app.status === "plan";
  const title = escapeHtml(app.name);
  const attrTitle = escapeAttr(app.name);
  const subtitle = escapeHtml(app.subtitle);

  let statusClass, statusText;
  switch (app.status) {
    case "live": statusClass = "live"; statusText = "已上线"; break;
    case "review": statusClass = "review"; statusText = "审核中"; break;
    default: statusClass = "plan"; statusText = "上架准备";
  }

  const chips = [...app.chips, ...UPDATE_BADGES].map((chip) => `<span class="chip">${escapeHtml(chip)}</span>`).join("");
  const storeUrl = appStoreUrl(app.appId, app.storeRegion || app.country, app.storePath || app.appId);
  const landingLink = app.landing === false
    ? `<a class="chip chip-link" href="${storeUrl}" target="_blank" rel="noopener">前往下载</a>`
    : `<a class="chip chip-link" href="${landingUrl(app)}">查看广告页</a>`;
  const storeNote = storeNoteHtml(app);

  const iconHtml = app.hasIcon
    ? `<img class="product-icon" src="${app.icon}" alt="${attrTitle} 图标">`
    : renderIconMark(app);

  if (isPlan) {
    return `
<article class="product-card">
  <div class="product-top">
    <div class="product-id">
      ${iconHtml}
      <div class="product-title">
        <h3>${title}</h3>
        <p>${subtitle}</p>
      </div>
    </div>
    <span class="status ${statusClass}">${statusText}</span>
  </div>
  <p class="tagline">${escapeHtml(app.tagline)}</p>
  <p>${escapeHtml(app.description)} ${escapeHtml(UPDATE_NOTE)}</p>
  ${storeNote}<div class="chips">${chips}${landingLink}</div>
</article>`;
  }

  const wrappedIconHtml = isLive
    ? `<a class="store-icon-link" href="${appStoreUrl(app.appId, app.storeRegion || app.country, app.storePath || app.appId)}" target="_blank" rel="noopener" aria-label="前往 App Store 下载 ${title}">${iconHtml}</a>`
    : iconHtml;

  return `
<article class="product-card">
  <div class="product-top">
    <div class="product-id">
      ${wrappedIconHtml}
      <div class="product-title">
        <h3>${title}</h3>
        <p>${subtitle}</p>
      </div>
    </div>
    <span class="status ${statusClass}">${statusText}</span>
  </div>
  <p class="tagline">${escapeHtml(app.tagline)}</p>
  <p>${escapeHtml(app.description)} ${escapeHtml(UPDATE_NOTE)}</p>
  ${storeNote}<div class="chips">${chips}${landingLink}</div>
</article>`;
}

function renderAppCloud(apps) {
  return apps.map((app) => {
    const isLive = app.status === "live" && app.appId;
    const isPlan = app.status === "plan";
    const title = escapeHtml(app.name);
    const subtitle = escapeHtml(app.subtitle);

    const iconContent = app.hasIcon
      ? `<img src="${app.icon}" alt="">`
      : renderIconMark(app);

    if (isPlan) {
      return `<div class="app-tile ${app.tile}">${iconContent}<strong>${title}</strong><span>${subtitle}</span></div>`;
    }

    const link = isLive
      ? `href="${appStoreUrl(app.appId, app.storeRegion || app.country, app.storePath || app.appId)}" target="_blank" rel="noopener" aria-label="前往 App Store 下载 ${title}"`
      : "";
    const tag = isLive ? "a" : "div";

    return `<${tag} class="app-tile ${app.tile}" ${link}>${iconContent}<strong>${title}</strong><span>${subtitle}</span></${tag}>`;
  }).join("\n          ");
}

function joinNames(apps) {
  return apps.map((a) => a.name).join("、");
}

function renderMetrics(apps) {
  const liveCount = apps.filter((a) => a.status === "live").length;
  const reviewCount = apps.filter((a) => a.status === "review").length;
  const planCount = apps.filter((a) => a.status === "plan").length;
  const pendingCount = reviewCount + planCount;
  const totalCount = apps.length;

  let pendingText;
  if (pendingCount === 0) {
    pendingText = apps.some((app) => app.nonCnStore)
      ? "全部产品均已上线 App Store，部分需非大陆区 Apple ID"
      : "全部产品均已上线 App Store";
  } else if (reviewCount > 0 && planCount > 0) {
    pendingText = `${reviewCount} 个审核中、${planCount} 个上架准备中`;
  } else if (reviewCount > 0) {
    pendingText = "提交审核中，等待 App Store 放出下载页";
  } else {
    pendingText = "上架准备中，内容打磨与提审推进中";
  }

  return [
    `<div class="metric"><strong>${totalCount}</strong><span>初高中教育产品方向，覆盖英语与核心学科</span></div>`,
    `<div class="metric"><strong>${liveCount}</strong><span>已上线 App Store，点击产品图标可进入下载页</span></div>`,
    `<div class="metric"><strong>${pendingCount}</strong><span>${pendingText}</span></div>`,
    `<div class="metric"><strong>100%</strong><span>优先离线内容、本地学习记录、低依赖发布</span></div>`
  ].join("\n          ");
}

function renderRoadmap(apps) {
  const liveApps = apps.filter((a) => a.status === "live");
  const reviewApps = apps.filter((a) => a.status === "review");
  const planApps = apps.filter((a) => a.status === "plan");
  const pendingApps = [...reviewApps, ...planApps];
  const nonCnNames = joinNames(apps.filter((app) => app.nonCnStore));
  const regionNote = nonCnNames ? `其中 ${nonCnNames} 暂未在大陆区上架，请使用非大陆区 Apple ID 下载。` : "";

  const liveCard = liveApps.length > 0
    ? `<div class="road-card"><h3>${liveApps.length} 个已上线</h3><p>${joinNames(liveApps)} 已配置 App Store 下载页，点击图标即可直达。${regionNote}</p></div>`
    : `<div class="road-card"><h3>即将上线</h3><p>首批产品正在提审，公开下载页放出后立即在此更新。</p></div>`;

  let pendingCard;
  if (pendingApps.length === 0) {
    pendingCard = `<div class="road-card"><h3>矩阵已全部上线</h3><p>所有学科产品均可在 App Store 下载。${regionNote}</p></div>`;
  } else {
    const reviewPart = reviewApps.length > 0 ? `${joinNames(reviewApps)} 提交审核中` : "";
    const planPart = planApps.length > 0 ? `${joinNames(planApps)} 上架准备中` : "";
    const detail = [reviewPart, planPart].filter(Boolean).join("，");
    pendingCard = `<div class="road-card"><h3>${pendingApps.length} 个推进中</h3><p>${detail}，已纳入教育产品线，当前不放无效下载入口。</p></div>`;
  }

  const noteCard = `<div class="road-card"><h3>状态每日自动同步</h3><p>每天自动检测 App Store 公开页，上线后产品图标会自动切换为下载跳转，无需手动改文案。</p></div>`;

  return [liveCard, pendingCard, noteCard].join("\n          ");
}

async function main() {
  const cache = await readCache();
  const now = Date.now();

  if (now - cache.lastUpdate < MIN_UPDATE_INTERVAL && cache.contentHash) {
    console.log(`Skipping update: last update was ${Math.floor((now - cache.lastUpdate) / 60000)} minutes ago`);
    return;
  }

  try {
    const page = await fs.readFile(INDEX_PAGE, "utf8");
    const priorLiveIds = collectPriorLiveAppIds(page);

    const apps = await fetchAllAppStatus(priorLiveIds);
    const newHash = generateContentHash(apps);

    if (newHash === cache.contentHash && cache.apps.length > 0) {
      console.log("No changes detected in app status, skipping update");
      await writeCache({ ...cache, lastUpdate: now });
      return;
    }

    const liveCount = apps.filter((a) => a.status === "live").length;
    const reviewCount = apps.filter((a) => a.status === "review").length;
    const planCount = apps.filter((a) => a.status === "plan").length;

    console.log(`App status: ${liveCount} live, ${reviewCount} review, ${planCount} plan`);

    const withCloud = replaceGeneratedBlock(page, "CLOUD", renderAppCloud(apps));
    const withMetrics = replaceGeneratedBlock(withCloud, "METRICS", renderMetrics(apps));
    const withProducts = replaceGeneratedBlock(withMetrics, "PRODUCTS", apps.map(renderProductCard).join("\n\n          "));
    const withRoadmap = replaceGeneratedBlock(withProducts, "ROADMAP", renderRoadmap(apps));

    await fs.writeFile(INDEX_PAGE, withRoadmap);
    await writeCache({ lastUpdate: now, contentHash: newHash, apps });

    console.log(`Updated ${path.relative(ROOT, INDEX_PAGE)}`);
  } catch (error) {
    console.error(`Failed to update app status: ${error.message}`);

    if (cache.apps.length > 0) {
      console.log("Using cached data from previous successful update");
    } else {
      process.exitCode = 1;
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});