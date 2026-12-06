import { optLocalized, optText, optUuid, safeUrl } from '@/lib/academy-api';

export function parseLessonBody(body: Record<string, unknown>) {
  const title = optText(body.title, 255);
  if (!title) return { error: 'عنوان الدرس مطلوب' } as const;
  const categoryId = optUuid(body.categoryId);
  if (categoryId === undefined) return { error: 'التصنيف غير صالح' } as const;
  const videoUrl = safeUrl(body.videoUrl);
  if (videoUrl === undefined) return { error: 'رابط الفيديو غير صالح' } as const;
  return {
    value: {
      title: { ar: title },
      categoryId,
      introduction: optLocalized(body.introduction),
      materialsDescription: optLocalized(body.materialsDescription),
      manufacturingSteps: optLocalized(body.manufacturingSteps),
      temperature: optText(body.temperature, 50),
      mixingTime: optText(body.mixingTime, 50),
      targetPh: optText(body.targetPh, 20),
      commonMistakes: optLocalized(body.commonMistakes),
      tips: optLocalized(body.tips),
      safetyInstructions: optLocalized(body.safetyInstructions),
      videoUrl,
      isPublished: body.isPublished === true,
      isFree: body.isFree !== false,
    },
  } as const;
}
