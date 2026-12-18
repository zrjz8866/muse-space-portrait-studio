import { defineAction, z, type ActionsModule } from "@hatch/space-sdk";
import { desc, eq } from "drizzle-orm";
import * as schema from "./schema";

const settingsSchema = z.object({
  character: z.string().trim().min(1).max(120),
  hair: z.string().trim().min(1).max(120),
  outfit: z.string().trim().min(1).max(160),
  expression: z.string().trim().min(1).max(120),
  pose: z.string().trim().min(1).max(160),
  background: z.string().trim().min(1).max(160),
  style: z.string().trim().min(1).max(200),
  orientation: z.enum(["portrait", "square", "landscape"]),
  lens: z.number().int().min(0).max(100),
  light: z.number().int().min(0).max(100),
  color: z.number().int().min(0).max(100),
  detail: z.number().int().min(0).max(100),
  extra: z.string().trim().max(300).default(""),
});

type Settings = z.infer<typeof settingsSchema>;

function bucket(v: number, phrases: [string, string, string, string]): string {
  if (v < 25) return phrases[0];
  if (v < 50) return phrases[1];
  if (v < 75) return phrases[2];
  return phrases[3];
}

function composePrompt(s: Settings): string {
  const lens = bucket(s.lens, [
    "面部极特写，五官占满画面",
    "头肩特写，面部为绝对焦点",
    "半身构图，人物与环境各占一半",
    "全身远景，人物融入大场景",
  ]);
  const light = bucket(s.light, [
    "硬光直射，阴影边缘锐利，强对比",
    "侧光造型，明暗过渡清晰",
    "柔光漫射，阴影轻柔，肤色通透",
    "雾面柔焦光晕，梦幻朦胧，几乎无硬阴影",
  ]);
  const color = bucket(s.color, [
    "低饱和灰调，近乎黑白的克制配色",
    "淡雅低饱和配色",
    "自然饱满的色彩",
    "高饱和浓烈色彩，视觉冲击强",
  ]);
  const detail = bucket(s.detail, [
    "极简留白，画面元素很少",
    "简洁干净，少量点缀元素",
    "细节丰富，纹理与配饰刻画到位",
    "极致繁复，满画面精细纹理与装饰细节",
  ]);
  const parts = [
    `一幅人物画像：${s.character}`,
    s.hair,
    `身着${s.outfit}`,
    s.expression,
    s.pose,
    `背景是${s.background}`,
    `画风：${s.style}`,
    lens,
    light,
    color,
    detail,
  ];
  if (s.extra) parts.push(s.extra);
  parts.push("构图完整，主体清晰，高质量，画面中不要出现任何文字、水印或标志");
  return parts.join("，") + "。";
}

const workSchema = z.object({
  id: z.number(),
  title: z.string(),
  imageUrl: z.string(),
  prompt: z.string(),
  settings: settingsSchema,
  favorite: z.boolean(),
  createdAt: z.string(),
});

function toWork(row: typeof schema.works.$inferSelect): z.infer<typeof workSchema> {
  let settings: Settings;
  try {
    settings = settingsSchema.parse(JSON.parse(row.settingsJson));
  } catch {
    settings = {
      character: row.title, hair: "—", outfit: "—", expression: "—", pose: "—",
      background: "—", style: "—", orientation: "portrait",
      lens: 50, light: 50, color: 50, detail: 50, extra: "",
    };
  }
  return {
    id: row.id,
    title: row.title,
    imageUrl: row.imageUrl,
    prompt: row.prompt,
    settings,
    favorite: row.favorite === 1,
    createdAt: row.createdAt.toISOString(),
  };
}

export const Actions = {
  listWorks: defineAction({
    description: "列出画廊里全部已保存的画像作品，最新在前。",
    request: z.object({}),
    response: z.object({ works: z.array(workSchema) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.works).orderBy(desc(schema.works.id)).limit(200);
      return { works: rows.map(toWork) };
    },
  }),

  generateWork: defineAction({
    description: "按当前选项与滑块配方生成一幅画像，保存进画廊并返回作品与所用提示词。",
    request: z.object({
      title: z.string().trim().min(1).max(60),
      settings: settingsSchema,
    }),
    response: z.object({ work: workSchema }),
    async handler(ctx, args) {
      const prompt = composePrompt(args.settings);
      let media;
      try {
        media = await ctx.tool.generate_media(prompt, { orientation: args.settings.orientation });
      } catch {
        throw new Error("这次没生成出来，稍等片刻再点一次生成。");
      }
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .insert(schema.works)
        .values({
          title: args.title,
          blobKey: media.blobKey,
          imageUrl: media.url,
          prompt,
          settingsJson: JSON.stringify(args.settings),
        })
        .returning();
      if (!row) throw new Error("作品保存失败，请重试。");
      ctx.invalidateQueries();
      return { work: toWork(row) };
    },
  }),

  toggleFavorite: defineAction({
    description: "收藏或取消收藏一幅作品。",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ id: z.number(), favorite: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [row] = await db.select().from(schema.works).where(eq(schema.works.id, args.id)).limit(1);
      if (!row) throw new Error("这幅作品已经不在画廊里了。");
      const next = row.favorite === 1 ? 0 : 1;
      await db.update(schema.works).set({ favorite: next }).where(eq(schema.works.id, args.id));
      ctx.invalidateQueries();
      return { id: args.id, favorite: next === 1 };
    },
  }),

  renameWork: defineAction({
    description: "给一幅作品改名。",
    request: z.object({ id: z.number().int().positive(), title: z.string().trim().min(1).max(60) }),
    response: z.object({ id: z.number(), title: z.string() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.update(schema.works).set({ title: args.title }).where(eq(schema.works.id, args.id));
      ctx.invalidateQueries();
      return { id: args.id, title: args.title };
    },
  }),

  deleteWork: defineAction({
    description: "删除一幅作品及其图片。",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [row] = await db.select().from(schema.works).where(eq(schema.works.id, args.id)).limit(1);
      if (row) {
        await db.delete(schema.works).where(eq(schema.works.id, args.id));
        await ctx.blobs.delete(row.blobKey).catch(() => undefined);
      }
      ctx.invalidateQueries();
      return { id: args.id };
    },
  }),
} satisfies ActionsModule;
