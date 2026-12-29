const ctx = () => SillyTavern.getContext();
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
let last = [], quiet = false;

const size = (n) => (n <= 200 ? '✅ กำลังดี' : n <= 400 ? '⚠️ ค่อนข้างยาว ลองตัดคำซ้ำ' : '❗ ยาวมาก ลองแยกเป็นหลาย entry');
const GUIDE = `<details style="margin:8px 0"><summary><b>📘 มือใหม่ทำ Lorebook (ค่าแนะนำคร่าวๆ)</b></summary>
  <p><b>1 entry = 1 เรื่อง</b> เช่น ตัวละคร 1 คน หรือสถานที่ 1 แห่ง ประมาณ 50–200 tokens</p>
  <p><b>เขียนให้อ่านเดี่ยวๆ รู้เรื่อง</b> ใส่ชื่อให้ชัด ไม่เขียนแค่ "เขา" หรือ "ที่นั่น"</p>
  <p><b>คีย์เวิร์ด</b> ใช้ชื่อหรือคำเฉพาะ 2–5 คำ ใส่ทั้งไทยและอังกฤษ เลี่ยงคำทั่วไป เช่น "บ้าน" "เรียน"</p>
  <p><b>🔵 ส่งตลอด</b> เฉพาะกฎหลักของเรื่อง พยายามรวมไม่เกินราว 500–800 tokens · <b>🟢 คีย์เวิร์ด</b> ใช้กับที่เหลือ</p>
  <p><b>Scan Depth</b> เริ่มที่ 2–4</p>
  <p><b>ตัวอย่าง</b><br>คีย์: คิน, Kin<br>เนื้อหา: คิน นักศึกษาปี 3 ปากร้ายแต่ขี้ห่วง พูดกู-มึงกับเพื่อน</p>
</details>`;

async function show() {
  const c = ctx();
  const rows = await Promise.all(last.map(async (e) => ({ e, n: await c.getTokenCountAsync(e.content || '') })));
  rows.sort((a, b) => b.n - a.n);
  const total = rows.reduce((s, r) => s + r.n, 0);
  const items = rows.map(({ e, n }) => `<details style="margin:8px 0;padding:8px;border:1px solid var(--SmartThemeBorderColor);border-radius:10px">
    <summary>${e.constant ? '🔵' : '🟢'} <b>${esc(e.comment || e.key?.join(', ') || 'ไม่มีชื่อ')}</b> · ~${n} tokens<br><small>${size(n)}</small></summary>
    <small>เล่ม: ${esc(e.world || '-')}<br>${e.constant ? 'ส่งตลอด' : `คีย์เวิร์ด: ${esc(e.key?.join(', ') || '-')}`}</small>
    <div style="white-space:pre-wrap">${esc(e.content || '')}</div></details>`).join('');
  const body = rows.length
    ? `<p>ส่งไป ${rows.length} entry รวมประมาณ <b>${total} tokens</b><br><small>เรียงจากกินมากไปน้อย · 🔵 ส่งตลอด · 🟢 ไม่ได้ตั้งส่งตลอด</small></p>${items}`
    : '<p>ยังไม่มีข้อมูล ลองส่งข้อความหาบอทก่อน (ถ้าส่งแล้วยังว่าง แปลว่ารอบนั้นไม่มี entry ถูกเรียก)</p>';
  c.callGenericPopup(`<div style="text-align:left"><h3>🔍 ส่อง Lorebook</h3>${GUIDE}${body}
    <hr><small>ตัวไหนกินเยอะ: ย่อเนื้อหา · ตัวไหนโผล่โดยไม่เกี่ยว: แก้คีย์เวิร์ด · 🔵 ที่ไม่จำเป็น: เปลี่ยนเป็น 🟢</small></div>`,
    c.POPUP_TYPE.TEXT, '', { wide: true, large: true, allowVerticalScrolling: true });
}

jQuery(() => {
  const c = ctx();
  $('#extensionsMenu').append('<div id="lv_open" class="list-group-item flex-container flexGap5 interactable" tabindex="0"><i class="fa-solid fa-magnifying-glass"></i><span>ส่อง Lorebook</span></div>');
  $('#lv_open').on('click', show);
  c.eventSource.on(c.eventTypes.GENERATION_STARTED, (type, opts, dryRun) => {
    if (dryRun) return;
    quiet = type === 'quiet';
    if (!quiet) last = [];
  });
  c.eventSource.on(c.eventTypes.WORLD_INFO_ACTIVATED, (entries) => { if (!quiet) last = [...entries]; });
  c.eventSource.on(c.eventTypes.CHAT_CHANGED, () => { last = []; });
});
