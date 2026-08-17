"use client";

import { useEffect, useState } from "react";

/* ===== 札データ（検証済み・変更しないこと） ===== */
type Card = {
  id: number;
  kimariji: string;
  kami: string;
  shimo: string;
  lines: string[];
  author: string;
};

const FUDA: Card[] = [
  { id: 87, kimariji: "む", kami: "村雨の露もまだひぬ真木の葉に", shimo: "霧立ちのぼる秋の夕暮",
    lines: ["きりたちの", "ぼるあきの", "ゆふぐれ"], author: "寂蓮法師" },
  { id: 18, kimariji: "す", kami: "住の江の岸による波よるさへや", shimo: "夢の通ひ路人めよくらむ",
    lines: ["ゆめのかよ", "ひぢひとめ", "よくらむ"], author: "藤原敏行朝臣" },
  { id: 57, kimariji: "め", kami: "めぐりあひて見しやそれともわかぬ間に", shimo: "雲がくれにし夜半の月かな",
    lines: ["くもがくれ", "にしよはの", "つきかな"], author: "紫式部" },
  { id: 22, kimariji: "ふ", kami: "吹くからに秋の草木のしをるれば", shimo: "むべ山風を嵐といふらむ",
    lines: ["むべやまか", "ぜをあらし", "といふらむ"], author: "文屋康秀" },
  { id: 70, kimariji: "さ", kami: "さびしさに宿を立ち出でてながむれば", shimo: "いづこも同じ秋の夕暮",
    lines: ["いづこも", "おなじあきの", "ゆふぐれ"], author: "良暹法師" },
  { id: 81, kimariji: "ほ", kami: "ほととぎす鳴きつる方をながむれば", shimo: "ただ有明の月ぞ残れる",
    lines: ["ただありあ", "けのつきぞ", "のこれる"], author: "後徳大寺左大臣" },
  { id: 77, kimariji: "せ", kami: "瀬をはやみ岩にせかるる滝川の", shimo: "われても末に逢はむとぞ思ふ",
    lines: ["われても", "すゑにあはむ", "とぞおもふ"], author: "崇徳院" },
];

const ORDER = ["む", "す", "め", "ふ", "さ", "ほ", "せ"];
const POINT = 10;
const KEY = "fudar-eats-v1";

/* 取り札は縦2行で表示する。lines（3行分割）は変更せず、
   連結してから下句の七七で割り直す。七枚すべて1行目が7字で揃う。 */
const BREAK = 7;
const toriLines = (card: Card) => {
  const kana = card.lines.join("");
  return [kana.slice(0, BREAK), kana.slice(BREAK)];
};

type Save = { points: number; learned: number[]; best: number | null };
const EMPTY: Save = { points: 0, learned: [], best: null };

const shuffle = (a: Card[]) =>
  a.map((v) => [Math.random(), v] as const).sort((x, y) => x[0] - y[0]).map((v) => v[1]);

export default function FudarEats() {
  const [screen, setScreen] = useState<"home" | "quiz" | "result">("home");
  const [save, setSave] = useState<Save>(EMPTY);
  const [canSave, setCanSave] = useState(true);

  const [deck, setDeck] = useState<Card[]>([]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [ms, setMs] = useState(0);
  const [hit, setHit] = useState(0);
  const [gained, setGained] = useState(0);
  const [newly, setNewly] = useState(0);
  const [total, setTotal] = useState(0);
  const [t0, setT0] = useState(0);
  const [qStart, setQStart] = useState(0);

  /* localStorage は必ずマウント後に読む（SSR との不一致を避ける） */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setSave({ ...EMPTY, ...JSON.parse(raw) });
    } catch {
      setCanSave(false);
    }
  }, []);

  const persist = (next: Save) => {
    setSave(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      setCanSave(false);
    }
  };

  const begin = () => {
    setDeck(shuffle(FUDA.slice()));
    setIdx(0); setHit(0); setGained(0); setNewly(0); setPicked(null);
    const now = Date.now();
    setT0(now); setQStart(now);
    setScreen("quiz");
  };

  const answer = (kana: string) => {
    if (picked) return;
    setPicked(kana);
    setMs(Date.now() - qStart);
    const card = deck[idx];
    if (kana === card.kimariji) {
      setHit((h) => h + 1);
      setGained((g) => g + POINT);
      const learned = save.learned.includes(card.id) ? save.learned : [...save.learned, card.id];
      if (learned.length > save.learned.length) setNewly((n) => n + 1);
      persist({ ...save, points: save.points + POINT, learned });
    }
  };

  const forward = () => {
    if (idx >= 6) {
      const sec = Date.now() - t0;
      setTotal(sec);
      const full = hit === 7;
      if (full && (save.best === null || sec < save.best)) persist({ ...save, best: sec });
      setScreen("result");
    } else {
      setIdx((i) => i + 1);
      setPicked(null);
      setQStart(Date.now());
    }
  };

  /* キーボード 1〜7 でも回答できる（PC でのデモ用） */
  useEffect(() => {
    if (screen !== "quiz") return;
    const onKey = (e: KeyboardEvent) => {
      const i = "1234567".indexOf(e.key);
      if (i >= 0 && !picked) answer(ORDER[i]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const card = deck[idx];
  const correct = picked !== null && card && picked === card.kimariji;

  const hint = !canSave
    ? "この端末では記録が残りません"
    : save.learned.length === 0
    ? "まずは一枚から。七問続けて出します"
    : save.learned.length === 7
    ? "七枚制覇。あとは速さを削るだけ"
    : "七問を続けて出します";

  return (
    <div className="fe">
      <style>{CSS}</style>

      {screen === "home" && (
        <section className="fe-screen">
          <p className="fe-eyebrow">Fudar Eats</p>
          <h1 className="fe-title fe-mincho">
            むすめ<em>ふさ</em>ほせ<br />七枚を、体に入れる。
          </h1>
          <p className="fe-lede">
            取り札を見て、決まり字を答える。<br />
            一字決まりの七枚だけ、迷わず手が出るまで。
          </p>

          <div className="fe-stats">
            <div className="fe-stat"><span>覚えた札</span><b>{save.learned.length}<i>/ 7</i></b></div>
            <div className="fe-stat"><span>累計ポイント</span><b>{save.points}<i>pt</i></b></div>
            <div className="fe-stat"><span>最速記録</span><b>{save.best ? <>{(save.best / 1000).toFixed(1)}<i>秒</i></> : "—"}</b></div>
          </div>

          <div className="fe-foot">
            <button className="fe-btn" onClick={begin}>はじめる</button>
            <p className="fe-hint">{hint}</p>
          </div>
        </section>
      )}

      {screen === "quiz" && card && (
        <section className="fe-screen">
          <div className="fe-bar">
            <p className="fe-count"><b>{idx + 1}</b> / 7</p>
            <button className="fe-quit" onClick={() => setScreen("home")}>やめる</button>
          </div>
          <div className="fe-progress"><i style={{ width: `${(idx / 7) * 100}%` }} /></div>

          <div className="fe-stage">
            <div className="fe-fuda fe-mincho">
              {toriLines(card).map((l, i) => <p key={i}>{l}</p>)}
            </div>
          </div>

          <div className="fe-kanas">
            {ORDER.map((k) => {
              let cls = "fe-kana";
              if (picked) {
                if (k === card.kimariji) cls += " fe-right";
                else if (k === picked) cls += " fe-wrong";
              }
              return (
                <button key={k} className={cls} disabled={!!picked}
                  aria-label={`決まり字 ${k}`} onClick={() => answer(k)}>
                  {k}
                </button>
              );
            })}
          </div>

          <div className="fe-reveal">
            {picked && (
              <>
                <div className="fe-verdict">
                  <span className={`fe-mark ${correct ? "fe-o" : "fe-x"}`}>{correct ? "正解" : "お手つき"}</span>
                  {correct && <span className="fe-pt">+{POINT}pt</span>}
                  <span className="fe-ms">{(ms / 1000).toFixed(2)}秒</span>
                </div>
                <div className="fe-poem fe-mincho">
                  <p className="fe-km">
                    <span className="fe-k">{card.kimariji}</span>
                    <span className="fe-km-label">決まり字</span>
                  </p>
                  <p>{card.kami}</p>
                  <p>{card.shimo}</p>
                  <small>{card.author}</small>
                </div>
              </>
            )}
          </div>

          <div className="fe-foot">
            {picked && (
              <button className="fe-btn" onClick={forward}>
                {idx === 6 ? "結果を見る" : "次へ"}
              </button>
            )}
          </div>
        </section>
      )}

      {screen === "result" && (
        <section className="fe-screen">
          <p className="fe-eyebrow">結果</p>
          <div className="fe-score">
            <p className="fe-num fe-mincho">{hit}<i>/ 7</i></p>
            <p className="fe-cap">
              {hit === 7
                ? save.best === total ? "全問正解 — 最速記録を更新" : "全問正解"
                : newly > 0 ? `新しく ${newly} 枚 覚えた`
                : "取れなかった札を、もう一周"}
            </p>
          </div>
          <div className="fe-stats">
            <div className="fe-stat"><span>獲得ポイント</span><b>{gained}<i>pt</i></b></div>
            <div className="fe-stat"><span>かかった時間</span><b>{(total / 1000).toFixed(1)}<i>秒</i></b></div>
            <div className="fe-stat"><span>覚えた札</span><b>{save.learned.length}<i>/ 7</i></b></div>
          </div>
          <div className="fe-foot fe-col">
            <button className="fe-btn" onClick={begin}>もう一度</button>
            <button className="fe-btn fe-ghost" onClick={() => setScreen("home")}>ホームへ</button>
          </div>
        </section>
      )}
    </div>
  );
}

const CSS = `
.fe{--sumi:#12151d;--tatami:#1c2130;--line:#2c3346;--washi:#F5F0E3;--washi-edge:#DED5BE;
 --shu:#E24B3A;--kin:#D2A73C;--ink:#171821;--muted:#7F89A3;--ok:#4FB286;
 background:var(--sumi);color:var(--washi);min-height:100dvh;display:flex;justify-content:center;
 font-family:"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic",YuGothic,"Noto Sans JP",sans-serif;}
.fe *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.fe-screen{width:100%;max-width:440px;padding:20px 18px 32px;display:flex;flex-direction:column;min-height:100dvh}
.fe-mincho{font-family:"Hiragino Mincho ProN","Yu Mincho",YuMincho,"Noto Serif JP",serif}
.fe-eyebrow{font-size:11px;letter-spacing:.32em;color:var(--muted);text-transform:uppercase;margin:0}
.fe-btn{display:block;width:100%;border:0;border-radius:2px;padding:16px;font-family:inherit;
 font-size:16px;font-weight:600;letter-spacing:.08em;background:var(--shu);color:#fff;cursor:pointer;transition:opacity .15s}
.fe-btn:hover{opacity:.88}
.fe-ghost{background:transparent;color:var(--muted);border:1px solid var(--line)}
.fe-btn:focus-visible,.fe-kana:focus-visible{outline:2px solid var(--kin);outline-offset:3px}
.fe-title{margin:38px 0 6px;font-size:34px;font-weight:400;letter-spacing:.06em;line-height:1.25}
.fe-title em{font-style:normal;color:var(--shu)}
.fe-lede{color:var(--muted);font-size:13px;line-height:1.9;margin:0 0 34px}
.fe-stats{border-top:1px solid var(--line)}
.fe-stat{display:flex;align-items:baseline;justify-content:space-between;padding:15px 0;border-bottom:1px solid var(--line)}
.fe-stat span{font-size:12px;letter-spacing:.14em;color:var(--muted)}
.fe-stat b{font-family:"Hiragino Mincho ProN","Yu Mincho",serif;font-size:26px;font-weight:400}
.fe-stat b i{font-style:normal;font-size:13px;color:var(--muted);margin-left:3px}
.fe-foot{margin-top:auto;padding-top:24px}
.fe-col{display:flex;flex-direction:column;gap:9px}
.fe-hint{text-align:center;color:var(--muted);font-size:11px;letter-spacing:.1em;margin:14px 0 0}
.fe-bar{display:flex;justify-content:space-between;align-items:center;padding-bottom:14px}
.fe-count{font-size:12px;letter-spacing:.2em;color:var(--muted);margin:0}
.fe-count b{color:var(--washi);font-size:15px}
.fe-quit{background:none;border:0;color:var(--muted);font-size:12px;font-family:inherit;cursor:pointer;padding:4px}
.fe-progress{height:2px;background:var(--line);margin-bottom:26px}
.fe-progress i{display:block;height:100%;background:var(--shu);transition:width .35s}
.fe-stage{display:flex;justify-content:center;padding:6px 0 26px}
.fe-fuda{background:linear-gradient(160deg,var(--washi) 0%,var(--washi-edge) 100%);color:var(--ink);
 width:210px;height:270px;border-radius:3px;box-shadow:0 18px 40px rgba(0,0,0,.55);
 display:flex;flex-direction:column;align-items:center;justify-content:center;
 writing-mode:vertical-rl;padding:22px 16px}
.fe-fuda p{flex:0 0 auto;margin:0 9px;font-size:23px;line-height:1.4;letter-spacing:.12em}
.fe-kanas{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.fe-kana{aspect-ratio:3/4;border:1px solid var(--line);background:var(--tatami);color:var(--washi);
 border-radius:2px;cursor:pointer;font-family:"Hiragino Mincho ProN","Yu Mincho",serif;font-size:21px;
 display:flex;align-items:center;justify-content:center;transition:background .12s,border-color .12s}
.fe-kana:hover:not(:disabled){border-color:var(--muted)}
.fe-kana:disabled{cursor:default}
.fe-right{background:var(--shu);border-color:var(--shu);color:#fff}
.fe-wrong{background:transparent;border-color:var(--line);color:var(--muted);text-decoration:line-through}
.fe-reveal{margin-top:22px;min-height:176px}
.fe-km{display:flex;align-items:baseline;gap:9px;margin-bottom:9px}
.fe-km .fe-k{font-size:26px;line-height:1}
.fe-km-label{font-family:"Hiragino Sans","Yu Gothic",sans-serif;font-size:10px;letter-spacing:.24em;color:var(--muted)}
.fe-verdict{display:flex;align-items:baseline;gap:12px;margin-bottom:12px}
.fe-mark{font-size:15px;letter-spacing:.2em}
.fe-o{color:var(--ok)}
.fe-x{color:var(--shu)}
.fe-pt{color:var(--kin);font-size:13px}
.fe-ms{margin-left:auto;color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums}
.fe-poem{border-left:2px solid var(--shu);padding-left:14px}
.fe-poem p{margin:0 0 5px;font-size:16px;line-height:1.75;letter-spacing:.04em}
.fe-k{color:var(--shu)}
.fe-poem small{color:var(--muted);font-size:11px;letter-spacing:.14em}
.fe-score{text-align:center;padding:52px 0 14px}
.fe-num{font-size:76px;line-height:1;color:var(--kin);margin:0}
.fe-num i{font-style:normal;font-size:20px;color:var(--muted);margin-left:4px}
.fe-cap{color:var(--muted);font-size:12px;letter-spacing:.24em;margin:12px 0 0}
@media (prefers-reduced-motion:reduce){.fe *{transition:none!important}}
`;
