import { createCn } from "cn/config";

/**
 * Sınıf birleştirici. Tasarım ölçeğindeki özel adlar (globals.css) tanıtılır; yoksa `text-subhead`
 * bir renk sanılır ve `text-foreground` ile birleşirken yazı boyutu silinir.
 */
export const cn = createCn({
  extend: {
    theme: {
      text: ["title", "headline", "body", "subhead", "footnote", "caption"],
      radius: ["control", "card", "surface"],
      shadow: ["surface", "float", "raised"],
    },
  },
});
