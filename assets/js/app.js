/* =========================================================
   حامد الخطيب — interaction layer
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const root = document.documentElement;

  /* ---------- theme ---------- */
  const themeToggle = $("#theme-toggle");
  const metaTheme = $('meta[name="theme-color"]');
  const STORAGE_KEY = "hk-theme";

  function applyTheme(theme, persist) {
    if (theme === "dark") {
      root.setAttribute("data-theme", "dark");
      if (metaTheme) metaTheme.setAttribute("content", "#131311");
    } else {
      root.removeAttribute("data-theme");
      if (metaTheme) metaTheme.setAttribute("content", "#f3eee4");
    }
    if (themeToggle) themeToggle.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, theme); } catch (e) { /* ignore */ }
    }
  }

  let initialTheme = "light";
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "dark" || saved === "light") initialTheme = saved;
  } catch (e) { /* ignore */ }
  applyTheme(initialTheme, false);

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next, true);
    });
  }

  /* ---------- mobile menu ---------- */
  const menuToggle = $("#menu-toggle");
  const nav = $("#site-nav");

  function closeMenu() {
    document.body.classList.remove("menu-open");
    if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");
  }

  if (menuToggle && nav) {
    menuToggle.addEventListener("click", () => {
      const open = document.body.classList.toggle("menu-open");
      menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$("a", nav).forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("click", (event) => {
      if (!document.body.classList.contains("menu-open")) return;
      const header = $(".site-header");
      if (header && !header.contains(event.target)) closeMenu();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 980) closeMenu();
    });
  }

  /* ---------- header state ---------- */
  const header = $(".site-header");
  function onScrollHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  window.addEventListener("scroll", onScrollHeader, { passive: true });
  onScrollHeader();

  /* ---------- reveal on scroll ---------- */
  const revealItems = $$(".reveal");
  if ("IntersectionObserver" in window && revealItems.length) {
    document.documentElement.classList.add("js");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -36px 0px" }
    );
    revealItems.forEach((item) => io.observe(item));
  }

  /* ---------- helpers ---------- */
  const serviceBases = {};
  const sizeAddons = { "5": 0, "10": 100, "15": 180, "20": 260 };
  const sizeLabels = { "5": "٥ أبيات", "10": "١٠ أبيات", "15": "١٥ بيتًا", "20": "٢٠+ بيتًا" };

  $$("#order-service option").forEach((option) => {
    const value = option.value;
    const calcOption = $$("#calc-service option").find((o) => o.value === value);
    if (calcOption) serviceBases[value] = Number(calcOption.dataset.base || 0);
  });

  function saNum(n) {
    return Number(n).toLocaleString("en-US");
  }

  function money(n) {
    return saNum(n) + " ر.س";
  }

  function deliveryLabel(urgent) {
    return urgent ? "مستعجل · ٤٨ ساعة" : "عادي · ٤ – ٦ أيام";
  }

  function isCustomService(service) {
    if (!service) return false;
    const option = $$("#calc-service option").find((o) => o.value === service);
    if (option) return option.dataset.custom === "true";
    return service === "أخرى";
  }

  function serviceLabel(service) {
    return isCustomService(service) ? "خدمة أخرى — حسب الوصف" : service;
  }

  function priceFor(service, size, urgent) {
    if (isCustomService(service)) {
      return { custom: true, total: null, was: null, save: null };
    }
    const base = serviceBases[service] || 0;
    const add = sizeAddons[String(size)] || 0;
    const multiplier = urgent ? 1.3 : 1;
    const total = Math.round((base + add) * multiplier);
    const was = Math.round(total / 0.8);
    return { custom: false, total, was, save: was - total };
  }

  /* ---------- toast ---------- */
  const toast = $("#toast");
  let toastTimer = null;
  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
  }

  /* ---------- calculator ---------- */
  const calcService = $("#calc-service");
  const calcSizes = $$('input[name="calc-size"]');
  const calcDeliveries = $$('input[name="calc-delivery"]');
  const receiptService = $("#receipt-service");
  const receiptSize = $("#receipt-size");
  const receiptDelivery = $("#receipt-delivery");
  const receiptWas = $("#receipt-was");
  const receiptSave = $("#receipt-save");
  const receiptTotal = $("#receipt-total");
  const receipt = $(".receipt");
  const calcSubmit = $("#calc-submit");
  const receiptNote = $("#receipt-note");
  const DEFAULT_RECEIPT_NOTE = receiptNote ? receiptNote.textContent : "";

  function selectedCalcSize() {
    return calcSizes.find((input) => input.checked) || calcSizes[0];
  }

  function selectedCalcDelivery() {
    return calcDeliveries.find((input) => input.checked) || calcDeliveries[0];
  }

  function updateReceipt(animate) {
    if (!calcService) return;
    const service = calcService.value;
    const size = selectedCalcSize();
    const delivery = selectedCalcDelivery();
    const urgent = delivery && delivery.value === "urgent";
    const quote = priceFor(service, size.value, urgent);
    const custom = quote.custom;

    if (receiptService) receiptService.textContent = custom ? "خدمة أخرى" : service;
    if (receiptSize) receiptSize.textContent = size.dataset.label || sizeLabels[size.value] || size.value;
    if (receiptDelivery) receiptDelivery.textContent = deliveryLabel(urgent);
    if (receiptWas) receiptWas.textContent = custom ? "حسب الطلب" : money(quote.was);
    if (receiptSave) receiptSave.textContent = custom ? "يُحدَّد لاحقًا" : money(quote.save);
    if (receiptTotal) receiptTotal.innerHTML = custom ? "حسب الطلب" : saNum(quote.total) + " <small>ر.س</small>";
    if (receipt) receipt.classList.toggle("is-custom", custom);
    if (receiptNote) {
      receiptNote.textContent = custom
        ? "السعر يُحدَّد بعد قراءة وصف الخدمة، ويُطبَّق خصم ٢٠٪ على السعر المتفق عليه. ويشمل الطلب تعديلًا أول مجانيًا للأفكار فقط؛ الوزن والقافية لا يُعدَّلان."
        : DEFAULT_RECEIPT_NOTE;
    }

    if (animate && receipt) {
      receipt.classList.remove("is-bumped");
      void receipt.offsetWidth;
      receipt.classList.add("is-bumped");
    }
  }

  if (calcService) {
    calcService.addEventListener("change", () => updateReceipt(true));
    calcSizes.forEach((input) => input.addEventListener("change", () => updateReceipt(true)));
    calcDeliveries.forEach((input) => input.addEventListener("change", () => updateReceipt(true)));
    updateReceipt(false);
  }

  /* ---------- order form ---------- */
  const orderForm = $("#order-form");
  const orderService = $("#order-service");
  const orderSize = $("#order-size");
  const orderUrgent = $("#order-urgent");
  const orderName = $("#order-name");
  const orderChannel = $("#order-channel");
  const orderHandle = $("#order-handle");
  const orderPhone = $("#order-phone");
  const orderDeadline = $("#order-deadline");
  const orderDetails = $("#order-details");
  const orderResult = $("#order-result");
  const orderText = $("#order-text");
  const copyOrderBtn = $("#copy-order");
  const sendWhatsApp = $("#send-whatsapp");
  const sendEmail = $("#send-email");
  const sendGmail = $("#send-gmail");
  const orderCard = $(".order-card");
  const orderPrice = $("#order-price");
  const orderDetailsLabel = $("#order-details-label");
  const orderDetailsHint = $("#order-details-hint");
  const DEFAULT_DETAILS_LABEL = orderDetailsLabel ? orderDetailsLabel.innerHTML : "";
  const DEFAULT_DETAILS_PLACEHOLDER = orderDetails ? orderDetails.placeholder : "";
  const ORDER_EMAIL = "hsmefh@gmail.com";
  const ORDER_WHATSAPP = "201005140086";

  function updateOrderPrice() {
    if (!orderPrice) return;
    const service = orderService ? orderService.value : "";
    const size = orderSize ? orderSize.value : "5";
    const urgent = Boolean(orderUrgent && orderUrgent.checked);
    const quote = priceFor(service, size, urgent);
    if (quote.custom) {
      orderPrice.innerHTML = "السعر: <strong>يُحدَّد بعد قراءة الوصف</strong>";
      orderPrice.classList.add("is-custom");
    } else {
      orderPrice.innerHTML = "السعر التقديري بعد خصم ٢٠٪: <strong>" + money(quote.total) + "</strong>";
      orderPrice.classList.remove("is-custom");
    }
  }

  function updateCustomState() {
    const custom = Boolean(orderService && isCustomService(orderService.value));
    if (orderDetailsLabel) {
      orderDetailsLabel.innerHTML = custom
        ? 'وصف الخدمة والمناسبة <span>*</span>'
        : DEFAULT_DETAILS_LABEL;
    }
    if (orderDetails) {
      orderDetails.placeholder = custom
        ? "اشرح الخدمة التي تحتاجها، والمناسبة، والجمهور، والأسلوب الذي تفضله..."
        : DEFAULT_DETAILS_PLACEHOLDER;
    }
    if (orderDetailsHint) orderDetailsHint.hidden = !custom;
    updateOrderPrice();
  }

  if (orderService) orderService.addEventListener("change", updateCustomState);
  if (orderSize) orderSize.addEventListener("change", updateOrderPrice);
  if (orderUrgent) orderUrgent.addEventListener("change", updateOrderPrice);
  updateCustomState();

  if (orderDeadline) {
    const today = new Date();
    const local = new Date(today.getTime() - today.getTimezoneOffset() * 60000);
    orderDeadline.min = local.toISOString().slice(0, 10);
  }

  function setFieldError(field, message) {
    if (!field) return;
    const wrapper = field.closest(".field");
    const error = wrapper ? $(".field__error", wrapper) : null;
    if (wrapper) wrapper.classList.toggle("is-invalid", Boolean(message));
    if (error) error.textContent = message || "";
    field.setAttribute("aria-invalid", message ? "true" : "false");
  }

  function normalizePhone(value) {
    return value
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
      .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/[\s\-()]/g, "");
  }

  function buildOrderText() {
    const service = orderService ? orderService.value : "";
    const size = orderSize ? orderSize.value : "5";
    const urgent = Boolean(orderUrgent && orderUrgent.checked);
    const quote = priceFor(service, size, urgent);
    const custom = quote.custom;
    const deadline = orderDeadline && orderDeadline.value
      ? new Intl.DateTimeFormat("ar-EG", { dateStyle: "long" }).format(new Date(orderDeadline.value + "T12:00:00"))
      : "غير محدد";
    const phone = orderPhone ? normalizePhone(orderPhone.value.trim()) : "";

    const lines = [
      "✦ طلب قصيدة جديدة — حامد الخطيب ✦",
      "",
      "الاسم: " + (orderName ? orderName.value.trim() : ""),
      "وسيلة التواصل: " + (orderChannel ? orderChannel.value : ""),
      "المعرّف أو الرابط: " + (orderHandle && orderHandle.value.trim() ? orderHandle.value.trim() : "غير مذكور")
    ];
    if (phone) lines.push("رقم الجوال: " + phone);
    lines.push(
      "الخدمة: " + serviceLabel(service),
      "حجم القصيدة: " + (sizeLabels[size] || size),
      "التسليم: " + deliveryLabel(urgent),
      custom
        ? "السعر: يُحدَّد بعد قراءة الوصف (خصم ٢٠٪ على السعر المتفق عليه)"
        : "السعر التقديري بعد خصم ٢٠٪: " + money(quote.total),
      "تعديل أول مجاني (الأفكار فقط، دون الوزن والقافية): نعم",
      "تاريخ التسليم المطلوب: " + deadline,
      "",
      custom ? "وصف الخدمة والمناسبة:" : "تفاصيل المناسبة:",
      orderDetails ? orderDetails.value.trim() : "",
      "",
      "—",
      "أُرسلت هذه الرسالة من موقع حامد الخطيب."
    );
    return lines.join("\n");
  }

  function validateOrder() {
    let firstInvalid = null;
    const checks = [
      { field: orderName, message: "اكتب اسمك أو اسم الجهة." },
      {
        field: orderDetails,
        message: isCustomService(orderService ? orderService.value : "")
          ? "اكتب وصف الخدمة والمناسبة."
          : "اكتب تفاصيل المناسبة حتى أفهم طلبك."
      }
    ];

    checks.forEach(({ field, message }) => {
      if (!field) return;
      const value = field.value.trim();
      if (!value) {
        setFieldError(field, message);
        if (!firstInvalid) firstInvalid = field;
      } else {
        setFieldError(field, "");
      }
    });

    if (orderPhone) {
      const rawPhone = orderPhone.value.trim();
      if (rawPhone && !/^\+?\d{7,15}$/.test(normalizePhone(rawPhone))) {
        setFieldError(orderPhone, "أدخل رقمًا صحيحًا أو اتركه فارغًا.");
        if (!firstInvalid) firstInvalid = orderPhone;
      } else {
        setFieldError(orderPhone, "");
      }
    }

    if (orderDeadline) {
      if (orderDeadline.value) {
        const picked = new Date(orderDeadline.value + "T00:00:00");
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (picked < today) {
          setFieldError(orderDeadline, "اختر تاريخًا اليوم أو بعده.");
          if (!firstInvalid) firstInvalid = orderDeadline;
        } else {
          setFieldError(orderDeadline, "");
        }
      } else {
        setFieldError(orderDeadline, "");
      }
    }

    if (firstInvalid) {
      firstInvalid.focus({ preventScroll: false });
      showToast("أكمل الحقول المطلوبة أولًا.");
      return false;
    }
    return true;
  }

  function syncOrderLinks() {
    if (!orderText) return;
    const text = orderText.value;
    const subject = "طلب قصيدة جديدة — " + (orderName ? orderName.value.trim() : "");
    const encodedSubject = encodeURIComponent(subject);
    const encodedBody = encodeURIComponent(text);
    if (sendEmail) sendEmail.href = "mailto:" + ORDER_EMAIL + "?subject=" + encodedSubject + "&body=" + encodedBody;
    if (sendGmail) sendGmail.href = "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(ORDER_EMAIL) + "&su=" + encodedSubject + "&body=" + encodedBody;
    if (sendWhatsApp) sendWhatsApp.href = "https://wa.me/" + ORDER_WHATSAPP + "?text=" + encodedBody;
  }

  if (orderForm) {
    [orderName, orderHandle, orderPhone, orderDetails, orderDeadline].forEach((field) => {
      if (!field) return;
      field.addEventListener("input", () => setFieldError(field, ""));
    });

    orderForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!validateOrder()) return;

      if (orderText) orderText.value = buildOrderText();
      syncOrderLinks();
      if (orderResult) {
        orderResult.hidden = false;
        orderResult.scrollIntoView({ behavior: "smooth", block: "center" });
        window.setTimeout(() => {
          if (orderText) orderText.focus({ preventScroll: true });
        }, 500);
      }
      showToast("تم تجهيز نص الطلب.");
    });
  }

  async function copyText(text) {
    if (!text) return false;
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      try {
        const helper = document.createElement("textarea");
        helper.value = text;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.top = "-9999px";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        document.body.removeChild(helper);
        return true;
      } catch (err) {
        return false;
      }
    }
  }

  if (copyOrderBtn && orderText) {
    copyOrderBtn.addEventListener("click", async () => {
      const ok = await copyText(orderText.value);
      showToast(ok ? "تم نسخ الطلب. الصقه في رسالة خاصة." : "تعذّر النسخ، حدّد النص وانسخه يدويًا.");
    });
  }

  $$("#send-x, #send-linkedin, #send-facebook").forEach((link) => {
    if (!link || !orderText) return;
    link.addEventListener("click", () => {
      if (orderText.value) {
        copyText(orderText.value);
        showToast("نُسخ الطلب — الصقه في الرسالة.");
      }
    });
  });

  /* ---------- calculator to order ---------- */
  if (calcSubmit && orderService && orderSize && orderUrgent) {
    calcSubmit.addEventListener("click", () => {
      const service = calcService ? calcService.value : orderService.value;
      const size = selectedCalcSize();
      const delivery = selectedCalcDelivery();
      orderService.value = service;
      orderSize.value = size.value;
      orderUrgent.checked = Boolean(delivery && delivery.value === "urgent");
      updateCustomState();

      if (orderCard) {
        orderCard.classList.remove("is-flash");
        void orderCard.offsetWidth;
        orderCard.classList.add("is-flash");
      }
      $("#order").scrollIntoView({ behavior: "smooth", block: "start" });
      const custom = isCustomService(service);
      showToast(custom ? "نُقل اختيارك. اكتب وصف الخدمة ليُحدَّد السعر." : "نُقل اختيارك إلى النموذج. أكمل التفاصيل.");
      window.setTimeout(() => {
        const target = custom && orderDetails ? orderDetails : orderName;
        if (target) target.focus({ preventScroll: true });
      }, 650);
    });
  }

  /* ---------- service card quick pick ---------- */
  $$("[data-pick]").forEach((link) => {
    link.addEventListener("click", () => {
      const service = link.getAttribute("data-pick");
      if (service && orderService) {
        orderService.value = service;
        orderSize.value = "5";
        orderUrgent.checked = false;
        updateCustomState();
        showToast(isCustomService(service) ? "صف الخدمة التي تريدها وسأحدد السعر." : "اخترت «" + service + "». أكمل التفاصيل.");
        if (isCustomService(service) && orderDetails) {
          window.setTimeout(() => orderDetails.focus({ preventScroll: true }), 650);
        }
      }
    });
  });

  /* ---------- FAQ accordion ---------- */
  const faqItems = $$(".faq-item");
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (!item.open) return;
      faqItems.forEach((other) => {
        if (other !== item && other.open) other.open = false;
      });
    });
  });

  /* ---------- hide the stamp over pricing + order ---------- */
  const stampSections = [$("#pricing"), $("#order")].filter(Boolean);
  const stamp = $(".site-stamp");
  if (stampSections.length && stamp && "IntersectionObserver" in window) {
    const visibleSections = new Set();
    const stampObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) visibleSections.add(entry.target);
          else visibleSections.delete(entry.target);
        });
        stamp.classList.toggle("is-hidden", visibleSections.size > 0);
      },
      { threshold: 0.06 }
    );
    stampSections.forEach((section) => stampObserver.observe(section));
  }

  /* ---------- back to top ---------- */
  const toTop = $("#to-top");  function onScrollTop() {
    if (!toTop) return;
    toTop.hidden = window.scrollY < 560;
  }
  window.addEventListener("scroll", onScrollTop, { passive: true });
  onScrollTop();
  if (toTop) {
    toTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------- year ---------- */
  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
