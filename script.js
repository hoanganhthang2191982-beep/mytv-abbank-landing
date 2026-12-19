/* ==========================================================================
   MyTV (VNPT) × ABBANK — Landing Page Interactive Script
   ========================================================================== */

(function () {
  "use strict";

  const formatVND = (num) =>
    new Intl.NumberFormat("vi-VN").format(Math.round(num)) + "đ";

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  /* ------------------------------------------------------------------------
     1. Sticky Header shadow & Mobile Drawer
     ------------------------------------------------------------------------ */
  const header = document.getElementById("siteHeader");
  const menuToggle = document.getElementById("menuToggle");
  const mobileDrawer = document.getElementById("mobileDrawer");

  const onScrollHeader = () => {
    if (!header) return;
    header.classList.toggle("scrolled", window.scrollY > 12);
  };
  window.addEventListener("scroll", onScrollHeader, { passive: true });
  onScrollHeader();

  if (menuToggle && mobileDrawer) {
    const closeDrawer = () => {
      mobileDrawer.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
      mobileDrawer.setAttribute("aria-hidden", "true");
    };

    menuToggle.addEventListener("click", () => {
      const isOpen = mobileDrawer.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      mobileDrawer.setAttribute("aria-hidden", String(!isOpen));
    });

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeDrawer);
    });
  }

  /* ------------------------------------------------------------------------
     2. Hero Real ABBANK Card Switcher + 3D Tilt Effect
     ------------------------------------------------------------------------ */
  const cardData = {
    cashback: {
      src: "./assets/card-visa-cashback.png",
      alt: "Thẻ tín dụng ABBANK Visa Cashback chính thức",
      note: "Hoàn tiền vượt trội cho chi tiêu hóa đơn số & giải trí hằng tháng."
    },
    platinum: {
      src: "./assets/card-visa-platinum.png",
      alt: "Thẻ tín dụng ABBANK Visa Platinum chính thức",
      note: "Hạn mức linh hoạt, ưu đãi ẩm thực, du lịch & trả góp 0% đẳng cấp."
    },
    priority: {
      src: "./assets/card-visa-priority.png",
      alt: "Thẻ tín dụng ABBANK Visa Priority chính thức",
      note: "Đặc quyền khách hàng ưu tiên ABBANK với phong cách tinh tế sang trọng."
    }
  };

  const heroCardImg = document.getElementById("heroCardImg");
  const cardVariantNote = document.getElementById("cardVariantNote");
  const cardPills = document.querySelectorAll(".card-pill");

  cardPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const key = pill.dataset.card;
      const item = cardData[key];
      if (!item || !heroCardImg) return;

      cardPills.forEach((p) => {
        p.classList.remove("active");
        p.setAttribute("aria-selected", "false");
      });
      pill.classList.add("active");
      pill.setAttribute("aria-selected", "true");

      heroCardImg.classList.add("switching");
      window.setTimeout(() => {
        heroCardImg.src = item.src;
        heroCardImg.alt = item.alt;
        if (cardVariantNote) cardVariantNote.textContent = item.note;
        heroCardImg.classList.remove("switching");
      }, 150);
    });
  });

  const cardTilt = document.getElementById("heroCardTilt");
  if (cardTilt && !prefersReducedMotion) {
    const stage = cardTilt.parentElement;
    stage.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const rect = stage.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      const rotY = px * 18;
      const rotX = -py * 14;
      cardTilt.classList.add("hovered");
      cardTilt.style.transform = `rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg)`;
    });

    stage.addEventListener("pointerleave", () => {
      cardTilt.classList.remove("hovered");
      cardTilt.style.transform = "rotateY(-8deg) rotateX(4deg)";
    });
  }

  /* ------------------------------------------------------------------------
     3. Interactive 15% Cashback Calculator (Max 300.000đ)
     ------------------------------------------------------------------------ */
  const CASHBACK_RATE = 0.15;
  const CASHBACK_CAP = 300000;
  const MYTV_MONTHLY_PRICE = 65000;

  const sliderInternet = document.getElementById("sliderInternet");
  const sliderData = document.getElementById("sliderData");
  const sliderVod = document.getElementById("sliderVod");
  const valInternet = document.getElementById("valInternet");
  const valData = document.getElementById("valData");
  const valVod = document.getElementById("valVod");
  const calcTotalSpend = document.getElementById("calcTotalSpend");
  const calcCashback = document.getElementById("calcCashback");
  const calcCapPct = document.getElementById("calcCapPct");
  const calcProgressBar = document.getElementById("calcProgressBar");
  const calcEquivText = document.getElementById("calcEquivText");
  const presetButtons = document.querySelectorAll(".preset-btn");
  const calcApplyBtn = document.getElementById("calcApplyBtn");

  const presets = {
    young: { internet: 0, data: 450000, vod: 150000 },
    family: { internet: 350000, data: 500000, vod: 250000 },
    max: { internet: 500000, data: 1000000, vod: 500000 }
  };

  const paintRangeTrack = (input) => {
    const min = Number(input.min);
    const max = Number(input.max);
    const val = Number(input.value);
    const pct = ((val - min) / (max - min)) * 100;
    input.style.background = `linear-gradient(90deg, #0072ce 0%, #008b8b ${pct}%, #e2e8f0 ${pct}%)`;
  };

  const updateCalculator = () => {
    if (!sliderInternet || !sliderData || !sliderVod) return;

    const vNet = Number(sliderInternet.value);
    const vData = Number(sliderData.value);
    const vVod = Number(sliderVod.value);

    paintRangeTrack(sliderInternet);
    paintRangeTrack(sliderData);
    paintRangeTrack(sliderVod);

    valInternet.textContent = formatVND(vNet);
    valData.textContent = formatVND(vData);
    valVod.textContent = formatVND(vVod);

    const total = vNet + vData + vVod;
    const rawCashback = Math.round(total * CASHBACK_RATE);
    const cashback = Math.min(rawCashback, CASHBACK_CAP);
    const capPct = Math.round((cashback / CASHBACK_CAP) * 100);

    calcTotalSpend.textContent = formatVND(total);
    calcCashback.textContent = formatVND(cashback);
    calcProgressBar.style.width = `${capPct}%`;
    calcCapPct.textContent =
      cashback >= CASHBACK_CAP
        ? "Đạt tối đa 100% ưu đãi!"
        : `${capPct}% hạn mức hoàn`;

    if (cashback <= 0) {
      calcEquivText.innerHTML =
        "Hãy kéo thanh trượt chi tiêu để ước tính ngay số tiền hoàn <strong>tới 300.000đ</strong> của bạn.";
    } else if (cashback >= CASHBACK_CAP) {
      calcEquivText.innerHTML =
        "Bạn chạm trần <strong>hoàn tối đa 300.000đ</strong> — tương đương miễn phí <strong>khoảng 4,6 tháng MyTV Chuẩn</strong>!";
    } else {
      const months = (cashback / MYTV_MONTHLY_PRICE).toFixed(1).replace(".", ",");
      calcEquivText.innerHTML = `Tương đương <strong>miễn phí khoảng ${months} tháng gói MyTV Chuẩn</strong> (65.000đ/tháng) cho gia đình bạn!`;
    }
  };

  [sliderInternet, sliderData, sliderVod].forEach((slider) => {
    if (!slider) return;
    slider.addEventListener("input", () => {
      presetButtons.forEach((b) => b.classList.remove("active"));
      updateCalculator();
    });
  });

  presetButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = presets[btn.dataset.preset];
      if (!p) return;
      presetButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      sliderInternet.value = p.internet;
      sliderData.value = p.data;
      sliderVod.value = p.vod;
      updateCalculator();
    });
  });

  // Sync selected services into the registration form when clicking CTA inside calculator
  if (calcApplyBtn) {
    calcApplyBtn.addEventListener("click", () => {
      const netCheck = document.querySelector('input[name="services"][value="Internet VNPT"]');
      const mytvCheck = document.querySelector('input[name="services"][value="Truyền hình MyTV"]');
      const dataCheck = document.querySelector('input[name="services"][value="Data VinaPhone"]');
      if (netCheck) netCheck.checked = Number(sliderInternet.value) > 0;
      if (mytvCheck) mytvCheck.checked = Number(sliderVod.value) > 0 || Number(sliderInternet.value) > 0;
      if (dataCheck) dataCheck.checked = Number(sliderData.value) > 0;
    });
  }

  updateCalculator();

  /* ------------------------------------------------------------------------
     4. Accessible FAQ Accordion
     ------------------------------------------------------------------------ */
  const faqItems = document.querySelectorAll(".faq-item");

  const setPanelHeight = (item, open) => {
    const panel = item.querySelector(".faq-panel");
    const trigger = item.querySelector(".faq-trigger");
    if (!panel || !trigger) return;
    item.classList.toggle("open", open);
    trigger.setAttribute("aria-expanded", String(open));
    panel.style.maxHeight = open ? `${panel.scrollHeight}px` : "0px";
  };

  faqItems.forEach((item) => {
    const trigger = item.querySelector(".faq-trigger");
    if (!trigger) return;

    if (item.classList.contains("open")) {
      setPanelHeight(item, true);
    }

    trigger.addEventListener("click", () => {
      const isOpen = item.classList.contains("open");
      faqItems.forEach((other) => {
        if (other !== item) setPanelHeight(other, false);
      });
      setPanelHeight(item, !isOpen);
    });
  });

  window.addEventListener("resize", () => {
    faqItems.forEach((item) => {
      if (item.classList.contains("open")) {
        const panel = item.querySelector(".faq-panel");
        if (panel) panel.style.maxHeight = `${panel.scrollHeight}px`;
      }
    });
  });

  /* ------------------------------------------------------------------------
     5. Registration Form Validation & Success Modal
     ------------------------------------------------------------------------ */
  const leadForm = document.getElementById("leadForm");
  const successModal = document.getElementById("successModal");
  const modalSummary = document.getElementById("modalSummary");
  const modalCloseBtn = document.getElementById("modalCloseBtn");
  const modalDoneBtn = document.getElementById("modalDoneBtn");

  const closeModal = () => {
    if (!successModal) return;
    successModal.classList.remove("open");
    successModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeModal);
  if (modalDoneBtn) modalDoneBtn.addEventListener("click", closeModal);
  if (successModal) {
    successModal.addEventListener("click", (e) => {
      if (e.target === successModal) closeModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && successModal && successModal.classList.contains("open")) {
      closeModal();
    }
    if (e.key === "Escape" && gameModal && gameModal.classList.contains("open")) {
      closeGameModal();
    }
  });

  /* ------------------------------------------------------------------------
     5b. Fullscreen Mini Game Modal (Lazy mount/unmount to avoid duplicate audio)
     ------------------------------------------------------------------------ */
  const openGameModalBtn = document.getElementById("openGameModalBtn");
  const closeGameModalBtn = document.getElementById("closeGameModalBtn");
  const gameModal = document.getElementById("gameModal");
  const gameModalFrame = document.getElementById("gameModalFrame");

  const closeGameModal = () => {
    if (!gameModal) return;
    gameModal.classList.remove("open");
    gameModal.setAttribute("aria-hidden", "true");
    if (gameModalFrame) gameModalFrame.removeAttribute("src");
    document.body.style.overflow = "";
  };

  if (openGameModalBtn && gameModal && gameModalFrame) {
    openGameModalBtn.addEventListener("click", () => {
      gameModalFrame.setAttribute("src", "./minigame/index.html");
      gameModal.classList.add("open");
      gameModal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    });
  }
  if (closeGameModalBtn) closeGameModalBtn.addEventListener("click", closeGameModal);
  if (gameModal) {
    gameModal.addEventListener("click", (e) => {
      if (e.target === gameModal) closeGameModal();
    });
  }

  if (leadForm) {
    const fullName = document.getElementById("fullName");
    const phone = document.getElementById("phone");
    const city = document.getElementById("city");
    const fieldName = document.getElementById("fieldName");
    const fieldPhone = document.getElementById("fieldPhone");
    const fieldCity = document.getElementById("fieldCity");

    const validatePhone = (raw) => {
      const cleaned = raw.replace(/[\s.-]/g, "");
      return /^0[35789]\d{8}$/.test(cleaned);
    };

    [fullName, phone, city].forEach((el) => {
      if (!el) return;
      el.addEventListener("input", () => {
        el.closest(".form-field").classList.remove("has-error");
      });
      el.addEventListener("change", () => {
        el.closest(".form-field").classList.remove("has-error");
      });
    });

    leadForm.addEventListener("submit", (e) => {
      e.preventDefault();
      let valid = true;

      if (!fullName.value.trim() || fullName.value.trim().length < 2) {
        fieldName.classList.add("has-error");
        valid = false;
      } else {
        fieldName.classList.remove("has-error");
      }

      if (!validatePhone(phone.value)) {
        fieldPhone.classList.add("has-error");
        valid = false;
      } else {
        fieldPhone.classList.remove("has-error");
      }

      if (!city.value) {
        fieldCity.classList.add("has-error");
        valid = false;
      } else {
        fieldCity.classList.remove("has-error");
      }

      if (!valid) return;

      const selectedServices = Array.from(
        leadForm.querySelectorAll('input[name="services"]:checked')
      ).map((c) => c.value);

      const codeNum = Math.floor(1000 + Math.random() * 9000);
      const regCode = `MYTV-ABB-${codeNum}`;

      if (modalSummary) {
        modalSummary.innerHTML = `
          <div class="modal-summary-row"><span>Mã giữ suất:</span><strong class="modal-code">${regCode}</strong></div>
          <div class="modal-summary-row"><span>Khách hàng:</span><strong>${escapeHTML(fullName.value.trim())}</strong></div>
          <div class="modal-summary-row"><span>Số điện thoại:</span><strong>${escapeHTML(phone.value.trim())}</strong></div>
          <div class="modal-summary-row"><span>Khu vực:</span><strong>${escapeHTML(city.value)}</strong></div>
          <div class="modal-summary-row"><span>Dịch vụ VNPT:</span><strong>${escapeHTML(selectedServices.length ? selectedServices.join(", ") : "Chưa chọn")}</strong></div>
        `;
      }

      if (successModal) {
        successModal.classList.add("open");
        successModal.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
      }

      leadForm.reset();
      leadForm.querySelectorAll('input[name="services"]').forEach((c) => {
        c.checked = true;
      });
    });
  }

  function escapeHTML(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* ------------------------------------------------------------------------
     6. Scroll Reveal & Sticky Mobile Bar Hide on Registration Section
     ------------------------------------------------------------------------ */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const revObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -32px 0px" }
    );
    revealEls.forEach((el) => revObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  const stickyBar = document.getElementById("mobileStickyBar");
  const registerSection = document.getElementById("dang-ky");
  if (stickyBar && registerSection && "IntersectionObserver" in window) {
    const formObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          stickyBar.classList.toggle("hidden", entry.isIntersecting);
        });
      },
      { threshold: 0.2 }
    );
    formObs.observe(registerSection);
  }
})();
