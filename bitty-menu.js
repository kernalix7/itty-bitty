// itty bitty · GitHub Pages share dialog
// 원본 프로젝트 © 2018 Nicholas Jitkoff, MIT (저장소 LICENSE 참조)
import { el, loadScript } from "./bitty.js?pages=1";

const currentLink = () => document.getElementById("canonical")?.href || location.href;
const ko = navigator.language?.startsWith("ko");
const tr = (korean, english) => ko ? korean : english;

// 편집기의 .menu는 평소 숨겨진 드롭다운 전용이다. 공유 창은 별도 이름을 사용한다.
function installStyles() {
  if (document.getElementById("ib-share-style")) return;
  document.head.append(el("style#ib-share-style", {textContent: STYLE}));
}

const STYLE = [
  'dialog.ib-share{box-sizing:border-box;position:fixed;inset:0;margin:auto;padding:0;width:min(26rem,94vw);max-width:94vw;max-height:88vh;max-height:88dvh;overflow:auto;border:1px solid #8c94a570;border-radius:16px;background:var(--background-color,#fff);color:var(--text-color,#20242c);box-shadow:0 18px 68px #0811284d;font:16px/1.45 system-ui,sans-serif}',
  'dialog.ib-share:not([open]){display:none}dialog.ib-share[open]{display:block}',
  'dialog.ib-share::backdrop{background:rgba(8,16,34,.43)}',
  '.ib-share .ib-panel{display:grid;gap:14px;padding:20px;min-width:0}',
  '.ib-share .ib-head{display:flex;align-items:center;justify-content:space-between;gap:8px}',
  '.ib-share h2{font:700 20px/1.2 system-ui,sans-serif;margin:0}',
  '.ib-share button,.ib-share a{display:inline-flex;justify-content:center;align-items:center;box-sizing:border-box;border:1px solid #8c94a570;border-radius:9px;color:inherit;background:transparent;text-decoration:none;cursor:pointer;padding:9px 10px;min-height:42px;font:600 14px/1.3 system-ui,sans-serif}',
  '.ib-share .ib-close{min-width:42px;font-size:22px;padding:0}',
  '.ib-share .ib-primary{background:#194cb8;color:white;border-color:transparent}',
  '.ib-share :is(button,a):hover{box-shadow:inset 0 0 0 1px currentColor}',
  '.ib-share :is(button,a,input):focus-visible{outline:3px solid #5088ff;outline-offset:2px}',
  '.ib-share input.ib-url{box-sizing:border-box;display:block;min-width:0;width:100%;font:16px/1.4 system-ui,sans-serif;padding:10px;margin:0;color:inherit;border:1px solid #8c94a590;border-radius:8px;background:#8798b017}',
  '.ib-share .ib-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
  '.ib-share .ib-status{margin:0;min-height:1.4em;overflow-wrap:anywhere;font-size:14px}',
  '.ib-share .ib-extras{display:flex;flex-wrap:wrap;gap:8px;border-top:1px solid #8c94a54d;padding-top:12px}',
  '.ib-share .ib-extras>*{font-size:13px;flex:auto;min-height:36px}',
  'dialog.ib-share.ib-qr{width:fit-content}.ib-share canvas{display:block;width:min(78vw,65vh,640px);max-width:100%;height:auto;border-radius:6px}'
].join("\n");

function button(label, action, cls = "") {
  return el("button", {type:"button", className:cls, onclick:action, textContent:label});
}

function popup(id, title, content, onClose) {
  installStyles();
  const dialog = el("dialog.ib-share", {id});
  if (id === "ib-qr") dialog.classList.add("ib-qr");
  dialog.setAttribute("aria-labelledby", id + "-title");
  const close = button("×", () => dialog.close(), "ib-close");
  close.setAttribute("aria-label", tr("닫기","Close"));
  const heading = el("h2", {id:id+"-title", textContent:title});
  const panel = el("div.ib-panel", el("div.ib-head", heading, close), ...content);
  dialog.append(panel);
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    dialog.remove();
    onClose?.();
  }, {once:true});
  document.body.append(dialog);
  try {
    dialog.showModal();
    if (getComputedStyle(dialog).display === "none") throw new Error("Hidden dialog");
    return dialog;
  } catch (error) {
    if (dialog.open) dialog.close();
    dialog.remove();
    throw error;
  }
}

async function copyURL(input, status) {
  try {
    await navigator.clipboard.writeText(input.value);
  } catch {
    // 모달 바깥의 임시 입력칸은 비활성화되므로 창 안의 링크를 선택한다.
    if (!input.isConnected) return;
    input.focus();
    input.select();
    let copied = false;
    try { copied = document.execCommand("copy"); } catch {}
    if (!copied) {
      status.textContent = tr("선택된 링크를 직접 복사하세요.", "Copy the selected link manually.");
      return;
    }
  }
  status.textContent = tr("링크를 복사했습니다.", "Link copied.");
}

let qrLibrary;
export class Menu {
  constructor(button) { this.button = button; }

  async makeQR(url = currentLink(), parent = null) {
    if (document.querySelector("#ib-qr[open]")) return;
    if (new TextEncoder().encode(url).length > 2953) {
      alert(tr("한 개의 QR 코드에 담기엔 링크가 너무 깁니다.", "This link is too long for one QR code."));
      return;
    }
    try {
      qrLibrary ??= loadScript("./js/qrious.min.js").catch(error => {
        qrLibrary = undefined;
        throw error;
      });
      await qrLibrary;
      if ((parent && !parent.open) || document.querySelector("#ib-qr[open]")) return;
      const canvas = el("canvas");
      canvas.setAttribute("aria-label", tr("공유 링크 QR 코드","QR code for this link"));
      new window.QRious({element:canvas, background:"white", foreground:"black",
        size:1100, padding:128, level:"L", value:url});
      popup("ib-qr",tr("QR 코드","QR code"),[canvas]);
    } catch {
      alert(tr("QR 코드를 만들지 못했습니다. 링크를 복사해 주세요.", "Unable to generate QR. Please copy the link."));
    }
  }

  show(info) {
    if (document.querySelector("#ib-share[open]")) return;
    const url = currentLink();
    const field = el("input.ib-url", {type:"text", readOnly:true, value:url, dir:"ltr"});
    field.setAttribute("aria-label", tr("공유 링크", "Share link"));
    field.onclick = () => field.select();
    const status = el("p.ib-status");
    status.setAttribute("role","status");
    status.textContent = tr("링크를 아는 사람은 내용을 볼 수 있습니다.", "Anyone with this link can read its contents.");
    let dialog;
    const actions = el("div.ib-grid",
      button(tr("링크 복사","Copy link"), () => copyURL(field,status), "ib-primary"),
      button(tr("QR 코드","QR code"), () => this.makeQR(url, dialog)));
    const body = [field, actions];
    if (typeof navigator.share === "function") {
      body.push(button(tr("기기에서 공유","Share via device"), async () => {
        try {
          await navigator.share({title:document.title, url});
        } catch (error) {
          if (error.name !== "AbortError")
            status.textContent = tr("공유를 열지 못했습니다. 링크를 복사해 주세요.", "Sharing unavailable. Please copy the link.");
        }
      }));
    }
    const extra = el("div.ib-extras");
    const target = encodeURIComponent(url);
    for (const [label,href] of [
      [tr("문자","Message"), "sms:?body="+target],
      [tr("이메일","Email"), "mailto:?body="+target],
      ["X", "https://twitter.com/intent/tweet?url="+target]
    ]) {
      extra.append(el("a",{textContent:label, href, rel:"noopener noreferrer",target:"_blank"}));
    }
    if (!info) extra.append(el("a",{textContent:"itty bitty", href:"https://github.com/kernalix7/itty-bitty", rel:"noopener noreferrer",target:"_blank"}));
    body.push(status, extra);
    try {
      dialog = popup("ib-share",tr("공유","Share"),body,() => this.button?.classList.remove("open"));
      this.button?.classList.add("open");
    } catch {
      window.prompt(tr("아래 링크를 복사하세요.", "Copy this link."),url);
    }
  }
}
