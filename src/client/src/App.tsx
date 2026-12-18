import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import {
Copy, Check, Dices, Download, Heart, ImagePlus, Loader2, Pencil,
RotateCcw, Sparkles, Trash2, X,
} from "lucide-react";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";

const FIELDS = actionFields<typeof Actions>();

type Work = ApiResponse<typeof api, "listWorks">["works"][number];
type Settings = Work["settings"];
type Orientation = Settings["orientation"];

interface Option { label: string; phrase: string }
interface Group { key: "character" | "hair" | "outfit" | "expression" | "pose" | "background" | "style"; title: string; options: Option[] }

const GROUPS: Group[] = [
  { key: "character", title: "角色", options: [
    { label: "少女", phrase: "十七八岁的东亚少女，清透自然妆，眼神明亮" },
    { label: "青年女子", phrase: "二十多岁的东亚青年女子，气质温婉" },
    { label: "御姐", phrase: "三十岁左右的成熟女性，气场强大，五官立体" },
    { label: "少年", phrase: "十七八岁的东亚少年，眉眼清秀，少年感十足" },
    { label: "青年男子", phrase: "二十多岁的东亚青年男子，轮廓分明" },
    { label: "大叔", phrase: "四十多岁的中年男性，沉稳儒雅，带一点胡茬" },
    { label: "老者", phrase: "白发苍苍的老者，皱纹里藏着故事，眼神慈祥" },
    { label: "精灵", phrase: "尖耳朵的精灵少女，肌肤如月光，异色瞳" },
    { label: "机械少女", phrase: "人形机械少女，面部是精致的人类五官，颈侧露出细密的机械关节" },
  ]},
  { key: "hair", title: "发型发色", options: [
    { label: "黑长直", phrase: "一头乌黑顺直的长发垂到腰际" },
    { label: "粉色双马尾", phrase: "粉色双马尾，发梢微卷，系着缎带" },
    { label: "银白短发", phrase: "利落的银白色短发，发尾带一点冰蓝" },
    { label: "栗色大波浪", phrase: "栗色大波浪长发，蓬松有光泽" },
    { label: "高马尾", phrase: "高高束起的马尾，碎发贴在脸侧" },
    { label: "发髻玉簪", phrase: "乌发挽成发髻，插一支白玉簪" },
    { label: "金色长卷发", phrase: "金色长卷发如瀑布般披散" },
    { label: "清爽寸头", phrase: "清爽的黑色寸头" },
    { label: "麻花辫", phrase: "一条粗麻花辫垂在肩前，编进几朵小花" },
  ]},
  { key: "outfit", title: "服装", options: [
    { label: "汉服", phrase: "月白色交领汉服，衣纹飘逸，系着丝绦" },
    { label: "旗袍", phrase: "墨绿色修身旗袍，盘扣精致，开衩恰到好处" },
    { label: "学院制服", phrase: "藏青色学院制服外套配百褶裙，系着领结" },
    { label: "机能风", phrase: "黑色机能风冲锋衣，绑带与口袋层次分明" },
    { label: "礼服长裙", phrase: "酒红色丝绒礼服长裙，裙摆拖地" },
    { label: "针织毛衣", phrase: "奶油色宽松针织毛衣，袖口盖过手背" },
    { label: "骑士铠甲", phrase: "擦得锃亮的骑士铠甲，肩甲雕着纹章，披深蓝斗篷" },
    { label: "西装", phrase: "剪裁合体的深灰色西装，内搭白衬衫" },
    { label: "街头卫衣", phrase: "oversize 连帽卫衣配工装裤，街头感拉满" },
    { label: "和服", phrase: "樱花纹样的振袖和服，腰封系成大蝴蝶结" },
  ]},
  { key: "expression", title: "表情", options: [
    { label: "浅笑", phrase: "唇角浅浅上扬，笑意温柔" },
    { label: "开怀大笑", phrase: "开怀大笑，眼睛弯成月牙" },
    { label: "冷峻", phrase: "神情冷峻，目光锐利，抿着唇" },
    { label: "沉思", phrase: "垂眸沉思，若有所想" },
    { label: "温柔注视", phrase: "温柔地注视着镜头，眼里有光" },
    { label: "惊讶", phrase: "微微睁大眼睛，带着惊讶与好奇" },
    { label: "闭眼享受", phrase: "闭着眼睛，神情放松享受" },
    { label: "傲娇", phrase: "下巴微抬，傲娇地别开视线，脸颊微红" },
  ]},
  { key: "pose", title: "姿势", options: [
    { label: "正面半身", phrase: "正面朝向镜头，肩颈线条舒展" },
    { label: "回眸", phrase: "身体侧转，回眸看向镜头" },
    { label: "托腮", phrase: "单手托腮，手肘撑在桌面上" },
    { label: "抱臂", phrase: "双臂环抱，站姿挺拔" },
    { label: "伸手向镜头", phrase: "一只手向镜头伸来，指尖带一点透视放大" },
    { label: "行走抓拍", phrase: "行走中被抓拍，衣摆与发丝被风带起" },
    { label: "倚墙", phrase: "慵懒地倚靠着墙，单腿微屈" },
    { label: "撑伞", phrase: "撑着一把透明雨伞，伞沿滴着水珠" },
  ]},
  { key: "background", title: "背景", options: [
    { label: "纯色影棚", phrase: "干净的纯色影棚背景，带一圈柔和的渐变光" },
    { label: "樱花街道", phrase: "樱花盛开的街道，花瓣在空中飘落" },
    { label: "雨夜霓虹", phrase: "雨夜的霓虹街道，湿地面倒映着彩色灯光" },
    { label: "图书馆", phrase: "高耸书架环绕的复古图书馆，暖黄台灯" },
    { label: "海边黄昏", phrase: "海边黄昏，晚霞把海面染成金红" },
    { label: "雪山", phrase: "雪山之巅，云海翻涌，天光清冷" },
    { label: "老茶馆", phrase: "木质老茶馆，窗棂透进斜阳，茶烟袅袅" },
    { label: "星空草原", phrase: "星空下的草原，银河横贯天际，萤火虫飞舞" },
    { label: "宫殿长廊", phrase: "古典宫殿的长廊，红柱金瓦，纵深感强烈" },
  ]},
  { key: "style", title: "画风", options: [
    { label: "写实摄影", phrase: "写实摄影，85mm 人像镜头，浅景深，皮肤质感真实" },
    { label: "日系动漫", phrase: "日系动漫插画，线条干净，赛璐璐上色" },
    { label: "水彩插画", phrase: "水彩插画，颜料晕染自然，纸纹可见" },
    { label: "古典油画", phrase: "古典油画，厚涂笔触，伦勃朗式明暗" },
    { label: "国风水墨", phrase: "国风水墨，留白写意，墨色浓淡相宜" },
    { label: "3D 渲染", phrase: "精致 3D 渲染，次表面散射皮肤，电影级打光" },
    { label: "像素风", phrase: "像素艺术，16-bit 游戏精灵质感，色块分明" },
    { label: "浮世绘", phrase: "浮世绘木刻版画，平面色块与流畅墨线" },
    { label: "赛博概念图", phrase: "赛博朋克概念设计图，霓虹边缘光，未来感" },
  ]},
];

const SLIDERS: { key: "lens" | "light" | "color" | "detail"; title: string; low: string; high: string }[] = [
  { key: "lens", title: "镜头距离", low: "面部特写", high: "全身远景" },
  { key: "light", title: "光线柔和度", low: "硬光强对比", high: "柔焦梦幻" },
  { key: "color", title: "色彩浓淡", low: "低饱和灰调", high: "高饱和浓烈" },
  { key: "detail", title: "细节密度", low: "极简留白", high: "极致繁复" },
];

const DEFAULTS: Settings = {
  character: GROUPS[0]!.options[0]!.phrase,
  hair: GROUPS[1]!.options[0]!.phrase,
  outfit: GROUPS[2]!.options[0]!.phrase,
  expression: GROUPS[3]!.options[0]!.phrase,
  pose: GROUPS[4]!.options[1]!.phrase,
  background: GROUPS[5]!.options[1]!.phrase,
  style: GROUPS[6]!.options[1]!.phrase,
  orientation: "portrait",
  lens: 35, light: 65, color: 55, detail: 50, extra: "",
};

interface Preset { name: string; note: string; settings: Settings }
function preset(name: string, note: string, picks: Record<string, string>, sliders: Partial<Settings>): Preset {
  const s: Settings = { ...DEFAULTS, ...sliders };
  for (const g of GROUPS) {
    const label = picks[g.key];
    const opt = g.options.find((o) => o.label === label);
    if (opt) s[g.key] = opt.phrase;
  }
  return { name, note, settings: s };
}
const PRESETS: Preset[] = [
  preset("樱花少女", "动漫 · 樱花街道", { character: "少女", hair: "黑长直", outfit: "学院制服", expression: "浅笑", pose: "回眸", background: "樱花街道", style: "日系动漫" }, { lens: 35, light: 70, color: 60, detail: 45 }),
  preset("雨夜霓虹", "写实 · 机能风", { character: "御姐", hair: "银白短发", outfit: "机能风", expression: "冷峻", pose: "撑伞", background: "雨夜霓虹", style: "写实摄影" }, { lens: 40, light: 30, color: 75, detail: 60 }),
  preset("水墨侠客", "水墨 · 汉服老者", { character: "老者", hair: "发髻玉簪", outfit: "汉服", expression: "沉思", pose: "抱臂", background: "雪山", style: "国风水墨" }, { lens: 55, light: 60, color: 15, detail: 35 }),
  preset("油画贵妇", "油画 · 礼服长裙", { character: "御姐", hair: "栗色大波浪", outfit: "礼服长裙", expression: "温柔注视", pose: "托腮", background: "图书馆", style: "古典油画" }, { lens: 30, light: 45, color: 50, detail: 80 }),
];

function bucket(v: number, phrases: [string, string, string, string]): string {
  if (v < 25) return phrases[0];
  if (v < 50) return phrases[1];
  if (v < 75) return phrases[2];
  return phrases[3];
}
function composePrompt(s: Settings): string {
  const parts = [
    `一幅人物画像：${s.character}`, s.hair, `身着${s.outfit}`, s.expression, s.pose,
    `背景是${s.background}`, `画风：${s.style}`,
    bucket(s.lens, ["面部极特写，五官占满画面", "头肩特写，面部为绝对焦点", "半身构图，人物与环境各占一半", "全身远景，人物融入大场景"]),
    bucket(s.light, ["硬光直射，阴影边缘锐利，强对比", "侧光造型，明暗过渡清晰", "柔光漫射，阴影轻柔，肤色通透", "雾面柔焦光晕，梦幻朦胧，几乎无硬阴影"]),
    bucket(s.color, ["低饱和灰调，近乎黑白的克制配色", "淡雅低饱和配色", "自然饱满的色彩", "高饱和浓烈色彩，视觉冲击强"]),
    bucket(s.detail, ["极简留白，画面元素很少", "简洁干净，少量点缀元素", "细节丰富，纹理与配饰刻画到位", "极致繁复，满画面精细纹理与装饰细节"]),
  ];
  if (s.extra.trim()) parts.push(s.extra.trim());
  parts.push("构图完整，主体清晰，高质量，画面中不要出现任何文字、水印或标志");
  return parts.join("，") + "。";
}

function labelOf(group: Group, phrase: string): string {
  return group.options.find((o) => o.phrase === phrase)?.label ?? "自定义";
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

export function App() {
  const queryClient = useQueryClient();
  const worksQuery = useQuery({ queryKey: ["works"], queryFn: () => api.listWorks({}) });
  const works = worksQuery.data?.works ?? [];

  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [title, setTitle] = useState("");
  const [titleDirty, setTitleDirty] = useState(false);
  const [current, setCurrent] = useState<Work | null>(null);
  const [detail, setDetail] = useState<Work | null>(null);
  const [favOnly, setFavOnly] = useState(false);
  const [notice, setNotice] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [renameText, setRenameText] = useState("");

  const prompt = useMemo(() => composePrompt(settings), [settings]);
  const autoTitle = `${labelOf(GROUPS[0]!, settings.character)} · ${labelOf(GROUPS[6]!, settings.style)}`;
  const effectiveTitle = titleDirty && title.trim() ? title.trim() : autoTitle;

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["works"] });

  const generate = useMutation({
    mutationFn: () => api.generateWork({ title: effectiveTitle, settings }),
    onSuccess: ({ work }) => {
      setCurrent(work);
      setNotice(`「${work.title}」已生成并存入画廊。`);
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "生成失败，请重试。"),
  });
  const toggleFav = useMutation({
    mutationFn: (id: number) => api.toggleFavorite({ id }),
    onSuccess: ({ id, favorite }) => {
      setDetail((d) => (d && d.id === id ? { ...d, favorite } : d));
      setCurrent((c) => (c && c.id === id ? { ...c, favorite } : c));
      invalidate();
    },
    onError: () => setNotice("收藏状态没存上，请重试。"),
  });
  const rename = useMutation({
    mutationFn: (args: { id: number; title: string }) => api.renameWork(args),
    onSuccess: ({ id, title: t }) => {
      setDetail((d) => (d && d.id === id ? { ...d, title: t } : d));
      setNotice(`已改名为「${t}」。`);
      invalidate();
    },
    onError: () => setNotice("改名没存上，请重试。"),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.deleteWork({ id }),
    onSuccess: ({ id }) => {
      setConfirmDeleteId(null);
      setDetail((d) => (d && d.id === id ? null : d));
      setCurrent((c) => (c && c.id === id ? null : c));
      setNotice("已删除这幅作品。");
      invalidate();
    },
    onError: () => setNotice("删除失败，请重试。"),
  });

  const doCopy = async (key: string, text: string) => {
    const ok = await copyText(text);
    setCopiedKey(ok ? key : "");
    setNotice(ok ? "提示词已复制，粘到任何生图工具都能复用。" : "复制没成功，长按提示词手动选取吧。");
    if (ok) window.setTimeout(() => setCopiedKey(""), 2000);
  };

  const randomize = () => {
    const s: Settings = { ...settings };
    for (const g of GROUPS) {
      const opt = g.options[Math.floor(Math.random() * g.options.length)];
      if (opt) s[g.key] = opt.phrase;
    }
    s.lens = Math.floor(Math.random() * 101);
    s.light = Math.floor(Math.random() * 101);
    s.color = Math.floor(Math.random() * 101);
    s.detail = Math.floor(Math.random() * 101);
    setSettings(s);
    setTitleDirty(false);
    setNotice("骰子摇好了，看看这套配方合不合眼缘。");
  };

  const loadRecipe = (w: Work) => {
    setSettings(w.settings);
    setCurrent(w);
    setTitleDirty(false);
    setDetail(null);
    setNotice(`已载入「${w.title}」的配方，改一两项就能再生一版。`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const aspect = settings.orientation === "portrait" ? "3 / 4" : settings.orientation === "square" ? "1 / 1" : "4 / 3";
  const shownWorks = favOnly ? works.filter((w) => w.favorite) : works;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main className="mx-auto max-w-6xl px-4 pb-32 lg:pb-16">
        <header className="flex items-end justify-between gap-3 pb-4 pt-5">
          <div>
            <h1 className="font-serif-sc text-3xl font-black tracking-wide">画像工房</h1>
            <p className="mt-1 text-sm text-[var(--dim)]">拨选项、推滑块，提示词实时成形，一键落笔成画。</p>
          </div>
          <button type="button" onClick={randomize} className="flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium">
            <Dices size={16} aria-hidden /> 随机配方
          </button>
        </header>

        {notice && (
          <p role="status" className="mb-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm">{notice}</p>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          {/* Canvas column */}
          <section aria-label="画布与提示词" className="lg:sticky lg:top-4 lg:self-start">
            <div className="overflow-hidden rounded-2xl bg-[var(--canvas)] shadow-lg">
              <div className="flex items-center justify-between px-4 py-2 text-[11px] tracking-[0.3em] text-[#a89a86]">
                <span className="hidden sm:inline">· · · · · · · ·</span>
                <span className="min-w-0 truncate whitespace-nowrap font-serif-sc text-xs tracking-widest">{effectiveTitle}</span>
                <span className="hidden sm:inline">· · · · · · · ·</span>
              </div>
              <div className="relative mx-auto w-full" style={{ aspectRatio: aspect, maxHeight: "62vh" }}>
                {generate.isPending ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-[#f2ead9]">
                    <Loader2 size={36} className="animate-spin" aria-hidden />
                    <p className="font-serif-sc text-lg">正在落笔…</p>
                    <p className="px-8 text-center text-sm text-[#a89a86]">生图需要一点时间，配方已经锁好，别重复点。</p>
                  </div>
                ) : current ? (
                  <img src={current.imageUrl} alt={current.title} className="absolute inset-0 h-full w-full object-contain" />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-8 text-center">
                    <span className="font-serif-sc text-7xl font-black text-[#3a2f26]">画</span>
                    <p className="text-sm leading-relaxed text-[#a89a86]">
                      画布还空着。挑好角色、服装与画风，
                      <br />点「生成画像」，第一幅就落在这里。
                    </p>
                  </div>
                )}
              </div>
              {current && !generate.isPending && (
                <div className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm text-[#f2ead9]">
                  <span className="min-w-0 truncate font-serif-sc">{current.title}</span>
                  <span className="flex shrink-0 gap-1">
                    <button type="button" aria-label={current.favorite ? "取消收藏当前作品" : "收藏当前作品"} onClick={() => toggleFav.mutate(current.id)} className="rounded-full p-2">
                      <Heart size={18} aria-hidden className={current.favorite ? "fill-[#d0523f] text-[#d0523f]" : ""} />
                    </button>
                    <a href={current.imageUrl} download={`${current.title}.png`} aria-label="下载当前作品" className="rounded-full p-2">
                      <Download size={18} aria-hidden />
                    </a>
                  </span>
                </div>
              )}
            </div>

            <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif-sc text-base font-bold">提示词</h2>
                <span className="text-xs text-[var(--dim)]">{prompt.length} 字 · 随选项实时更新</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed">{prompt}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => doCopy("live", prompt)} className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface2)] px-3.5 py-2 text-sm font-medium">
                  {copiedKey === "live" ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
                  {copiedKey === "live" ? "已复制" : "复制提示词"}
                </button>
                <label className="flex min-w-0 flex-1 items-center gap-2 text-sm">
                  <span className="shrink-0 text-[var(--dim)]">作品名</span>
                  <input
                    aria-label="作品名"
                    {...FIELDS.generateWork.title}
                    value={titleDirty ? title : autoTitle}
                    onChange={(e) => { setTitle(e.target.value); setTitleDirty(true); }}
                    className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
                  />
                </label>
              </div>
            </div>

            <button
              type="button"
              disabled={generate.isPending}
              onClick={() => generate.mutate()}
              className="mt-4 hidden w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-6 py-4 text-lg font-bold text-[var(--on-accent)] disabled:opacity-60 lg:flex"
            >
              {generate.isPending ? <Loader2 size={20} className="animate-spin" aria-hidden /> : <Sparkles size={20} aria-hidden />}
              {generate.isPending ? "生成中…" : "生成画像"}
            </button>
          </section>

          {/* Controls column */}
          <section aria-label="配方选项">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => { setSettings(p.settings); setTitleDirty(false); setNotice(`已套用预设「${p.name}」，再微调几项就是你的版本。`); }}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-left"
                >
                  <span className="font-serif-sc block text-sm font-bold">{p.name}</span>
                  <span className="block text-xs text-[var(--dim)]">{p.note}</span>
                </button>
              ))}
            </div>

            {GROUPS.map((g) => (
              <fieldset key={g.key} className="mt-5">
                <legend className="font-serif-sc text-base font-bold">{g.title}</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {g.options.map((o) => {
                    const active = settings[g.key] === o.phrase;
                    return (
                      <button
                        key={o.label}
                        type="button"
                        aria-pressed={active}
                        aria-label={`${g.title}：${o.label}`}
                        onClick={() => setSettings((s) => ({ ...s, [g.key]: o.phrase }))}
                        className={`rounded-full px-3.5 py-2 text-sm ${active ? "bg-[var(--accent)] font-bold text-[var(--on-accent)]" : "border border-[var(--border)] bg-[var(--surface)]"}`}
                      >
                        {o.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            <fieldset className="mt-5">
              <legend className="font-serif-sc text-base font-bold">画幅</legend>
              <div className="mt-2 flex gap-2">
                {([["portrait", "竖版 3:4"], ["square", "方版 1:1"], ["landscape", "横版 4:3"]] as [Orientation, string][]).map(([v, label]) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={settings.orientation === v}
                    aria-label={`画幅：${label}`}
                    onClick={() => setSettings((s) => ({ ...s, orientation: v }))}
                    className={`rounded-full px-3.5 py-2 text-sm ${settings.orientation === v ? "bg-[var(--accent)] font-bold text-[var(--on-accent)]" : "border border-[var(--border)] bg-[var(--surface)]"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="mt-6 space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              {SLIDERS.map((sl) => (
                <div key={sl.key}>
                  <div className="flex items-baseline justify-between">
                    <label htmlFor={`slider-${sl.key}`} className="font-serif-sc text-sm font-bold">{sl.title}</label>
                    <span className="text-xs text-[var(--dim)]">{settings[sl.key]}</span>
                  </div>
                  <input
                    id={`slider-${sl.key}`}
                    type="range" min={0} max={100} step={1}
                    value={settings[sl.key]}
                    onChange={(e) => setSettings((s) => ({ ...s, [sl.key]: Number(e.target.value) }))}
                    className="w-full py-1"
                  />
                  <div className="flex justify-between text-xs text-[var(--dim)]">
                    <span>{sl.low}</span><span>{sl.high}</span>
                  </div>
                </div>
              ))}
              <div>
                <label htmlFor="extra" className="font-serif-sc text-sm font-bold">补充描述（可选）</label>
                <textarea
                  id="extra"
                  {...FIELDS.generateWork.settings.extra}
                  value={settings.extra}
                  rows={2}
                  placeholder="比如：手里捧着一束向日葵，耳边别一朵栀子花"
                  onChange={(e) => setSettings((s) => ({ ...s, extra: e.target.value }))}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() => { setSettings(DEFAULTS); setTitleDirty(false); setNotice("配方已回到默认。"); }}
                className="flex items-center gap-1.5 text-sm text-[var(--dim)]"
              >
                <RotateCcw size={14} aria-hidden /> 重置配方
              </button>
            </div>
          </section>
        </div>

        {/* Gallery */}
        <section aria-label="作品画廊" className="mt-10">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-serif-sc text-2xl font-black">画廊 <span className="text-base font-medium text-[var(--dim)]">{works.length} 幅</span></h2>
            <div className="flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-1 text-sm">
              <button type="button" aria-pressed={!favOnly} onClick={() => setFavOnly(false)} className={`rounded-full px-3.5 py-1.5 ${!favOnly ? "bg-[var(--accent)] font-bold text-[var(--on-accent)]" : ""}`}>全部</button>
              <button type="button" aria-pressed={favOnly} onClick={() => setFavOnly(true)} className={`rounded-full px-3.5 py-1.5 ${favOnly ? "bg-[var(--accent)] font-bold text-[var(--on-accent)]" : ""}`}>收藏</button>
            </div>
          </div>

          {worksQuery.isPending ? (
            <p className="mt-6 text-sm text-[var(--dim)]">正在打开画廊…</p>
          ) : worksQuery.error ? (
            <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-sm">
              画廊没打开。
              <button type="button" onClick={() => worksQuery.refetch()} className="ml-2 font-bold text-[var(--accent)]">重试</button>
            </div>
          ) : shownWorks.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center">
              <ImagePlus size={28} className="mx-auto text-[var(--dim)]" aria-hidden />
              <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">
                {favOnly ? "还没有收藏的作品，点作品上的爱心就能收进来。" : "画廊还空着。生成的第一幅会自动存到这里，连配方和提示词一起。"}
              </p>
            </div>
          ) : (
            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {shownWorks.map((w) => (
                <li key={w.id} className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                  <button type="button" onClick={() => { setDetail(w); setRenameText(w.title); setConfirmDeleteId(null); }} aria-label={`查看作品 ${w.title}`} className="block w-full">
                    <img src={w.imageUrl} alt={w.title} loading="lazy" className="aspect-[3/4] w-full object-cover" />
                  </button>
                  <div className="p-3">
                    <p className="truncate font-serif-sc text-sm font-bold">{w.title}</p>
                    <p className="mt-0.5 text-xs text-[var(--dim)]">
                      {new Date(w.createdAt).toLocaleDateString("zh-CN")} · {labelOf(GROUPS[6]!, w.settings.style)}
                    </p>
                    <div className="mt-2 flex items-center gap-1">
                      <button type="button" aria-label={w.favorite ? `取消收藏 ${w.title}` : `收藏 ${w.title}`} onClick={() => toggleFav.mutate(w.id)} className="rounded-full p-1.5">
                        <Heart size={16} aria-hidden className={w.favorite ? "fill-[var(--accent)] text-[var(--accent)]" : "text-[var(--dim)]"} />
                      </button>
                      <button type="button" onClick={() => loadRecipe(w)} className="rounded-full border border-[var(--border)] bg-[var(--surface2)] px-2.5 py-1 text-xs font-medium">载入配方</button>
                      <button type="button" aria-label={`复制 ${w.title} 的提示词`} onClick={() => doCopy(`w${w.id}`, w.prompt)} className="rounded-full p-1.5 text-[var(--dim)]">
                        {copiedKey === `w${w.id}` ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      {/* Mobile generate bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border)] bg-[var(--surface)]/95 px-4 pt-3 pb-safe backdrop-blur lg:hidden">
        <button
          type="button"
          disabled={generate.isPending}
          onClick={() => generate.mutate()}
          className="mb-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-6 py-3.5 text-lg font-bold text-[var(--on-accent)] disabled:opacity-60"
        >
          {generate.isPending ? <Loader2 size={20} className="animate-spin" aria-hidden /> : <Sparkles size={20} aria-hidden />}
          {generate.isPending ? "生成中…" : `生成画像 · ${effectiveTitle}`}
        </button>
      </div>

      {/* Detail overlay */}
      {detail && (
        <div className="fixed inset-0 z-30 overflow-y-auto bg-black/70 p-4 pb-safe" role="dialog" aria-modal="true" aria-label={`作品 ${detail.title}`}>
          <div className="mx-auto my-4 max-w-lg overflow-hidden rounded-2xl bg-[var(--surface)] text-[var(--text)]">
            <div className="flex items-center justify-between gap-2 px-4 py-3">
              <h3 className="min-w-0 truncate font-serif-sc text-lg font-bold">{detail.title}</h3>
              <button type="button" aria-label="关闭详情" onClick={() => setDetail(null)} className="rounded-full p-2"><X size={20} aria-hidden /></button>
            </div>
            <img src={detail.imageUrl} alt={detail.title} className="max-h-[55vh] w-full object-contain bg-[var(--canvas)]" />
            <div className="p-4">
              <p className="text-xs text-[var(--dim)]">
                {new Date(detail.createdAt).toLocaleString("zh-CN")} · {GROUPS.map((g) => labelOf(g, detail.settings[g.key])).join(" / ")}
              </p>
              <p className="mt-3 rounded-xl bg-[var(--surface2)] p-3 text-sm leading-relaxed">{detail.prompt}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => doCopy("detail", detail.prompt)} className="flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3.5 py-2 text-sm font-medium">
                  {copiedKey === "detail" ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />} 复制提示词
                </button>
                <button type="button" onClick={() => loadRecipe(detail)} className="rounded-full border border-[var(--border)] px-3.5 py-2 text-sm font-medium">载入配方再生</button>
                <a href={detail.imageUrl} download={`${detail.title}.png`} className="flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3.5 py-2 text-sm font-medium">
                  <Download size={15} aria-hidden /> 下载图片
                </a>
                <button type="button" onClick={() => toggleFav.mutate(detail.id)} className="flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3.5 py-2 text-sm font-medium">
                  <Heart size={15} aria-hidden className={detail.favorite ? "fill-[var(--accent)] text-[var(--accent)]" : ""} />
                  {detail.favorite ? "已收藏" : "收藏"}
                </button>
              </div>
              <form
                className="mt-4 flex items-center gap-2"
                onSubmit={(e) => { e.preventDefault(); if (renameText.trim()) rename.mutate({ id: detail.id, title: renameText.trim() }); }}
              >
                <label htmlFor="rename" className="shrink-0 text-sm text-[var(--dim)]">改名</label>
                <input id="rename" {...FIELDS.renameWork.title} value={renameText} onChange={(e) => setRenameText(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
                <button type="submit" disabled={!renameText.trim() || rename.isPending} className="flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent)] px-3.5 py-2 text-sm font-bold text-[var(--on-accent)] disabled:opacity-50">
                  <Pencil size={14} aria-hidden /> 保存
                </button>
              </form>
              {confirmDeleteId === detail.id ? (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--accent)] p-3 text-sm">
                  <span className="flex-1">确定删除这幅？删了就找不回来了。</span>
                  <button type="button" onClick={() => remove.mutate(detail.id)} disabled={remove.isPending} className="rounded-full bg-[var(--accent)] px-3.5 py-1.5 font-bold text-[var(--on-accent)]">确定删除</button>
                  <button type="button" onClick={() => setConfirmDeleteId(null)} className="rounded-full border border-[var(--border)] px-3.5 py-1.5">先留着</button>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmDeleteId(detail.id)} className="mt-4 flex items-center gap-1.5 text-sm text-[var(--accent)]">
                  <Trash2 size={15} aria-hidden /> 删除这幅作品
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
