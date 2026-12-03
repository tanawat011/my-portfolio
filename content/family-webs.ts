import type { Text } from "./site";

/**
 * The VTX family webs: "เว็บในเครือ VTX" / "More from VTX" (owner, 3 Dec 2026: "ทุกเว็บมันน่าจะต้องมีแบบ เว็บในเครือ";
 * "5 เว็บรวม Portfolio").
 *
 * ⚠ The same list, in the same order and with the same names, lives in all five VTX webs: VTX Labs, VTX Studio,
 * Mindloop, VTX CraftCV and this one (tanawat.dev). They change together: edit one, edit all five. It is not in
 * vtx-kit for now. Every web shows the four others; the four VTX webs also show the maker line (FAMILY_MAKER), which
 * is this site, so it's left out here.
 *
 * Plain links, same tab, no tracking parameters. `th`: the site's Thai page, linked from Thai pages only where the
 * site has one (checked 3 Dec 2026: Studio, Mindloop and Files are English at / and Thai at /th; Labs and CraftCV are
 * English only). VTX Files joined the list on 3 Dec 2026 (the owner: "เพิ่ม"). Only public webs; never anything private, never the owner's employer.
 */
export interface FamilyWeb {
  id: string;
  name: string;
  url: string;
  th?: string;
  line: Text;
}

export const FAMILY_HEADING: Text = { en: "More from VTX", th: "เว็บในเครือ VTX" };

export const FAMILY_WEBS: readonly FamilyWeb[] = [
  { id: "labs", name: "VTX Labs", url: "https://vtxlabs.app", line: { th: "เครื่องมือฟรีในเบราว์เซอร์ และแอปของ VTX", en: "Free tools in your browser, and the VTX apps" } },
  { id: "studio", name: "VTX Studio", url: "https://studio.vtxlabs.app", th: "https://studio.vtxlabs.app/th", line: { th: "รับทำระบบหลังบ้าน เว็บ และแอปมือถือ", en: "Back-office systems, web apps and mobile apps, made to order" } },
  { id: "mindloop", name: "Mindloop", url: "https://mindloop.vtxlabs.app", th: "https://mindloop.vtxlabs.app/th", line: { th: "ทวนพื้นฐาน fullstack แบบเห็นภาพ", en: "Fullstack basics you can watch and play with" } },
  { id: "craftcv", name: "VTX CraftCV", url: "https://craftcv.vtxlabs.app", line: { th: "เขียน CV ในเบราว์เซอร์ ไม่ต้องมีบัญชี", en: "Write your CV in your browser, no account" } },
  { id: "files", name: "VTX Files", url: "https://files.vtxlabs.app", th: "https://files.vtxlabs.app/th", line: { th: "รวม แยก บีบ PDF และแปลงรูปในเบราว์เซอร์ ไม่อัปโหลดไฟล์", en: "PDF and image tools in your browser, nothing uploaded" } },
];

/** The maker line the four VTX webs show. This site is the maker, so it doesn't show it. */
export const FAMILY_MAKER: FamilyWeb = { id: "portfolio", name: "Tanawat Pinthongpan", url: "https://tanawat.dev", line: { th: "คนทำเว็บและแอป VTX ทั้งหมด", en: "who makes every VTX web and app" } };

/** Where a family link goes from a page in `lang`: the Thai page from a Thai page, where there is one. */
export const familyHref = (w: FamilyWeb, lang: "en" | "th") => (lang === "th" && w.th ? w.th : w.url);
