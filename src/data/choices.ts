import { figmaStill, stills } from "./asset-mapping";
import type { ChoiceId, SequenceId } from "@/types/movie";

type Option = { id: string; title: string; detail?: string; image: string; next: SequenceId };
export const choices: Record<ChoiceId, { title: string; options: readonly [Option, Option] }> = {
  c1: { title: "หมวยจะทำยังไงดี?", options: [
    { id: "enter-dumpling-shop", title: "เข้าร้านเกี๊ยว", image: figmaStill("enter-dumpling-shop"), next: "s2" },
    { id: "return-to-dorm", title: "กลับหอ", image: stills.dorm, next: "s1b" },
  ] },
  c2: { title: "หลังออกจากวัดลามะ หมวยจะไปไหนต่อ?", options: [
    { id: "wangfujing", title: "หวังฝูจิ่ง", image: figmaStill("wangfujing"), next: "s5a" },
    { id: "summer-palace", title: "Summer Palace", image: figmaStill("summer-palace"), next: "s5b" },
  ] },
  c3: { title: "หมวยจะไปสัมผัสจีนในมุมไหนต่อ?", options: [
    { id: "nanluoguxiang", title: "หนานหลัวกู่เซี่ยง", detail: "ชมสถาปัตยกรรมและลองอาหาร", image: figmaStill("hutong-arrival"), next: "s6a" },
    { id: "tsinghua", title: "มหาวิทยาลัยชิงหัว", detail: "พบเพื่อนนักศึกษาและเล่นปาหิมะ", image: figmaStill("tsinghua-arrival"), next: "s6b" },
  ] },
};
