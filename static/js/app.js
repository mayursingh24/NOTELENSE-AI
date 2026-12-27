// =======================================================
//   NOTELENSE — STUDY STUDIO & INTERACTIVE WORKSPACE
//   Scroll Progress, Sliding Tabs, Multi-PDF Ingestion,
//   Ask Your PDF, Exam Mode, 3D Flashcards, Quiz & Voice Tutor
// =======================================================

document.addEventListener("DOMContentLoaded", function () {
    // ---- 4-Theme Switcher (Obsidian / Paper / Midnight / Sand) ----
    (function initAppThemeSwitcher() {
        const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const root = document.documentElement;
        const swatches = document.querySelectorAll(".nl-swatch[data-set-theme]");
        const allowed = ["obsidian", "paper", "midnight", "sand"];

        function applyTheme(theme) {
            const next = allowed.indexOf(theme) !== -1 ? theme : "obsidian";
            const commit = function () {
                root.setAttribute("data-theme", next);
                try { localStorage.setItem("notelense-theme", next); } catch (e) {}
                swatches.forEach(function (btn) {
                    const active = btn.getAttribute("data-set-theme") === next;
                    btn.classList.toggle("is-active", active);
                    btn.setAttribute("aria-pressed", active ? "true" : "false");
                });
            };
            if (!reduceMotion && typeof document.startViewTransition === "function") {
                document.startViewTransition(commit);
            } else {
                commit();
            }
        }

        applyTheme(root.getAttribute("data-theme") || "obsidian");
        swatches.forEach(function (btn) {
            btn.addEventListener("click", function () {
                applyTheme(btn.getAttribute("data-set-theme"));
            });
        });

        // Interactive Auth Showcase Specimen Tabs (Login & Signup)
        const SPECIMENS = {
            summary: {
                file: "Operating_Systems_Unit3.pdf",
                badge: "[Page 4]",
                title: "Deadlock Coffman Conditions",
                body: "Mutual exclusion, hold and wait, no preemption, and circular wait must hold simultaneously before deadlock occurs."
            },
            exam: {
                file: "Semester Exam Breakdown",
                badge: "Section B (7 Marks)",
                title: "Virtual Memory Address Translation",
                body: "[Logical Address] -> [Page Table Base + Offset] -> [TLB Hit / Physical Frame]"
            },
            flashcard: {
                file: "Active Recall · Spaced Repetition",
                badge: "Good · 3d",
                title: "When is a system state safe?",
                body: "When an ordering <P1, P2, ..., Pn> lets every process satisfy Need[i] within Available + released resources."
            }
        };
        const specTabs = document.querySelectorAll(".auth-specimen-tab[data-specimen]");
        if (specTabs.length) {
            const specFile = document.getElementById("authSpecimenFile");
            const specBadge = document.getElementById("authSpecimenBadge");
            const specTitle = document.getElementById("authSpecimenTitle");
            const specBody = document.getElementById("authSpecimenBody");
            specTabs.forEach(function (tab) {
                tab.addEventListener("click", function () {
                    const data = SPECIMENS[tab.getAttribute("data-specimen")];
                    if (!data) return;
                    specTabs.forEach(function (t) {
                        const on = t === tab;
                        t.classList.toggle("is-active", on);
                        t.setAttribute("aria-selected", on ? "true" : "false");
                    });
                    if (specFile) specFile.textContent = data.file;
                    if (specBadge) specBadge.textContent = data.badge;
                    if (specTitle) specTitle.textContent = data.title;
                    if (specBody) specBody.textContent = data.body;
                });
            });
        }

        // Command Palette (Ctrl+K / Cmd+K)
        const cmdBackdrop = document.getElementById("nlCmdPalette");
        const cmdTrigger = document.getElementById("cmdPaletteTrigger");
        const cmdInput = document.getElementById("nlCmdInput");
        const cmdItems = document.querySelectorAll("#nlCmdList .nl-cmd-item");

        function openCmd() {
            if (!cmdBackdrop) return;
            cmdBackdrop.classList.add("is-open");
            if (cmdInput) { cmdInput.value = ""; cmdInput.focus(); }
            cmdItems.forEach(function (it) { it.style.display = "flex"; });
        }
        function closeCmd() {
            if (cmdBackdrop) cmdBackdrop.classList.remove("is-open");
        }
        if (cmdTrigger) cmdTrigger.addEventListener("click", openCmd);
        if (cmdBackdrop) {
            cmdBackdrop.addEventListener("click", function (e) {
                if (e.target === cmdBackdrop) closeCmd();
            });
        }
        document.addEventListener("keydown", function (e) {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                if (cmdBackdrop && cmdBackdrop.classList.contains("is-open")) closeCmd();
                else openCmd();
            } else if (e.key === "Escape" && cmdBackdrop && cmdBackdrop.classList.contains("is-open")) {
                closeCmd();
            }
        });
        if (cmdInput) {
            cmdInput.addEventListener("input", function () {
                const q = cmdInput.value.trim().toLowerCase();
                cmdItems.forEach(function (it) {
                    it.style.display = it.textContent.toLowerCase().indexOf(q) !== -1 ? "flex" : "none";
                });
            });
        }
        cmdItems.forEach(function (it) {
            it.addEventListener("click", function () {
                const tab = it.getAttribute("data-cmd-tab");
                const theme = it.getAttribute("data-cmd-theme");
                const href = it.getAttribute("data-cmd-href");
                closeCmd();
                if (tab) {
                    const btn = document.querySelector('.tab-btn[data-view="' + tab + '"]');
                    if (btn) btn.click();
                } else if (theme) {
                    applyTheme(theme);
                } else if (href) {
                    window.location.href = href;
                }
            });
        });

        // Live Password Strength Meter (Signup)
        const signupPw = document.getElementById("signupPassword");
        const pwBars = document.querySelectorAll("#pwStrengthMeter .pw-strength-bar");
        if (signupPw && pwBars.length) {
            signupPw.addEventListener("input", function () {
                const v = signupPw.value || "";
                let score = 0;
                if (v.length >= 6) score++;
                if (v.length >= 10) score++;
                if (/[A-Z]/.test(v) && /[0-9]/.test(v)) score++;
                if (/[^A-Za-z0-9]/.test(v)) score++;
                const cls = score <= 1 ? "is-weak" : score <= 2 ? "is-mid" : "is-good";
                pwBars.forEach(function (bar, i) {
                    bar.className = "pw-strength-bar" + (i < score ? " " + cls : "");
                });
            });
        }
    })();

    // ---- DOM Elements ----
    const uploadForm = document.getElementById("uploadForm");
    const fileInput = document.getElementById("fileUpload");
    const dropZone = document.getElementById("dropZone");
    const selectedFilePreview = document.getElementById("selectedFilePreview");
    const fileNameText = document.getElementById("fileNameText");
    const fileSizeText = document.getElementById("fileSizeText");
    const fileTypeIcon = document.getElementById("fileTypeIcon");
    const btnRemoveFile = document.getElementById("btnRemoveFile");
    const analyzeBtn = document.getElementById("analyzeBtn");
    const loadingElem = document.getElementById("loading");
    const progressStatusText = document.getElementById("progressStatusText");
    const resultContainer = document.getElementById("result-container");
    const activeDocName = document.getElementById("activeDocName");
    const activePageBadge = document.getElementById("activePageBadge");
    const copyBtn = document.getElementById("copyBtn");
    const downloadBtn = document.getElementById("downloadBtn");
    const scrollProgressBar = document.getElementById("scrollProgressBar");

    // ---- State ----
    let currentStudyKit = null;
    let currentMarkdownResult = "";
    let currentPrimaryFileName = "Lecture_Notes";
    let activeLevel = "university";
    let activeView = "summary";
    let voiceLanguage = "english";
    let currentFlashcardIndex = 0;
    let quizTimerInterval = null;
    let quizRemainingSeconds = 480; // 8 minutes
    let userQuizAnswers = {};

    function escapeHtml(text) {
        const div = document.createElement("div");
        div.textContent = text == null ? "" : String(text);
        return div.innerHTML;
    }

    // =======================================================
    // 1. SCROLL PROGRESS TOP BAR
    // =======================================================
    window.addEventListener("scroll", function () {
        if (!scrollProgressBar) return;
        const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = totalHeight > 0 ? (window.scrollY / totalHeight) * 100 : 0;
        scrollProgressBar.style.width = Math.min(100, Math.max(0, progress)) + "%";
    }, { passive: true });

    // =======================================================
    // 2. SLIDING TAB PILL (offsetLeft works inside scrolled rows)
    // =======================================================
    const tabsNav = document.getElementById("studioTabsNav");
    const tabPill = document.getElementById("slidingTabPill");
    const tabButtons = tabsNav ? tabsNav.querySelectorAll(".tab-btn") : [];

    function showToast(message, tone = "info") {
        let stack = document.getElementById("nlToastStack");
        if (!stack) {
            stack = document.createElement("div");
            stack.id = "nlToastStack";
            stack.className = "nl-toast-stack";
            stack.setAttribute("role", "status");
            stack.setAttribute("aria-live", "polite");
            document.body.appendChild(stack);
        }
        const toast = document.createElement("div");
        toast.className = `nl-toast${tone !== "info" ? ` nl-toast--${tone}` : ""}`;
        const textSpan = document.createElement("span");
        textSpan.textContent = message;
        const closeBtn = document.createElement("button");
        closeBtn.type = "button";
        closeBtn.className = "nl-toast-close";
        closeBtn.setAttribute("aria-label", "Dismiss notification");
        closeBtn.textContent = "\u00d7";
        closeBtn.addEventListener("click", () => toast.remove());
        toast.appendChild(textSpan);
        toast.appendChild(closeBtn);
        stack.appendChild(toast);
        setTimeout(() => {
            if (toast.parentNode) toast.remove();
        }, 4200);
    }

    function updateSlidingPill(activeBtn) {
        if (!tabsNav || !tabPill || !activeBtn) return;
        tabPill.style.left = activeBtn.offsetLeft + "px";
        tabPill.style.width = activeBtn.offsetWidth + "px";
    }

    function activateTabButton(btn) {
        tabButtons.forEach(b => {
            b.classList.remove("active");
            b.setAttribute("aria-selected", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-selected", "true");
        updateSlidingPill(btn);
        switchStudioView(btn.dataset.view);
    }

    tabButtons.forEach((btn, idx) => {
        btn.addEventListener("click", function () {
            activateTabButton(this);
        });
        btn.addEventListener("keydown", function (e) {
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                const dir = e.key === "ArrowRight" ? 1 : -1;
                const nextBtn = tabButtons[(idx + dir + tabButtons.length) % tabButtons.length];
                if (nextBtn) {
                    nextBtn.focus();
                    activateTabButton(nextBtn);
                }
            }
        });
    });

    setTimeout(() => {
        const initialActive = tabsNav ? tabsNav.querySelector(".tab-btn.active") : null;
        if (initialActive) updateSlidingPill(initialActive);
    }, 120);

    window.addEventListener("resize", () => {
        const currentActive = tabsNav ? tabsNav.querySelector(".tab-btn.active") : null;
        if (currentActive) updateSlidingPill(currentActive);
    });

    function switchStudioView(targetView) {
        activeView = targetView;
        const views = {
            "summary": document.getElementById("viewSummary"),
            "ask": document.getElementById("viewAsk"),
            "aktu": document.getElementById("viewAktu"),
            "flashcards": document.getElementById("viewFlashcards"),
            "quiz": document.getElementById("viewQuiz"),
            "voice": document.getElementById("viewVoice")
        };

        Object.keys(views).forEach(key => {
            if (views[key]) {
                views[key].classList.toggle("active-view", key === targetView);
            }
        });

        if (targetView === "flashcards" && currentStudyKit) {
            renderFlashcard(currentFlashcardIndex);
        } else if (targetView === "quiz" && currentStudyKit && !quizTimerInterval) {
            startQuizTimer();
        }
    }

    // =======================================================
    // 3. LEVEL SWITCHER
    // =======================================================
    const levelButtons = document.querySelectorAll("#levelSwitcher .level-btn");
    levelButtons.forEach(btn => {
        btn.addEventListener("click", function () {
            levelButtons.forEach(b => b.classList.remove("active"));
            this.classList.add("active");
            activeLevel = this.dataset.level || "university";
        });
    });

    // =======================================================
    // 4. FILE UPLOAD & DROPZONE HANDLING
    // =======================================================
    function formatFileSize(bytes) {
        if (!bytes || bytes === 0) return "0 Bytes";
        const k = 1024;
        const sizes = ["Bytes", "KB", "MB", "GB"];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
    }

    function handleFileSelection(files) {
        if (!files || files.length === 0) {
            if (selectedFilePreview) selectedFilePreview.style.display = "none";
            return;
        }

        const primaryFile = files[0];
        const ext = primaryFile.name.split(".").pop().toLowerCase();
        if (fileNameText) {
            fileNameText.textContent = files.length > 1
                ? `${primaryFile.name} (+${files.length - 1} more)`
                : primaryFile.name;
        }
        if (fileSizeText) fileSizeText.textContent = formatFileSize(primaryFile.size);
        if (fileTypeIcon) fileTypeIcon.textContent = ext.toUpperCase();
        if (selectedFilePreview) selectedFilePreview.style.display = "flex";

        const multiDrawer = document.getElementById("multiPdfDrawer");
        const multiList = document.getElementById("multiPdfList");
        if (multiDrawer && multiList) {
            if (files.length > 1) {
                multiList.innerHTML = Array.from(files).map(f => `
                    <div class="multi-pdf-item">
                        <span class="multi-pdf-name">${escapeHtml(f.name)}</span>
                        <span class="multi-pdf-size">${formatFileSize(f.size)}</span>
                    </div>
                `).join("");
                multiDrawer.style.display = "block";
            } else {
                multiDrawer.style.display = "none";
            }
        }
    }

    if (dropZone && fileInput) {
        ["dragenter", "dragover"].forEach((eventName) => {
            dropZone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropZone.classList.add("dragover");
            }, false);
        });

        ["dragleave", "drop"].forEach((eventName) => {
            dropZone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropZone.classList.remove("dragover");
            }, false);
        });

        dropZone.addEventListener("drop", (e) => {
            const dt = e.dataTransfer;
            if (dt && dt.files && dt.files.length > 0) {
                fileInput.files = dt.files;
                handleFileSelection(dt.files);
            }
        });

        fileInput.addEventListener("change", function () {
            if (this.files && this.files.length > 0) {
                handleFileSelection(this.files);
            }
        });
    }

    if (btnRemoveFile && fileInput) {
        btnRemoveFile.addEventListener("click", function () {
            fileInput.value = "";
            if (selectedFilePreview) selectedFilePreview.style.display = "none";
            const multiDrawer = document.getElementById("multiPdfDrawer");
            if (multiDrawer) multiDrawer.style.display = "none";
        });
    }

    // =======================================================
    // 5. SUBMIT & ANALYZE WORKFLOW
    // =======================================================
    if (uploadForm) {
        uploadForm.addEventListener("submit", async function (e) {
            e.preventDefault();

            if (!fileInput.files || fileInput.files.length === 0) {
                showToast("Select at least one study notes file (PDF, DOCX, TXT, PNG, or JPG).", "warning");
                return;
            }

            const files = fileInput.files;
            currentPrimaryFileName = files[0].name.replace(/\.[^/.]+$/, "");

            if (analyzeBtn) {
                analyzeBtn.disabled = true;
                analyzeBtn.innerHTML = `
                    <div class="spinner-clean spinner-light"></div>
                    <span>Analyzing notes...</span>
                `;
            }

            if (loadingElem) {
                loadingElem.style.display = "block";
                if (progressStatusText) {
                    progressStatusText.textContent = "Reading pages and running OCR where needed...";
                }
            }

            const t1 = setTimeout(() => {
                if (progressStatusText) progressStatusText.textContent = "Indexing key terms, formulas, and page boundaries...";
            }, 1800);

            const t2 = setTimeout(() => {
                if (progressStatusText) progressStatusText.textContent = "Generating summaries, flashcards, quiz, and voice scripts...";
            }, 4000);

            const formData = new FormData();
            for (let i = 0; i < files.length; i++) {
                formData.append("notes", files[i]);
            }
            formData.append("mode", "full");
            formData.append("level", activeLevel);

            try {
                const response = await fetch("/analyze", {
                    method: "POST",
                    body: formData
                });

                clearTimeout(t1);
                clearTimeout(t2);

                if (response.status === 401) {
                    showToast("Please log in or create an account before analyzing study documents.", "warning");
                    window.location.href = "/login";
                    return;
                }

                const data = await response.json();

                if (data.error) {
                    showToast("Analysis error: " + data.error, "error");
                    return;
                }

                currentStudyKit = data;
                currentMarkdownResult = data.result || "";

                if (activeDocName) activeDocName.textContent = data.filename || currentPrimaryFileName;
                if (activePageBadge) activePageBadge.textContent = `${data.page_count || 1} Pages`;

                renderSmartSummary(currentMarkdownResult, data.warning, data.warning_detail);
                renderAktuExamMode(data.aktu);

                if (data.flashcards && data.flashcards.length > 0) {
                    currentFlashcardIndex = 0;
                    renderFlashcard(0);
                }

                if (data.quiz && data.quiz.length > 0) {
                    renderQuiz(data.quiz);
                }

                if (data.voice_script) {
                    renderVoiceScript(data.voice_script);
                }

                const studioSection = document.getElementById("studio");
                if (studioSection) {
                    studioSection.scrollIntoView({ behavior: "smooth", block: "start" });
                }

            } catch (err) {
                clearTimeout(t1);
                clearTimeout(t2);
                console.error("Analysis request failed:", err);
                showToast("Connection failed. Check your internet connection or server status.", "error");
            } finally {
                if (loadingElem) loadingElem.style.display = "none";
                if (analyzeBtn) {
                    analyzeBtn.disabled = false;
                    analyzeBtn.innerHTML = `
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
                        Analyze With Gemini
                    `;
                }
            }
        });
    }

    // =======================================================
    // 6. SMART SUMMARY & CITATIONS
    // =======================================================
    function renderSmartSummary(markdownText, warning, warningDetail) {
        if (!resultContainer) return;

        let renderedHtml = typeof marked !== "undefined"
            ? marked.parse(markdownText)
            : escapeHtml(markdownText).replace(/\n/g, "<br>");

        renderedHtml = renderedHtml.replace(/\[Page\s+(\d+)\]/gi, (match, pageNum) => {
            return `<span class="citation-pill" onclick="inspectCitation('${pageNum}')">[Page ${pageNum}]</span>`;
        });

        let warningHtml = "";
        if (warning) {
            warningHtml = `
                <div class="callout-warning">
                    <strong>Notice: ${escapeHtml(warning)}</strong>
                    ${escapeHtml(warningDetail || "")}
                </div>
            `;
        }

        resultContainer.innerHTML = `
            ${warningHtml}
            <div class="ai-rendered-output">
                ${renderedHtml}
            </div>
        `;

        if (typeof renderMathInElement === "function") {
            renderMathInElement(resultContainer, {
                delimiters: [
                    { left: "$$", right: "$$", display: true },
                    { left: "$", right: "$", display: false }
                ]
            });
        }
    }

    window.inspectCitation = function (pageNum) {
        showToast(`Source reference: Page ${pageNum} in ${activeDocName ? activeDocName.textContent : "your uploaded notes"}.`);
    };

    // =======================================================
    // 7. ASK YOUR PDF
    // =======================================================
    const askForm = document.getElementById("askForm");
    const askInput = document.getElementById("askInput");
    const chatHistoryStream = document.getElementById("chatHistoryStream");
    const btnSendChat = document.getElementById("btnSendChat");

    window.quickAsk = function (questionText) {
        if (askInput) {
            askInput.value = questionText;
            if (askForm) askForm.dispatchEvent(new Event("submit"));
        }
    };

    if (askForm) {
        askForm.addEventListener("submit", async function (e) {
            e.preventDefault();
            const question = (askInput.value || "").trim();
            if (!question) return;

            if (chatHistoryStream) {
                const userBubble = document.createElement("div");
                userBubble.className = "chat-msg user-msg";
                userBubble.innerHTML = `<div class="chat-bubble">${escapeHtml(question)}</div>`;
                chatHistoryStream.appendChild(userBubble);
                chatHistoryStream.scrollTop = chatHistoryStream.scrollHeight;
            }

            askInput.value = "";
            if (btnSendChat) btnSendChat.disabled = true;

            const loadingBubble = document.createElement("div");
            loadingBubble.className = "chat-msg ai-msg";
            loadingBubble.id = "chatAiLoading";
            loadingBubble.innerHTML = `
                <div class="chat-bubble" style="display:flex;align-items:center;gap:8px;">
                    <div class="spinner-clean" style="width:14px;height:14px;"></div>
                    <span>Searching notes for cited answer...</span>
                </div>
            `;
            if (chatHistoryStream) {
                chatHistoryStream.appendChild(loadingBubble);
                chatHistoryStream.scrollTop = chatHistoryStream.scrollHeight;
            }

            try {
                const res = await fetch("/ask_pdf", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        question: question,
                        level: activeLevel,
                        filename: currentPrimaryFileName
                    })
                });

                if (res.redirected && res.url.includes("/login")) {
                    if (loadingBubble && loadingBubble.parentNode) loadingBubble.parentNode.removeChild(loadingBubble);
                    showToast("Please log in first to ask questions from your notes.", "warning");
                    return;
                }

                const data = await res.json();
                if (loadingBubble && loadingBubble.parentNode) {
                    loadingBubble.parentNode.removeChild(loadingBubble);
                }

                if (chatHistoryStream) {
                    const aiBubble = document.createElement("div");
                    aiBubble.className = "chat-msg ai-msg";

                    const rawAnswer = data.error ? `Error: ${data.error}` : (data.answer || "");
                    let answerHtml = typeof marked !== "undefined" ? marked.parse(rawAnswer) : escapeHtml(rawAnswer);
                    answerHtml = answerHtml.replace(/\[Page\s+(\d+)\]/gi, (m, p) => `<span class="citation-pill" onclick="inspectCitation('${p}')">[Page ${p}]</span>`);

                    aiBubble.innerHTML = `<div class="chat-bubble">${answerHtml}</div>`;
                    chatHistoryStream.appendChild(aiBubble);
                    chatHistoryStream.scrollTop = chatHistoryStream.scrollHeight;

                    if (typeof renderMathInElement === "function") {
                        renderMathInElement(aiBubble, {
                            delimiters: [
                                { left: "$$", right: "$$", display: true },
                                { left: "$", right: "$", display: false }
                            ]
                        });
                    }
                }
            } catch (err) {
                if (loadingBubble && loadingBubble.parentNode) {
                    loadingBubble.parentNode.removeChild(loadingBubble);
                }
                showToast("Could not send question. Ensure you are logged in and notes are uploaded.", "warning");
            } finally {
                if (btnSendChat) btnSendChat.disabled = false;
            }
        });
    }

    // =======================================================
    // 8. EXAM MODE
    // =======================================================
    const aktuSubContent = document.getElementById("aktuSubContent");
    const aktuSubtabBtns = document.querySelectorAll(".aktu-subtab-btn");

    aktuSubtabBtns.forEach(btn => {
        btn.addEventListener("click", function () {
            aktuSubtabBtns.forEach(b => b.classList.remove("active"));
            this.classList.add("active");
            displayAktuSubtab(this.dataset.subtab);
        });
    });

    let currentAktuData = null;

    function renderAktuExamMode(aktu) {
        currentAktuData = aktu;
        displayAktuSubtab("secA");
    }

    function displayAktuSubtab(subtab) {
        if (!aktuSubContent) return;
        if (!currentAktuData) {
            aktuSubContent.innerHTML = `
                <div class="dashboard-empty-state">
                    <div class="empty-state-icon">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"></path><path d="M6 12v5c3 3 9 3 12 0v-5"></path></svg>
                    </div>
                    <h4 class="empty-state-heading">Exam Format Mode</h4>
                    <p class="empty-state-sub">Upload notes and click Analyze With Gemini to generate 2-mark, 7-mark, and 10-mark answers.</p>
                </div>
            `;
            return;
        }

        if (subtab === "secA") {
            const list = currentAktuData.section_a_2m || [];
            aktuSubContent.innerHTML = list.map((item, idx) => `
                <div class="aktu-card-item">
                    <div class="aktu-card-q">
                        <span>Q${idx + 1}: ${escapeHtml(item.q)}</span>
                        <span class="prediction-badge">2 Marks</span>
                    </div>
                    <div class="aktu-card-ans">${escapeHtml(item.a)}</div>
                </div>
            `).join("");
        } else if (subtab === "secB") {
            const list = currentAktuData.section_b_7m || [];
            aktuSubContent.innerHTML = list.map((item, idx) => `
                <div class="aktu-card-item">
                    <div class="aktu-card-q">
                        <span>Q${idx + 1}: ${escapeHtml(item.q)}</span>
                        <span class="prediction-badge">7 Marks</span>
                    </div>
                    <div class="aktu-card-ans">
                        ${item.answer ? `<p class="aktu-answer-para">${escapeHtml(item.answer).replace(/\n/g, "<br>")}</p>` : ""}
                        ${(item.points && item.points.length) ? `
                            <strong>Key Points &amp; Structure:</strong>
                            <ul class="aktu-points-list">
                                ${item.points.map(p => `<li>${escapeHtml(p)}</li>`).join("")}
                            </ul>
                        ` : ""}
                        ${item.diagram ? `<pre class="preview-diagram">${escapeHtml(item.diagram)}</pre>` : ""}
                    </div>
                </div>
            `).join("");
        } else if (subtab === "secC") {
            const list = currentAktuData.section_c_10m || [];
            aktuSubContent.innerHTML = list.map((item, idx) => `
                <div class="aktu-card-item">
                    <div class="aktu-card-q">
                        <span>Q${idx + 1}: ${escapeHtml(item.q)}</span>
                        <span class="prediction-badge badge-crimson">10 Marks</span>
                    </div>
                    <div class="aktu-card-ans">
                        ${item.answer ? `<p class="aktu-answer-para">${escapeHtml(item.answer).replace(/\n/g, "<br>")}</p>` : ""}
                        ${(item.points && item.points.length) ? `
                            <strong>Detailed Step-by-Step Breakdown:</strong>
                            <ul class="aktu-points-list">
                                ${item.points.map(p => `<li>${escapeHtml(p)}</li>`).join("")}
                            </ul>
                        ` : ""}
                        ${item.diagram ? `<pre class="preview-diagram">${escapeHtml(item.diagram)}</pre>` : ""}
                    </div>
                </div>
            `).join("");
        } else if (subtab === "secPred") {
            const preds = currentAktuData.predicted_topics || [];
            aktuSubContent.innerHTML = `
                <div class="aktu-intro-note">
                    Core topics highlighted directly from your uploaded document:
                </div>
                ${preds.map(p => `
                    <div class="aktu-card-item aktu-topic-row">
                        <div>
                            <strong class="aktu-topic-title">${escapeHtml(p.topic)}</strong>
                            <div class="aktu-topic-source">${escapeHtml(p.frequency)}</div>
                        </div>
                        <div class="prediction-badge">
                            ${escapeHtml(p.probability)}
                        </div>
                    </div>
                `).join("")}
            `;
        }

        if (typeof renderMathInElement === "function") {
            renderMathInElement(aktuSubContent, {
                delimiters: [
                    { left: "$$", right: "$$", display: true },
                    { left: "$", right: "$", display: false }
                ]
            });
        }
    }

    // =======================================================
    // 9. INTERACTIVE 3D FLASHCARDS
    // =======================================================
    const flashcardInner = document.getElementById("flashcardInner");
    const flashcardCounter = document.getElementById("flashcardCounter");
    const flashcardTopicTag = document.getElementById("flashcardTopicTag");
    const fcFrontTag = document.getElementById("fcFrontTag");
    const fcFrontTerm = document.getElementById("fcFrontTerm");
    const fcBackDef = document.getElementById("fcBackDef");

    window.toggleFlashcardFlip = function () {
        if (flashcardInner) {
            flashcardInner.classList.toggle("is-flipped");
        }
    };

    window.nextFlashcard = function () {
        if (!currentStudyKit || !currentStudyKit.flashcards) return;
        const cards = currentStudyKit.flashcards;
        currentFlashcardIndex = (currentFlashcardIndex + 1) % cards.length;
        if (flashcardInner) flashcardInner.classList.remove("is-flipped");
        setTimeout(() => {
            renderFlashcard(currentFlashcardIndex);
        }, 140);
    };

    function renderFlashcard(index) {
        if (!currentStudyKit || !currentStudyKit.flashcards || currentStudyKit.flashcards.length === 0) return;
        const cards = currentStudyKit.flashcards;
        const card = cards[index];

        if (flashcardCounter) flashcardCounter.textContent = `Card ${index + 1} of ${cards.length}`;
        if (flashcardTopicTag) flashcardTopicTag.textContent = card.topic || "Study Deck";
        if (fcFrontTag) fcFrontTag.textContent = `${card.difficulty || "Key Term"} · Page ${card.page || 1}`;
        if (fcFrontTerm) fcFrontTerm.textContent = card.term;
        if (fcBackDef) fcBackDef.innerHTML = escapeHtml(card.definition).replace(/\n/g, "<br>");

        if (typeof renderMathInElement === "function") {
            const mathOpts = {
                delimiters: [
                    { left: "$$", right: "$$", display: true },
                    { left: "$", right: "$", display: false }
                ]
            };
            if (fcFrontTerm) renderMathInElement(fcFrontTerm, mathOpts);
            if (fcBackDef) renderMathInElement(fcBackDef, mathOpts);
        }
    }

    document.addEventListener("keydown", function (e) {
        if (activeView === "flashcards" && (e.code === "Space" || e.key === " ")) {
            const tag = e.target && e.target.tagName;
            if (tag === "INPUT" || tag === "TEXTAREA") return;
            e.preventDefault();
            toggleFlashcardFlip();
        }
    });

    // =======================================================
    // 10. AI QUIZ & MOCK TEST
    // =======================================================
    const quizQuestionsContainer = document.getElementById("quizQuestionsContainer");
    const quizTimerText = document.getElementById("quizTimerText");
    const quizScoreTracker = document.getElementById("quizScoreTracker");
    const weakTopicsTray = document.getElementById("weakTopicsTray");
    const weakTopicsList = document.getElementById("weakTopicsList");

    function startQuizTimer() {
        if (quizTimerInterval) clearInterval(quizTimerInterval);
        quizRemainingSeconds = 480;
        quizTimerInterval = setInterval(() => {
            if (quizRemainingSeconds <= 0) {
                clearInterval(quizTimerInterval);
                if (quizTimerText) quizTimerText.textContent = "00:00 (Done)";
                return;
            }
            quizRemainingSeconds--;
            const mins = Math.floor(quizRemainingSeconds / 60).toString().padStart(2, "0");
            const secs = (quizRemainingSeconds % 60).toString().padStart(2, "0");
            if (quizTimerText) quizTimerText.textContent = `${mins}:${secs}`;
        }, 1000);
    }

    function normalizeQuizLetter(val, fallbackIdx = 0) {
        const s = String(val || "").trim().toUpperCase();
        const match = s.match(/^(?:OPTION\s+)?([A-D])\b/);
        if (match) return match[1];
        if (s && ["A", "B", "C", "D"].includes(s.charAt(0))) return s.charAt(0);
        return ["A", "B", "C", "D"][fallbackIdx] || "A";
    }

    function renderQuiz(questions) {
        userQuizAnswers = {};
        if (!quizQuestionsContainer) return;

        quizQuestionsContainer.innerHTML = questions.map((q, idx) => {
            const correctLetter = normalizeQuizLetter(q.answer, 0);
            return `
            <div class="quiz-question-card" id="qCard_${escapeHtml(q.id)}">
                <div class="quiz-q-num">Question ${idx + 1} — ${escapeHtml(q.topic || "Notes Review")}</div>
                <div class="quiz-q-title">${escapeHtml(q.question)}</div>
                <div class="quiz-options-list">
                    ${(q.options || []).map((opt, optIdx) => {
                        const optLetter = normalizeQuizLetter(opt, optIdx);
                        return `
                            <button type="button" class="quiz-option-btn" data-qid="${escapeHtml(q.id)}" data-letter="${optLetter}" data-correct="${correctLetter}">
                                ${escapeHtml(opt)}
                            </button>
                        `;
                    }).join("")}
                </div>
                <div class="quiz-explanation-box" id="qExpl_${escapeHtml(q.id)}" style="display:none;">
                    <strong>Explanation:</strong> ${escapeHtml(q.explanation)}
                </div>
            </div>
        `;
        }).join("");

        quizQuestionsContainer.querySelectorAll(".quiz-option-btn").forEach(btn => {
            btn.addEventListener("click", function () {
                window.selectQuizAnswer(this.dataset.qid, this.dataset.letter, this.dataset.correct);
            });
        });

        if (quizScoreTracker) quizScoreTracker.textContent = `Score: 0 / ${questions.length}`;
        if (weakTopicsTray) weakTopicsTray.style.display = "none";
        if (typeof renderMathInElement === "function") {
            renderMathInElement(quizQuestionsContainer, {
                delimiters: [
                    { left: "$$", right: "$$", display: true },
                    { left: "$", right: "$", display: false }
                ]
            });
        }
        startQuizTimer();
    }

    window.selectQuizAnswer = function (qid, chosenOpt, correctOpt) {
        if (userQuizAnswers[qid]) return;
        const chosenLetter = normalizeQuizLetter(chosenOpt, 0);
        const correctLetter = normalizeQuizLetter(correctOpt, 0);
        userQuizAnswers[qid] = chosenLetter;

        const parentCard = document.getElementById(`qCard_${qid}`);
        const explBox = document.getElementById(`qExpl_${qid}`);

        if (parentCard) {
            const allBtns = parentCard.querySelectorAll(".quiz-option-btn");
            allBtns.forEach(b => {
                b.disabled = true;
                const letter = b.dataset.letter || normalizeQuizLetter(b.textContent, 0);
                if (letter === correctLetter) {
                    b.classList.add("correct");
                } else if (letter === chosenLetter && chosenLetter !== correctLetter) {
                    b.classList.add("incorrect");
                }
            });
        }

        if (explBox) explBox.style.display = "block";

        if (!currentStudyKit || !currentStudyKit.quiz) return;
        const total = currentStudyKit.quiz.length;
        let correctCount = 0;
        const mistakes = [];

        currentStudyKit.quiz.forEach(q => {
            const ans = userQuizAnswers[q.id];
            const qCorrect = normalizeQuizLetter(q.answer, 0);
            if (ans === qCorrect) {
                correctCount++;
            } else if (ans && ans !== qCorrect) {
                mistakes.push(q.topic || "Core Concept");
            }
        });

        if (quizScoreTracker) {
            quizScoreTracker.textContent = `Score: ${correctCount} / ${total}`;
        }

        if (mistakes.length > 0 && weakTopicsTray && weakTopicsList) {
            weakTopicsTray.style.display = "block";
            const uniqueWeak = Array.from(new Set(mistakes));
            weakTopicsList.innerHTML = uniqueWeak.map(w => `<span class="weak-tag">Review: ${escapeHtml(w)}</span>`).join("");
        }
    };

    // =======================================================
    // 11. VOICE TUTOR (WEB SPEECH API)
    // =======================================================
    const voiceWave = document.getElementById("voiceWave");
    const voiceScriptBox = document.getElementById("voiceScriptBox");
    const btnVoiceEnglish = document.getElementById("btnVoiceEnglish");
    const btnVoiceHinglish = document.getElementById("btnVoiceHinglish");
    const btnMicVoice = document.getElementById("btnMicVoice");
    const btnPlayVoiceIcon = document.getElementById("btnPlayVoiceIcon");
    const voiceStatusBadge = document.getElementById("voiceStatusBadge");

    const DEFAULT_VOICE_SCRIPTS = {
        hinglish: "Sunho dhyan se. Notes upload karne ke baad main aapke syllabus topics Hinglish mein explain karunga. Sunne ke liye Play dabayein ya neeche question type karke Send karein.",
        english: "Upload your study notes on the left to generate a spoken study script, or enter any topic question below and click Send to listen."
    };

    function getBestVoice(targetLang) {
        if (!('speechSynthesis' in window)) return null;
        const voices = window.speechSynthesis.getVoices() || [];
        if (voices.length === 0) return null;

        if (targetLang === "hi-IN" || targetLang === "hinglish") {
            return voices.find(v => v.lang === "hi-IN" || v.lang === "hi_IN") ||
                   voices.find(v => v.lang.includes("IN") || v.name.toLowerCase().includes("india") || v.name.toLowerCase().includes("hindi")) ||
                   voices.find(v => v.lang.startsWith("hi")) ||
                   voices.find(v => v.lang.startsWith("en-IN")) ||
                   voices[0];
        }
        return voices.find(v => (v.lang === "en-US" || v.lang === "en_US") && (v.name.includes("Google") || v.name.includes("Natural") || v.name.includes("Samantha"))) ||
               voices.find(v => v.lang.startsWith("en-US")) ||
               voices.find(v => v.lang.startsWith("en")) ||
               voices[0];
    }

    if ('speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = function () {
            window.speechSynthesis.getVoices();
        };
    }

    window.switchVoiceLang = function (lang) {
        voiceLanguage = lang;
        if (btnVoiceEnglish) btnVoiceEnglish.classList.toggle("active", lang === "english");
        if (btnVoiceHinglish) btnVoiceHinglish.classList.toggle("active", lang !== "english");

        renderVoiceScript(currentStudyKit && currentStudyKit.voice_script ? currentStudyKit.voice_script : null);

        if (window.speechSynthesis && window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
            resetVoiceUI();
        }
    };

    function renderVoiceScript(voiceScript) {
        if (!voiceScriptBox) return;
        const script = voiceScript
            ? (voiceLanguage === "hinglish" ? voiceScript.hinglish : voiceScript.english)
            : (DEFAULT_VOICE_SCRIPTS[voiceLanguage] || DEFAULT_VOICE_SCRIPTS.english);
        voiceScriptBox.textContent = script || DEFAULT_VOICE_SCRIPTS.english;
    }

    renderVoiceScript(null);

    const PLAY_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="7 5 19 12 7 19 7 5"></polygon></svg>';
    const PAUSE_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"></rect><rect x="14" y="5" width="4" height="14" rx="1"></rect></svg>';

    function resetVoiceUI() {
        if (voiceWave) voiceWave.classList.remove("playing");
        if (btnPlayVoiceIcon) btnPlayVoiceIcon.innerHTML = PLAY_SVG;
        if (voiceStatusBadge) voiceStatusBadge.textContent = "";
    }

    window.playVoiceNarration = function (textOverride) {
        if (!('speechSynthesis' in window)) {
            showToast("Web Speech API is not supported in this browser. Try Chrome, Edge, or Safari.", "warning");
            return;
        }

        if (window.speechSynthesis.speaking && !textOverride) {
            window.speechSynthesis.cancel();
            resetVoiceUI();
            return;
        }

        window.speechSynthesis.cancel();
        if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
        }

        const textToSpeak = textOverride || (voiceScriptBox ? voiceScriptBox.innerText.trim() : "");
        if (!textToSpeak) return;

        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        const targetLang = voiceLanguage === "hinglish" ? "hi-IN" : "en-US";
        utterance.lang = targetLang;

        const matchedVoice = getBestVoice(targetLang);
        if (matchedVoice) utterance.voice = matchedVoice;
        utterance.rate = 0.95;
        utterance.pitch = 1.0;

        if (voiceWave) voiceWave.classList.add("playing");
        if (btnPlayVoiceIcon) btnPlayVoiceIcon.innerHTML = PAUSE_SVG;
        if (voiceStatusBadge) voiceStatusBadge.textContent = "Speaking lecture explanation";

        utterance.onend = resetVoiceUI;
        utterance.onerror = function (e) {
            console.warn("Speech error:", e);
            resetVoiceUI();
        };

        window._activeUtterance = utterance;
        window.speechSynthesis.speak(utterance);
    };

    window.pauseVoiceNarration = function () {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
        resetVoiceUI();
    };

    window.quickVoiceAsk = function (query) {
        const input = document.getElementById("voiceQuestionInput");
        if (input) {
            input.value = query;
            window.submitVoiceQuery(query);
        }
    };

    window.handleVoiceSubmit = function (event) {
        if (event) event.preventDefault();
        const input = document.getElementById("voiceQuestionInput");
        const query = input ? input.value.trim() : "";
        if (!query) return;
        window.submitVoiceQuery(query);
    };

    window.submitVoiceQuery = async function (query) {
        const btnVoiceSend = document.getElementById("btnVoiceSend");

        if (voiceStatusBadge) {
            voiceStatusBadge.textContent = "Preparing spoken explanation...";
        }
        if (btnVoiceSend) {
            btnVoiceSend.disabled = true;
            btnVoiceSend.innerHTML = `<span>Sending...</span>`;
        }

        try {
            const response = await fetch("/voice_tutor", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    topic: query,
                    language: voiceLanguage,
                    filename: currentPrimaryFileName || "document.pdf",
                    context: currentMarkdownResult || ""
                })
            });

            if (response.redirected && response.url.includes("/login")) {
                showToast("Please log in first to ask Voice Tutor.", "warning");
                return;
            }
            if (!response.ok) {
                throw new Error("HTTP error " + response.status);
            }

            const data = await response.json();
            if (data && data.script) {
                if (voiceScriptBox) {
                    voiceScriptBox.innerHTML = `
                        <div class="voice-topic-heading">Topic: ${escapeHtml(query)}</div>
                        <div>${escapeHtml(data.script)}</div>
                    `;
                }
                if (voiceStatusBadge) {
                    voiceStatusBadge.textContent = "Speaking response";
                }
                window.playVoiceNarration(data.script);
            }
        } catch (err) {
            console.warn("Voice tutor fetch fallback:", err);
            const fallback = voiceLanguage === "hinglish"
                ? `Sunho dhyan se. ${query} samajhne ke liye sabse pehle iski main definition likhein aur phir ek simple diagram aur example add karein.`
                : `Regarding ${query}, focus first on stating a precise definition followed by a structured example and key steps from your notes.`;
            if (voiceScriptBox) {
                voiceScriptBox.innerHTML = `
                    <div class="voice-topic-heading">Topic: ${escapeHtml(query)}</div>
                    <div>${escapeHtml(fallback)}</div>
                `;
            }
            window.playVoiceNarration(fallback);
        } finally {
            if (btnVoiceSend) {
                btnVoiceSend.disabled = false;
                btnVoiceSend.innerHTML = `<span>Send</span> <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>`;
            }
            const input = document.getElementById("voiceQuestionInput");
            if (input) input.value = "";
        }
    };

    window.startVoiceInput = function () {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            showToast("Speech recognition is not supported in this browser. Try Chrome or Edge.", "warning");
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = voiceLanguage === "hinglish" ? "hi-IN" : "en-US";
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        if (btnMicVoice) btnMicVoice.classList.add("speaking");
        if (voiceStatusBadge) voiceStatusBadge.textContent = "Listening for your question...";

        recognition.onresult = function (event) {
            if (btnMicVoice) btnMicVoice.classList.remove("speaking");
            if (voiceStatusBadge) voiceStatusBadge.textContent = "Question captured, generating answer...";
            const spokenQuery = event.results[0][0].transcript;

            const voiceInput = document.getElementById("voiceQuestionInput");
            if (voiceInput) {
                voiceInput.value = spokenQuery;
                window.submitVoiceQuery(spokenQuery);
            } else if (askInput) {
                askInput.value = spokenQuery;
                switchStudioView("ask");
                if (askForm) askForm.dispatchEvent(new Event("submit"));
            }
        };

        recognition.onerror = function (err) {
            console.warn("Speech recognition error:", err);
            if (btnMicVoice) btnMicVoice.classList.remove("speaking");
            if (voiceStatusBadge) voiceStatusBadge.textContent = "Microphone unavailable; try typing your question.";
            setTimeout(() => { if (voiceStatusBadge) voiceStatusBadge.textContent = ""; }, 3000);
        };

        recognition.onend = function () {
            if (btnMicVoice) btnMicVoice.classList.remove("speaking");
        };

        try {
            recognition.start();
        } catch (err) {
            console.warn("Recognition already started:", err);
        }
    };

    // =======================================================
    // 12. UTILITY ACTIONS (COPY, DOWNLOAD, MOBILE MENU)
    // =======================================================
    if (copyBtn) {
        copyBtn.addEventListener("click", function () {
            if (!currentMarkdownResult) {
                showToast("Upload and analyze notes before copying.", "warning");
                return;
            }

            navigator.clipboard.writeText(currentMarkdownResult).then(() => {
                const originalHtml = copyBtn.innerHTML;
                copyBtn.innerHTML = `<span>Copied</span>`;
                setTimeout(() => {
                    copyBtn.innerHTML = originalHtml;
                }, 2000);
            }).catch(() => {
                showToast("Failed to copy text to clipboard.", "error");
            });
        });
    }

    if (downloadBtn) {
        downloadBtn.addEventListener("click", function () {
            if (!currentMarkdownResult) {
                showToast("Upload and analyze notes before downloading.", "warning");
                return;
            }

            const blob = new Blob([currentMarkdownResult], { type: "text/markdown;charset=utf-8" });
            const link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = `${currentPrimaryFileName}_Study_Guide.md`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
    }

    // Mobile Menu Toggle with Clean SVG Swap
    const mobileMenuToggle = document.getElementById("mobileMenuToggle");
    const navLinks = document.getElementById("primaryNavLinks") || document.querySelector(".nav-links");
    const MENU_ICON_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"></line><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="18" x2="20" y2="18"></line></svg>`;
    const CLOSE_ICON_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;

    if (mobileMenuToggle && navLinks) {
        mobileMenuToggle.addEventListener("click", function () {
            const isOpen = navLinks.classList.toggle("mobile-open");
            mobileMenuToggle.innerHTML = isOpen ? CLOSE_ICON_SVG : MENU_ICON_SVG;
            mobileMenuToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
        });

        navLinks.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", function () {
                navLinks.classList.remove("mobile-open");
                mobileMenuToggle.innerHTML = MENU_ICON_SVG;
                mobileMenuToggle.setAttribute("aria-expanded", "false");
            });
        });
    }

    // ==========================================
    // CAPABILITIES SHOWCASE TABS, DOCK & FOOTER DEEP LINKS
    // ==========================================
    const showcaseTabBtns = document.querySelectorAll(".showcase-tab-btn");
    const showcaseDockBtns = document.querySelectorAll(".dock-item[data-dock-target]");
    const showcasePanels = document.querySelectorAll(".showcase-panel");

    function activateShowcaseTab(targetId) {
        if (!targetId) return;
        showcaseTabBtns.forEach(b => b.classList.toggle("active", b.getAttribute("data-target") === targetId));
        showcaseDockBtns.forEach(d => d.classList.toggle("active", d.getAttribute("data-dock-target") === targetId));
        showcasePanels.forEach(p => p.classList.toggle("active", p.id === targetId));
    }

    if (showcaseTabBtns.length > 0 && showcasePanels.length > 0) {
        showcaseTabBtns.forEach(btn => {
            btn.addEventListener("click", function () {
                activateShowcaseTab(this.getAttribute("data-target"));
            });
        });
    }

    if (showcaseDockBtns.length > 0) {
        showcaseDockBtns.forEach(btn => {
            btn.addEventListener("click", function () {
                activateShowcaseTab(this.getAttribute("data-dock-target"));
            });
        });
    }

    // Password Visibility Toggle (Login / Signup)
    const EYE_OPEN_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
    const EYE_OFF_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`;

    document.querySelectorAll(".password-toggle-btn[data-toggle-target]").forEach(btn => {
        btn.addEventListener("click", function () {
            const target = document.getElementById(this.getAttribute("data-toggle-target"));
            if (!target) return;
            const reveal = target.type === "password";
            target.type = reveal ? "text" : "password";
            this.innerHTML = reveal ? EYE_OFF_SVG : EYE_OPEN_SVG;
            this.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
        });
    });

    // Dynamic Filter Toolbar (History Page)
    const historyToolbar = document.getElementById("historyFilterToolbar");
    const historyFilterToggle = document.getElementById("historyFilterToggle");
    const historySearchInput = document.getElementById("historySearchInput");

    if (historyToolbar && historyFilterToggle && historySearchInput) {
        historyFilterToggle.addEventListener("click", function () {
            const expanded = historyToolbar.classList.toggle("is-expanded");
            this.setAttribute("aria-expanded", expanded ? "true" : "false");
            if (expanded) {
                setTimeout(() => historySearchInput.focus(), 60);
            } else {
                historySearchInput.value = "";
                document.querySelectorAll(".history-card-item").forEach(card => {
                    card.style.display = "";
                });
            }
        });

        document.addEventListener("click", function (e) {
            if (!historyToolbar.contains(e.target) && !historySearchInput.value.trim()) {
                historyToolbar.classList.remove("is-expanded");
                historyFilterToggle.setAttribute("aria-expanded", "false");
            }
        });

        historySearchInput.addEventListener("input", function () {
            const q = this.value.trim().toLowerCase();
            document.querySelectorAll(".history-card-item").forEach(card => {
                const hay = (card.getAttribute("data-search-text") || card.textContent || "").toLowerCase();
                card.style.display = !q || hay.includes(q) ? "" : "none";
            });
        });
    }

    // Subtle GSAP Entrance (Respects Reduced Motion)
    if (typeof gsap !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        if (typeof ScrollTrigger !== "undefined") {
            gsap.registerPlugin(ScrollTrigger);
        }
        const heroItems = document.querySelectorAll(".gsap-hero-item");
        if (heroItems.length > 0) {
            gsap.from(heroItems, {
                opacity: 0,
                y: 16,
                duration: 0.55,
                stagger: 0.08,
                ease: "power3.out",
                clearProps: "transform,opacity"
            });
        }
        const stepCards = document.querySelectorAll(".gsap-step-card");
        if (stepCards.length > 0 && typeof ScrollTrigger !== "undefined") {
            gsap.from(stepCards, {
                opacity: 0,
                y: 16,
                duration: 0.45,
                stagger: 0.08,
                ease: "power2.out",
                clearProps: "transform,opacity",
                scrollTrigger: {
                    trigger: ".steps-grid",
                    start: "top 85%",
                    once: true
                }
            });
        }
    }

    // Wire footer links targeting specific capability panels
    document.querySelectorAll('.footer-nav a[data-target]').forEach(link => {
        link.addEventListener("click", function (e) {
            const targetId = this.getAttribute("data-target");
            if (targetId) {
                e.preventDefault();
                activateShowcaseTab(targetId);
                const featuresEl = document.getElementById("features");
                if (featuresEl) {
                    featuresEl.scrollIntoView({ behavior: "smooth", block: "start" });
                }
            }
        });
    });

    // ==========================================
    // FAQ ACCORDION
    // ==========================================
    const faqAccordionTriggers = document.querySelectorAll(".faq-accordion-trigger");
    if (faqAccordionTriggers.length > 0) {
        faqAccordionTriggers.forEach(trigger => {
            trigger.addEventListener("click", function () {
                const item = this.closest(".faq-accordion-item");
                if (!item) return;

                const isOpen = item.classList.contains("is-open");

                document.querySelectorAll(".faq-accordion-item.is-open").forEach(openItem => {
                    if (openItem !== item) {
                        openItem.classList.remove("is-open");
                        const otherBtn = openItem.querySelector(".faq-accordion-trigger");
                        if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
                    }
                });

                item.classList.toggle("is-open", !isOpen);
                this.setAttribute("aria-expanded", !isOpen ? "true" : "false");
            });
        });
    }

    // ==========================================
    // 3D FLASHCARD INTERACTIVE FLIP
    // ==========================================
    const demoFlipCard = document.getElementById("demoFlipCard");
    if (demoFlipCard) {
        demoFlipCard.addEventListener("click", function () {
            this.classList.toggle("flipped");
        });
    }

    // ==========================================
    // VOICE TUTOR SHOWCASE PREVIEW
    // ==========================================
    const showcaseVoicePlayBtn = document.getElementById("showcaseVoicePlayBtn");
    const showcaseVoiceIcon = document.getElementById("showcaseVoiceIcon");
    const showcaseVoiceQuote = document.getElementById("showcaseVoiceQuote");
    const showcaseVoiceEq = document.getElementById("showcaseVoiceEq");
    const showcaseVoiceEn = document.getElementById("showcaseVoiceEn");
    const showcaseVoiceHi = document.getElementById("showcaseVoiceHi");

    let showcaseLang = "hinglish";
    const SHOWCASE_QUOTES = {
        hinglish: "Sunho dhyan se. Deadlock se bachne ke liye chaar conditions me se ek ko tod do: Mutual Exclusion, Hold and Wait, No Preemption, ya Circular Wait.",
        english: "To prevent a deadlock in operating systems, break any one of the four Coffman conditions: mutual exclusion, hold and wait, no preemption, or circular wait."
    };

    function resetShowcaseVoice() {
        if (showcaseVoiceIcon) showcaseVoiceIcon.textContent = "▶";
        if (showcaseVoiceEq) {
            showcaseVoiceEq.querySelectorAll("div").forEach(bar => {
                bar.style.animationPlayState = "paused";
            });
        }
    }

    if (showcaseVoiceEn && showcaseVoiceHi && showcaseVoiceQuote) {
        showcaseVoiceEn.addEventListener("click", function () {
            showcaseLang = "english";
            showcaseVoiceEn.classList.add("active");
            showcaseVoiceHi.classList.remove("active");
            showcaseVoiceQuote.textContent = `"${SHOWCASE_QUOTES.english}"`;
            if (window.speechSynthesis && window.speechSynthesis.speaking) {
                window.speechSynthesis.cancel();
                resetShowcaseVoice();
            }
        });

        showcaseVoiceHi.addEventListener("click", function () {
            showcaseLang = "hinglish";
            showcaseVoiceHi.classList.add("active");
            showcaseVoiceEn.classList.remove("active");
            showcaseVoiceQuote.textContent = `"${SHOWCASE_QUOTES.hinglish}"`;
            if (window.speechSynthesis && window.speechSynthesis.speaking) {
                window.speechSynthesis.cancel();
                resetShowcaseVoice();
            }
        });
    }

    if (showcaseVoiceEq) {
        showcaseVoiceEq.querySelectorAll("div").forEach(bar => {
            bar.style.animationPlayState = "paused";
        });
    }

    if (showcaseVoicePlayBtn && 'speechSynthesis' in window) {
        showcaseVoicePlayBtn.addEventListener("click", function () {
            if (window.speechSynthesis.speaking) {
                window.speechSynthesis.cancel();
                resetShowcaseVoice();
                return;
            }

            window.speechSynthesis.cancel();
            if (window.speechSynthesis.paused) {
                window.speechSynthesis.resume();
            }

            const text = SHOWCASE_QUOTES[showcaseLang] || SHOWCASE_QUOTES.hinglish;
            const targetLang = showcaseLang === "hinglish" ? "hi-IN" : "en-US";
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = targetLang;

            const matchedVoice = getBestVoice(targetLang);
            if (matchedVoice) utterance.voice = matchedVoice;
            utterance.rate = 0.95;

            if (showcaseVoiceIcon) showcaseVoiceIcon.textContent = "⏸";
            if (showcaseVoiceEq) {
                showcaseVoiceEq.querySelectorAll("div").forEach(bar => {
                    bar.style.animationPlayState = "running";
                });
            }

            utterance.onend = resetShowcaseVoice;
            utterance.onerror = function (e) {
                console.warn("Showcase voice error:", e);
                resetShowcaseVoice();
            };

            window._showcaseUtterance = utterance;
            window.speechSynthesis.speak(utterance);
        });
    }

    window.handleShowcaseVoiceSubmit = function (event) {
        if (event) event.preventDefault();
        const input = document.getElementById("showcaseVoiceInput");
        const query = input ? input.value.trim() : "";
        if (!query) return;

        const targetLang = showcaseLang === "hinglish" ? "hi-IN" : "en-US";
        const spokenText = showcaseLang === "hinglish"
            ? `Sunho dhyan se. ${query} ke liye sabse pehle direct definition likho, aur phir ek simple diagram ke saath example explain karo.`
            : `For ${query}, begin with a concise two-mark definition and then explain the structural workflow with a labeled block diagram.`;

        if (showcaseVoiceQuote) {
            showcaseVoiceQuote.textContent = `"${spokenText}"`;
        }

        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            if (window.speechSynthesis.paused) {
                window.speechSynthesis.resume();
            }

            const utterance = new SpeechSynthesisUtterance(spokenText);
            utterance.lang = targetLang;
            const matchedVoice = getBestVoice(targetLang);
            if (matchedVoice) utterance.voice = matchedVoice;
            utterance.rate = 0.95;

            if (showcaseVoiceIcon) showcaseVoiceIcon.textContent = "⏸";
            if (showcaseVoiceEq) {
                showcaseVoiceEq.querySelectorAll("div").forEach(bar => {
                    bar.style.animationPlayState = "running";
                });
            }

            utterance.onend = resetShowcaseVoice;
            utterance.onerror = resetShowcaseVoice;

            window._showcaseUtterance = utterance;
            window.speechSynthesis.speak(utterance);
        }

        if (input) input.value = "";
    };
});
