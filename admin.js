/* ============================================================
   DARK STORE | لوحة التحكم (Admin Panel)
   Vanilla JS فقط + Supabase JS SDK
   ============================================================ */

// ⚠️ ضع هنا بيانات مشروعك من Supabase (Settings -> API -> Project URL & Anon Key)
const SUPABASE_URL = "https://YOUR-PROJECT.supabase.co";
const SUPABASE_ANON_KEY = "YOUR-ANON-KEY";

// ⚠️ بيانات الدخول موجودة في index.html (أول سطر سكربت) — غيّرها من هناك
const ADMIN_USER = (window.ADMIN_LOGIN && window.ADMIN_LOGIN.user) || "admin";
const ADMIN_PASS = (window.ADMIN_LOGIN && window.ADMIN_LOGIN.pass) || "admin123";

// تهيئة Supabase محمية — لو فشلت لأي سبب لا ينهار باقي الملف
let supabase = null;
try {
  supabase = window.supabase
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;
} catch (e) {
  console.warn("Supabase init failed:", e);
  supabase = null;
}
const SUPABASE_READY =
  supabase && !SUPABASE_URL.includes("YOUR-PROJECT") && !SUPABASE_ANON_KEY.includes("YOUR-ANON");

/* ==================== أدوات مساعدة ==================== */
function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function fmt(n) {
  return n == null || n === "" ? "—" : Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
}
function fmtDate(d) {
  try { return new Date(d).toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" }); }
  catch (e) { return "—"; }
}
function sectionLabel(s) {
  if (s === "pubg") return "ببجي";
  if (s === "programming") return "برمجة";
  return "فري فاير";
}
function statusLabel(s) {
  if (s === "shipped") return "تم الشحن ✅";
  if (s === "cancelled") return "ملغي ❌";
  return "قيد الانتظار ⏳";
}

/* ==================== الجلسة ==================== */
function isLogged() { return localStorage.getItem("darkstore_admin") === "1"; }

function showApp(logged) {
  document.getElementById("login-screen").classList.toggle("hidden", logged);
  document.getElementById("dashboard").classList.toggle("hidden", !logged);
}

function refreshAll() {
  loadOrders();
  loadPayments();
  loadGames();
}
window.__initAdmin = refreshAll;

/* ==================== تسجيل الدخول / الخروج ==================== */
// doLogin يستخدم من onsubmit في index.html — حتى لو فشل أي إعداد آخر، الدخول يعمل
function doLogin(e) {
  e.preventDefault();
  const user = document.getElementById("login-user").value.trim();
  const pass = document.getElementById("login-pass").value;
  const err = document.getElementById("login-error");
  try {
    if (user === ADMIN_USER && pass === ADMIN_PASS) {
      localStorage.setItem("darkstore_admin", "1");
      err.textContent = "";
      showApp(true);
      refreshAll();
    } else {
      err.textContent = "❌ بيانات الدخول غير صحيحة";
    }
  } catch (ex) {
    console.error(ex);
    err.textContent = "⚠️ حدث خطأ غير متوقع — افتح F12 وأرسل لنا رسالة الخطأ";
  }
  return false;
}

function bindAuth() {
  document.getElementById("logout-btn").addEventListener("click", () => {
    localStorage.removeItem("darkstore_admin");
    showApp(false);
    document.getElementById("login-user").value = "";
    document.getElementById("login-pass").value = "";
  });
}

/* ==================== التنقل بين التبويبات ==================== */
function bindTabs() {
  document.querySelectorAll(".tab-btn[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      document.getElementById("tab-" + btn.dataset.tab).classList.add("active");

      if (btn.dataset.tab === "orders") loadOrders();
      if (btn.dataset.tab === "payments") loadPayments();
      if (btn.dataset.tab === "games") loadGames();
    });
  });
}

/* ==================== الطلبات ==================== */
async function loadOrders() {
  const list = document.getElementById("orders-list");
  list.innerHTML = `<div class="empty-note">⏳ جارٍ تحميل الطلبات...</div>`;
  try {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    renderOrders(data || []);
  } catch (err) {
    console.error(err);
    list.innerHTML = `<div class="empty-note">❌ تعذر تحميل الطلبات — تأكد من بيانات Supabase وملف supabase-setup.sql</div>`;
  }
}

function renderOrders(orders) {
  const list = document.getElementById("orders-list");
  if (!orders.length) {
    list.innerHTML = `<div class="empty-note">لا توجد طلبات بعد 📭</div>`;
    return;
  }
  list.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>التاريخ</th><th>العميل</th><th>اللعبة</th><th>العرض</th>
            <th>ID اللاعب</th><th>المبلغ</th><th>الإيصال</th><th>الحالة</th><th>إجراءات</th>
          </tr>
        </thead>
        <tbody>
          ${orders.map(orderRow).join("")}
        </tbody>
      </table>
    </div>`;
}

function orderRow(o) {
  return `
    <tr>
      <td>${fmtDate(o.created_at)}</td>
      <td><b>${esc(o.customer)}</b></td>
      <td>${esc(o.game_title)}</td>
      <td>${esc(o.offer_title)}</td>
      <td dir="ltr">${esc(o.player_id)}</td>
      <td><b>${fmt(o.amount)} ج.م</b></td>
      <td>
        ${o.receipt_url
          ? `<button class="receipt-btn" onclick="viewReceipt('${esc(o.receipt_url)}')">👁 عرض</button>`
          : "—"}
      </td>
      <td><span class="badge ${esc(o.status)}">${statusLabel(o.status)}</span></td>
      <td>
        <button class="mini-btn pending"   onclick="setStatus('${o.id}','pending')">⏳</button>
        <button class="mini-btn shipped"   onclick="setStatus('${o.id}','shipped')">✅</button>
        <button class="mini-btn cancelled" onclick="setStatus('${o.id}','cancelled')">❌</button>
        <button class="mini-btn danger"    onclick="deleteOrder('${o.id}')">🗑</button>
      </td>
    </tr>`;
}

async function setStatus(id, status) {
  try {
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) throw error;
    loadOrders();
  } catch (err) {
    alert("خطأ في تحديث الحالة: " + err.message);
  }
}

async function deleteOrder(id) {
  if (!confirm("هل تريد حذف هذا الطلب نهائيًا؟")) return;
  try {
    const { error } = await supabase.from("orders").delete().eq("id", id);
    if (error) throw error;
    loadOrders();
  } catch (err) {
    alert("خطأ في الحذف: " + err.message);
  }
}

/* ==================== عرض الإيصال ==================== */
function viewReceipt(url) {
  document.getElementById("modal-img").src = url;
  document.getElementById("receipt-modal").classList.remove("hidden");
}
function closeModal() {
  document.getElementById("receipt-modal").classList.add("hidden");
}

/* ==================== أرقام الدفع ==================== */
async function loadPayments() {
  const list = document.getElementById("payments-list");
  list.innerHTML = `<div class="empty-note">⏳ جارٍ تحميل أرقام الدفع...</div>`;
  try {
    const { data, error } = await supabase.from("payments").select("*").order("created_at");
    if (error) throw error;
    if (!data || !data.length) {
      list.innerHTML = `<div class="empty-note">لا توجد أرقام دفع — شغّل ملف supabase-setup.sql أولاً</div>`;
      return;
    }
    list.innerHTML = data.map(paymentCard).join("");
  } catch (err) {
    console.error(err);
    list.innerHTML = `<div class="empty-note">❌ تعذر تحميل الأرقام</div>`;
  }
}

function paymentCard(p) {
  const icons = { vodafone: "📱", orange: "🍊", instapay: "🏦" };
  return `
    <div class="card pay-card">
      <div style="display:flex;align-items:center;gap:12px;">
        <span class="pay-icon">${icons[p.name] || "💳"}</span>
        <span class="pay-label">${esc(p.label)}</span>
      </div>
      <div class="game-edit-row" style="margin-bottom:0;">
        <input class="in" id="pl-${p.id}" value="${esc(p.label)}" placeholder="الاسم الظاهر" />
        <input class="in" id="pn-${p.id}" value="${esc(p.number)}" placeholder="الرقم" dir="ltr" style="min-width:160px;" />
        <button class="admin-btn small" onclick="savePayment('${p.id}')">💾 حفظ</button>
      </div>
    </div>`;
}

async function savePayment(id) {
  const label = document.getElementById("pl-" + id).value.trim();
  const number = document.getElementById("pn-" + id).value.trim();
  if (!label || !number) return alert("املأ الاسم والرقم");
  try {
    const { error } = await supabase.from("payments").update({ label, number }).eq("id", id);
    if (error) throw error;
    alert("✅ تم حفظ الرقم");
    loadPayments();
  } catch (err) {
    alert("خطأ في الحفظ: " + err.message);
  }
}

/* ==================== الألعاب والأسعار ==================== */
async function loadGames() {
  const list = document.getElementById("games-list");
  list.innerHTML = `<div class="empty-note">⏳ جارٍ تحميل الألعاب...</div>`;
  try {
    const [gRes, oRes] = await Promise.all([
      supabase.from("games").select("*").order("created_at"),
      supabase.from("offers").select("*").order("created_at")
    ]);
    if (gRes.error) throw gRes.error;
    if (oRes.error) throw oRes.error;

    const games = (gRes.data || []).map((g) => ({
      ...g,
      offers: (oRes.data || []).filter((o) => o.game_id === g.id)
    }));
    renderGamesAdmin(games);
  } catch (err) {
    console.error(err);
    list.innerHTML = `<div class="empty-note">❌ تعذر تحميل الألعاب</div>`;
  }
}

function renderGamesAdmin(games) {
  const list = document.getElementById("games-list");
  if (!games.length) {
    list.innerHTML = `<div class="empty-note">لا توجد ألعاب — أضف لعبة جديدة من الزر بالأعلى</div>`;
    return;
  }
  list.innerHTML = games.map(gameCard).join("");
}

function gameCard(g) {
  const offersHtml = (g.offers || []).map((o) => offerRow(o)).join("") ||
    `<div class="offer-row"><span class="panel-note">لا توجد عروض لهذه اللعبة — أضف عرضًا من الأسفل</span></div>`;

  return `
    <div class="card game-card">
      <div class="game-card-head">
        <span class="game-emoji">${esc(g.emoji)}</span>
        <h3>${esc(g.name)}</h3>
        <span class="section-tag ${esc(g.section)}">${sectionLabel(g.section)}</span>
      </div>

      <div class="game-edit-row">
        <input class="in" id="gn-${g.id}" value="${esc(g.name)}" placeholder="اسم اللعبة" />
        <input class="in emoji-in" id="ge-${g.id}" value="${esc(g.emoji)}" placeholder="ايموجي" />
        <select class="in" id="gs-${g.id}">
          <option value="free_fire" ${g.section === "free_fire" ? "selected" : ""}>فري فاير</option>
          <option value="pubg" ${g.section === "pubg" ? "selected" : ""}>ببجي</option>
          <option value="programming" ${g.section === "programming" ? "selected" : ""}>برمجة</option>
        </select>
        <input class="in" id="gw-${g.id}" value="${esc(g.whatsapp)}" placeholder="رقم واتساب" dir="ltr" />
        <button class="admin-btn small" onclick="saveGame('${g.id}')">💾 حفظ بيانات اللعبة</button>
        <button class="admin-btn small danger" onclick="deleteGame('${g.id}')">🗑 حذف اللعبة</button>
      </div>

      <div class="offers-list">${offersHtml}</div>

      <div class="add-offer-row">
        <input class="in" id="ot-${g.id}" placeholder="اسم العرض (مثال: 60 شده)" />
        <input class="in emoji-in" id="oe-${g.id}" value="🎁" placeholder="ايموجي" />
        <input class="in num-in" id="ob-${g.id}" type="number" placeholder="السعر الأساسي" />
        <input class="in num-in" id="od-${g.id}" type="number" placeholder="الخصم %" value="5.88" />
        <input class="in num-in" id="op-${g.id}" type="number" placeholder="السعر النهائي" />
        <button class="admin-btn small" onclick="addOffer('${g.id}')">➕ إضافة عرض</button>
      </div>
    </div>`;
}

function offerRow(o) {
  return `
    <div class="offer-row">
      <input class="in emoji-in" id="ef-${o.id}" value="${esc(o.emoji)}" placeholder="ايموجي" />
      <input class="in" id="tf-${o.id}" value="${esc(o.title)}" placeholder="العنوان" />
      <input class="in num-in" id="bf-${o.id}" type="number" value="${o.base_price}" />
      <input class="in num-in" id="df-${o.id}" type="number" value="${o.discount}" />
      <input class="in num-in" id="pf-${o.id}" type="number" value="${o.price}" />
      <button class="admin-btn small" onclick="saveOffer('${o.id}')">💾 حفظ</button>
      <button class="admin-btn small danger" onclick="deleteOffer('${o.id}')">🗑</button>
    </div>`;
}

async function saveGame(id) {
  const name = document.getElementById("gn-" + id).value.trim();
  const emoji = document.getElementById("ge-" + id).value.trim();
  const section = document.getElementById("gs-" + id).value;
  const whatsapp = document.getElementById("gw-" + id).value.trim();
  if (!name) return alert("اكتب اسم اللعبة");
  try {
    const { error } = await supabase.from("games").update({ name, emoji, section, whatsapp }).eq("id", id);
    if (error) throw error;
    loadGames();
  } catch (err) {
    alert("خطأ: " + err.message);
  }
}

async function deleteGame(id) {
  if (!confirm("حذف اللعبة وكل عروضها؟")) return;
  try {
    const { error } = await supabase.from("games").delete().eq("id", id);
    if (error) throw error;
    loadGames();
  } catch (err) {
    alert("خطأ: " + err.message);
  }
}

async function addOffer(gameId) {
  const title = document.getElementById("ot-" + gameId).value.trim();
  const emoji = document.getElementById("oe-" + gameId).value.trim() || "🎁";
  const base_price = document.getElementById("ob-" + gameId).value;
  const discount = document.getElementById("od-" + gameId).value;
  const price = document.getElementById("op-" + gameId).value;
  if (!title) return alert("اكتب اسم العرض");
  if (base_price === "" || price === "") return alert("اكتب السعر الأساسي والنهائي");

  try {
    const { error } = await supabase.from("offers").insert({
      game_id: gameId, title, emoji,
      base_price: Number(base_price),
      discount: discount === "" ? 0 : Number(discount),
      price: Number(price)
    });
    if (error) throw error;
    loadGames();
  } catch (err) {
    alert("خطأ: " + err.message);
  }
}

async function saveOffer(id) {
  const title = document.getElementById("tf-" + id).value.trim();
  const emoji = document.getElementById("ef-" + id).value.trim() || "🎁";
  const base_price = document.getElementById("bf-" + id).value;
  const discount = document.getElementById("df-" + id).value;
  const price = document.getElementById("pf-" + id).value;
  if (!title) return alert("اكتب اسم العرض");

  try {
    const { error } = await supabase.from("offers").update({
      title, emoji,
      base_price: Number(base_price),
      discount: discount === "" ? 0 : Number(discount),
      price: Number(price)
    }).eq("id", id);
    if (error) throw error;
    loadGames();
  } catch (err) {
    alert("خطأ: " + err.message);
  }
}

async function deleteOffer(id) {
  if (!confirm("حذف هذا العرض؟")) return;
  try {
    const { error } = await supabase.from("offers").delete().eq("id", id);
    if (error) throw error;
    loadGames();
  } catch (err) {
    alert("خطأ: " + err.message);
  }
}

async function saveNewGame() {
  const name = document.getElementById("ng-name").value.trim();
  const emoji = document.getElementById("ng-emoji").value.trim() || "🎮";
  const section = document.getElementById("ng-section").value;
  const whatsapp = document.getElementById("ng-whatsapp").value.trim() || "201204733638";
  if (!name) return alert("اكتب اسم اللعبة");

  try {
    const { error } = await supabase.from("games").insert({ name, emoji, section, whatsapp });
    if (error) throw error;
    document.getElementById("new-game-form").classList.add("hidden");
    document.getElementById("ng-name").value = "";
    loadGames();
  } catch (err) {
    alert("خطأ: " + err.message);
  }
}

/* ==================== التشغيل ==================== */
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("new-game-btn").addEventListener("click", () => {
    document.getElementById("new-game-form").classList.toggle("hidden");
  });

  document.getElementById("modal-close").addEventListener("click", closeModal);
  document.getElementById("receipt-modal").addEventListener("click", (e) => {
    if (e.target.id === "receipt-modal") closeModal();
  });

  bindAuth();
  bindTabs();

  if (isLogged()) {
    showApp(true);
    refreshAll();
  } else {
    showApp(false);
  }
});
