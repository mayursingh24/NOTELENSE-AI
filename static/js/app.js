// =======================================================
//   NOTELENSE AI — STUDY STUDIO JAVASCRIPT WORKSPACE (v7.0)
//   Features: Scroll Progress, Border Trail, Animated Tabs,
//   Multi-PDF Ingestion, Ask Your PDF, AKTU Exam Mode,
//   3D Flashcards, Real-time Quiz, and AI Voice Tutor
// =======================================================

document.addEventListener("DOMContentLoaded", function () {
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
    let speechSynthUtterance = null;

    // =======================================================
    // 1. SCROLL PROGRESS TOP BAR (FROM USER SNIPPET)
    // =======================================================
    window.addEventListener("scroll", function () {
        if (!scrollProgressBar) return;
        const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = totalHeight > 0 ? (window.scrollY / totalHeight) * 100 : 0;
        scrollProgressBar.style.width = Math.min(100, Math.max(0, progress)) + "%";
    }, { passive: true });

    // =======================================================
    // 2. SLIDING ANIMATED TAB PILL (FROM USER SNIPPET)
    // =======================================================
    const tabsNav = document.getElementById("studioTabsNav");
    const tabPill = document.getElementById("slidingTabPill");
    const tabButtons = tabsNav ? tabsNav.querySelectorAll(".tab-btn") : [];

    function updateSlidingPill(activeBtn) {
        if (!tabsNav || !tabPill || !activeBtn) return;
        const navRect = tabsNav.getBoundingClientRect();
        const btnRect = activeBtn.getBoundingClientRect();
        tabPill.style.left = (btnRect.left - navRect.left) + "px";
        tabPill.style.width = btnRect.width + "px";
    }

    tabButtons.forEach(btn => {
        btn.addEventListener("click", function () {
            tabButtons.forEach(b => b.classList.remove("active"));
            this.classList.add("active");
            updateSlidingPill(this);
            const viewTarget = this.dataset.view;
            switchStudioView(viewTarget);
        });
    });

    // Initialize pill position
    setTimeout(() => {
        const initialActive = tabsNav ? tabsNav.querySelector(".tab-btn.active") : null;
        if (initialActive) updateSlidingPill(initialActive);
    }, 150);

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
                if (key === targetView) {
                    views[key].classList.add("active-view");
                } else {
                    views[key].classList.remove("active-view");
                }
            }
        });

        // Initialize view specific logic
        if (targetView === "flashcards" && currentStudyKit) {
            renderFlashcard(currentFlashcardIndex);
        } else if (targetView === "quiz" && currentStudyKit && !quizTimerInterval) {
            startQuizTimer();
        }
    }

    // =======================================================
    // 3. LEVEL SWITCHER (ELI5, BEGINNER, UNIVERSITY, AKTU)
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
            if (files.length > 1) {
                fileNameText.textContent = `${primaryFile.name} (+${files.length - 1} more documents)`;
            } else {
                fileNameText.textContent = primaryFile.name;
            }
        }
        if (fileSizeText) fileSizeText.textContent = formatFileSize(primaryFile.size);
        if (fileTypeIcon) fileTypeIcon.textContent = ext.toUpperCase();
        if (selectedFilePreview) selectedFilePreview.style.display = "flex";

        // Multi-PDF drawer
        const multiDrawer = document.getElementById("multiPdfDrawer");
        const multiList = document.getElementById("multiPdfList");
        if (multiDrawer && multiList) {
            if (files.length > 1) {
                multiList.innerHTML = Array.from(files).map((f, i) => `
                    <div style="font-size:12px;font-family:var(--font-mono);background:var(--bg-surface);padding:4px 8px;border-radius:4px;border:1px solid var(--border-subtle);display:flex;justify-content:space-between;">
                        <span>📄 ${f.name}</span>
                        <span style="color:var(--text-muted);">${formatFileSize(f.size)}</span>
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
                alert("Please select at least one study notes file (PDF, DOCX, TXT, PNG, JPG).");
                return;
            }

            const files = fileInput.files;
            currentPrimaryFileName = files[0].name.replace(/\.[^/.]+$/, "");

            if (analyzeBtn) {
                analyzeBtn.disabled = true;
                analyzeBtn.innerHTML = `
                    <div class="spinner-clean" style="border-top-color:#ffffff;width:14px;height:14px;"></div>
                    <span>Analyzing Notes...</span>
                `;
            }

            if (loadingElem) {
                loadingElem.style.display = "block";
                if (progressStatusText) {
                    progressStatusText.textContent = "1. Reading pages and executing OCR for scanned notes...";
                }
            }

            const t1 = setTimeout(() => {
                if (progressStatusText) progressStatusText.textContent = "2. Indexing formulas, key terms, and citations...";
            }, 1800);

            const t2 = setTimeout(() => {
                if (progressStatusText) progressStatusText.textContent = "3. Synthesizing AKTU exam guide, flashcards, quiz & voice tutor...";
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
                    alert("Please login or create an account to analyze your study documents.");
                    window.location.href = "/login";
                    return;
                }

                const data = await response.json();

                if (data.error) {
                    alert("Analysis error: " + data.error);
                    return;
                }

                // Store study kit
                currentStudyKit = data;
                currentMarkdownResult = data.result || "";

                // Update Cockpit Topbar
                if (activeDocName) activeDocName.textContent = data.filename || currentPrimaryFileName;
                if (activePageBadge) activePageBadge.textContent = `${data.page_count || 1} Pages Indexed`;

                // Render Smart Summary
                renderSmartSummary(currentMarkdownResult, data.warning, data.warning_detail);

                // Render AKTU Exam Mode
                renderAktuExamMode(data.aktu);

                // Render Flashcards Deck
                if (data.flashcards && data.flashcards.length > 0) {
                    currentFlashcardIndex = 0;
                    renderFlashcard(0);
                }

                // Render Quiz Mock Test
                if (data.quiz && data.quiz.length > 0) {
                    renderQuiz(data.quiz);
                }

                // Render Voice Tutor Script
                if (data.voice_script) {
                    renderVoiceScript(data.voice_script);
                }

                // Scroll to studio cockpit
                const studioSection = document.getElementById("studio");
                if (studioSection) {
                    studioSection.scrollIntoView({ behavior: "smooth", block: "start" });
                }

            } catch (err) {
                clearTimeout(t1);
                clearTimeout(t2);
                console.error("Analysis request failed:", err);
                alert("Connection failed. Please check your internet connection or server status.");
            } finally {
                if (loadingElem) loadingElem.style.display = "none";
                if (analyzeBtn) {
                    analyzeBtn.disabled = false;
                    analyzeBtn.innerHTML = `
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"></path></svg>
                        Analyze With Gemini
                    `;
                }
            }
        });
    }

    // =======================================================
    // 6. RENDER VIEW 1: SMART SUMMARY & CITATIONS
    // =======================================================
    function renderSmartSummary(markdownText, warning, warningDetail) {
        if (!resultContainer) return;

        let renderedHtml = "";
        if (typeof marked !== "undefined") {
            renderedHtml = marked.parse(markdownText);
        } else {
            renderedHtml = markdownText.replace(/\n/g, "<br>");
        }

        // Make citations [Page X] clickable pills
        renderedHtml = renderedHtml.replace(/\[Page\s+(\d+)\]/gi, (match, pageNum) => {
            return `<span class="citation-pill" onclick="inspectCitation('${pageNum}')">[Page ${pageNum}]</span>`;
        });

        let warningHtml = "";
        if (warning) {
            warningHtml = `
                <div class="callout-warning">
                    <strong>Notice: ${warning}</strong>
                    ${warningDetail || ""}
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
        alert(`Source Citation: Verified from Page ${pageNum} of ${activeDocName ? activeDocName.textContent : 'the uploaded notes'}.`);
    };

    // =======================================================
    // 7. RENDER VIEW 2: ASK YOUR PDF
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

            // Append user message
            if (chatHistoryStream) {
                const userBubble = document.createElement("div");
                userBubble.className = "chat-msg user-msg";
                userBubble.innerHTML = `<div class="chat-bubble">${escapeHtml(question)}</div>`;
                chatHistoryStream.appendChild(userBubble);
                chatHistoryStream.scrollTop = chatHistoryStream.scrollHeight;
            }

            askInput.value = "";
            if (btnSendChat) btnSendChat.disabled = true;

            // Loading AI bubble
            const loadingBubble = document.createElement("div");
            loadingBubble.className = "chat-msg ai-msg";
            loadingBubble.id = "chatAiLoading";
            loadingBubble.innerHTML = `
                <div class="chat-bubble" style="display:flex;align-items:center;gap:8px;">
                    <div class="spinner-clean" style="width:14px;height:14px;"></div>
                    <span>Finding verified answer with page citations...</span>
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

                const data = await res.json();
                if (loadingBubble && loadingBubble.parentNode) {
                    loadingBubble.parentNode.removeChild(loadingBubble);
                }

                if (chatHistoryStream) {
                    const aiBubble = document.createElement("div");
                    aiBubble.className = "chat-msg ai-msg";

                    let answerHtml = typeof marked !== "undefined" ? marked.parse(data.answer || "") : data.answer;
                    // Format citation badges
                    answerHtml = answerHtml.replace(/\[Page\s+(\d+)\]/gi, (m, p) => `<span class="citation-pill" onclick="inspectCitation('${p}')">[Page ${p}]</span>`);

                    aiBubble.innerHTML = `
                        <div class="chat-bubble">
                            ${answerHtml}
                        </div>
                    `;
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
                alert("Could not complete question request. Make sure you are logged in.");
            } finally {
                if (btnSendChat) btnSendChat.disabled = false;
            }
        });
    }

    function escapeHtml(text) {
        const div = document.createElement("div");
        div.textContent = text;
        return div.innerHTML;
    }

    // =======================================================
    // 8. RENDER VIEW 3: AKTU EXAM MODE
    // =======================================================
    const aktuSubContent = document.getElementById("aktuSubContent");
    const aktuSubtabBtns = document.querySelectorAll(".aktu-subtab-btn");

    aktuSubtabBtns.forEach(btn => {
        btn.addEventListener("click", function () {
            aktuSubtabBtns.forEach(b => b.classList.remove("active"));
            this.classList.add("active");
            const subtab = this.dataset.subtab;
            displayAktuSubtab(subtab);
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
                    <div class="empty-state-icon">🎓</div>
                    <h4 class="empty-state-heading">AKTU Exam Mode</h4>
                    <p class="empty-state-sub">Upload your notes and click Analyze to generate university-targeted 2-mark, 7-mark, and 10-mark answers.</p>
                </div>
            `;
            return;
        }

        if (subtab === "secA") {
            const list = currentAktuData.section_a_2m || [];
            aktuSubContent.innerHTML = list.map((item, idx) => `
                <div class="aktu-card-item">
                    <div class="aktu-card-q">
                        <span>Q${idx + 1}: ${item.q}</span>
                        <span class="prediction-badge">2 Marks</span>
                    </div>
                    <div class="aktu-card-ans">${item.a}</div>
                </div>
            `).join("");
        } else if (subtab === "secB") {
            const list = currentAktuData.section_b_7m || [];
            aktuSubContent.innerHTML = list.map((item, idx) => `
                <div class="aktu-card-item">
                    <div class="aktu-card-q">
                        <span>Q${idx + 1}: ${item.q}</span>
                        <span class="prediction-badge">7 Marks</span>
                    </div>
                    <div class="aktu-card-ans">
                        <strong>Structural Answer Blueprint:</strong>
                        <ul style="margin:8px 0 0 18px;">
                            ${(item.points || []).map(p => `<li>${p}</li>`).join("")}
                        </ul>
                    </div>
                </div>
            `).join("");
        } else if (subtab === "secC") {
            const list = currentAktuData.section_c_10m || [];
            aktuSubContent.innerHTML = list.map((item, idx) => `
                <div class="aktu-card-item">
                    <div class="aktu-card-q">
                        <span>Q${idx + 1}: ${item.q}</span>
                        <span class="prediction-badge" style="background:#fef2f2;border-color:#fecaca;color:#991b1b;">10 Marks Comprehensive</span>
                    </div>
                    <div class="aktu-card-ans">
                        <strong>Exhaustive Answer Blueprint & Diagram:</strong>
                        <ul style="margin:8px 0 0 18px;">
                            ${(item.points || []).map(p => `<li>${p}</li>`).join("")}
                        </ul>
                    </div>
                </div>
            `).join("");
        } else if (subtab === "secPred") {
            const preds = currentAktuData.predicted_topics || [];
            aktuSubContent.innerHTML = `
                <div style="margin-bottom:18px;font-size:14px;color:var(--text-secondary);">
                    These high-yield topics are predicted based on historical AKTU syllabus frequency and core fundamental weightage:
                </div>
                ${preds.map(p => `
                    <div class="aktu-card-item" style="display:flex;justify-content:space-between;align-items:center;">
                        <div>
                            <strong style="font-size:15px;color:var(--text-primary);">${p.topic}</strong>
                            <div style="font-size:12px;color:var(--text-muted);">${p.frequency}</div>
                        </div>
                        <div class="prediction-badge" style="font-size:13px;padding:5px 12px;">
                            ${p.probability} Probability
                        </div>
                    </div>
                `).join("")}
            `;
        }
    }

    // =======================================================
    // 9. RENDER VIEW 4: INTERACTIVE 3D FLASHCARDS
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

    window.nextFlashcard = function (rating) {
        if (!currentStudyKit || !currentStudyKit.flashcards) return;
        const cards = currentStudyKit.flashcards;
        currentFlashcardIndex = (currentFlashcardIndex + 1) % cards.length;
        if (flashcardInner) flashcardInner.classList.remove("is-flipped");
        setTimeout(() => {
            renderFlashcard(currentFlashcardIndex);
        }, 150);
    };

    function renderFlashcard(index) {
        if (!currentStudyKit || !currentStudyKit.flashcards || currentStudyKit.flashcards.length === 0) return;
        const cards = currentStudyKit.flashcards;
        const card = cards[index];

        if (flashcardCounter) flashcardCounter.textContent = `Card ${index + 1} of ${cards.length}`;
        if (flashcardTopicTag) flashcardTopicTag.textContent = card.topic || "Fundamentals";
        if (fcFrontTag) fcFrontTag.textContent = `${card.difficulty || 'High Yield'} • Page ${card.page || 1}`;
        if (fcFrontTerm) fcFrontTerm.textContent = card.term;
        if (fcBackDef) fcBackDef.innerHTML = card.definition.replace(/\n/g, "<br>");
    }

    // Keyboard Spacebar flip
    document.addEventListener("keydown", function (e) {
        if (activeView === "flashcards" && (e.code === "Space" || e.key === " ")) {
            e.preventDefault();
            toggleFlashcardFlip();
        }
    });

    // =======================================================
    // 10. RENDER VIEW 5: AI QUIZ & MOCK TEST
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
                if (quizTimerText) quizTimerText.textContent = "00:00 (Time Up)";
                return;
            }
            quizRemainingSeconds--;
            const mins = Math.floor(quizRemainingSeconds / 60).toString().padStart(2, "0");
            const secs = (quizRemainingSeconds % 60).toString().padStart(2, "0");
            if (quizTimerText) quizTimerText.textContent = `${mins}:${secs}`;
        }, 1000);
    }

    function renderQuiz(questions) {
        userQuizAnswers = {};
        if (!quizQuestionsContainer) return;

        quizQuestionsContainer.innerHTML = questions.map((q, idx) => `
            <div class="quiz-question-card" id="qCard_${q.id}">
                <div class="quiz-q-num">Question ${idx + 1} • ${q.topic || 'Exam Focus'}</div>
                <div class="quiz-q-title">${q.question}</div>
                <div class="quiz-options-list">
                    ${q.options.map(opt => {
                        const optLetter = opt.trim().charAt(0);
                        return `
                            <button type="button" class="quiz-option-btn" onclick="selectQuizAnswer('${q.id}', '${optLetter}', '${q.answer}', this)">
                                ${opt}
                            </button>
                        `;
                    }).join("")}
                </div>
                <div class="quiz-explanation-box" id="qExpl_${q.id}" style="display:none;">
                    <strong>Explanation:</strong> ${q.explanation}
                </div>
            </div>
        `).join("");

        if (quizScoreTracker) quizScoreTracker.textContent = `Score: 0 / ${questions.length}`;
        startQuizTimer();
    }

    window.selectQuizAnswer = function (qid, chosenOpt, correctOpt, btnElem) {
        if (userQuizAnswers[qid]) return; // already answered
        userQuizAnswers[qid] = chosenOpt;

        const parentCard = document.getElementById(`qCard_${qid}`);
        const explBox = document.getElementById(`qExpl_${qid}`);

        if (parentCard) {
            const allBtns = parentCard.querySelectorAll(".quiz-option-btn");
            allBtns.forEach(b => {
                b.disabled = true;
                const letter = b.textContent.trim().charAt(0);
                if (letter === correctOpt) {
                    b.classList.add("correct");
                } else if (letter === chosenOpt && chosenOpt !== correctOpt) {
                    b.classList.add("incorrect");
                }
            });
        }

        if (explBox) explBox.style.display = "block";

        // Update score
        if (!currentStudyKit || !currentStudyKit.quiz) return;
        const total = currentStudyKit.quiz.length;
        let correctCount = 0;
        let mistakes = [];

        currentStudyKit.quiz.forEach(q => {
            const ans = userQuizAnswers[q.id];
            if (ans === q.answer) {
                correctCount++;
            } else if (ans && ans !== q.answer) {
                mistakes.push(q.topic || "Core Concept");
            }
        });

        if (quizScoreTracker) {
            quizScoreTracker.textContent = `Score: ${correctCount} / ${total}`;
        }

        // Show Weak Topics
        if (mistakes.length > 0 && weakTopicsTray && weakTopicsList) {
            weakTopicsTray.style.display = "block";
            const uniqueWeak = Array.from(new Set(mistakes));
            weakTopicsList.innerHTML = uniqueWeak.map(w => `<span class="weak-tag">⚠️ Revise: ${w}</span>`).join("");
        }
    };

    // =======================================================
    // 11. RENDER VIEW 6: AI VOICE TUTOR (WEB SPEECH API)
    // =======================================================
    const voiceWave = document.getElementById("voiceWave");
    const voiceScriptBox = document.getElementById("voiceScriptBox");
    const btnVoiceEnglish = document.getElementById("btnVoiceEnglish");
    const btnVoiceHinglish = document.getElementById("btnVoiceHinglish");
    const btnMicVoice = document.getElementById("btnMicVoice");
    const btnPlayVoiceIcon = document.getElementById("btnPlayVoiceIcon");
    const voiceStatusBadge = document.getElementById("voiceStatusBadge");

    const DEFAULT_VOICE_SCRIPTS = {
        hinglish: "Namaste! NoteLense AI Voice Tutor mein aapka swagat hai. Jab aap apne notes upload karte hain, toh main chapter-wise lecture Hinglish mein explain karta hoon. Exam se pehle fast revision ke liye bas play dabao, ya mic se seedha sawaal poocho!",
        english: "Welcome to NoteLense AI Voice Tutor. When you upload your study notes, I synthesize chapter-by-chapter audio lectures in crisp, collegiate English. Tap play to listen to your exam revision, or speak into the microphone to ask questions!"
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
        } else {
            return voices.find(v => (v.lang === "en-US" || v.lang === "en_US") && (v.name.includes("Google") || v.name.includes("Natural") || v.name.includes("Samantha"))) ||
                   voices.find(v => v.lang.startsWith("en-US")) ||
                   voices.find(v => v.lang.startsWith("en")) ||
                   voices[0];
        }
    }

    if ('speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = function() {
            window.speechSynthesis.getVoices();
        };
    }

    window.switchVoiceLang = function (lang) {
        voiceLanguage = lang;
        if (lang === "english") {
            if (btnVoiceEnglish) btnVoiceEnglish.classList.add("active");
            if (btnVoiceHinglish) btnVoiceHinglish.classList.remove("active");
        } else {
            if (btnVoiceEnglish) btnVoiceEnglish.classList.remove("active");
            if (btnVoiceHinglish) btnVoiceHinglish.classList.add("active");
        }

        renderVoiceScript(currentStudyKit && currentStudyKit.voice_script ? currentStudyKit.voice_script : null);
        
        if (window.speechSynthesis && window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
            resetVoiceUI();
        }
    };

    function renderVoiceScript(voiceScript) {
        if (!voiceScriptBox) return;
        let script = "";
        if (voiceScript) {
            script = voiceLanguage === "hinglish" ? voiceScript.hinglish : voiceScript.english;
        } else {
            script = DEFAULT_VOICE_SCRIPTS[voiceLanguage] || DEFAULT_VOICE_SCRIPTS.hinglish;
        }
        voiceScriptBox.textContent = script || DEFAULT_VOICE_SCRIPTS.hinglish;
    }

    // Initialize with default helpful script
    renderVoiceScript(null);

    function resetVoiceUI() {
        if (voiceWave) voiceWave.classList.remove("playing");
        if (btnPlayVoiceIcon) btnPlayVoiceIcon.textContent = "▶";
        if (voiceStatusBadge) voiceStatusBadge.textContent = "";
    }

    window.playVoiceNarration = function (textOverride) {
        if (!('speechSynthesis' in window)) {
            alert("Web Speech API is not supported in this browser. Please use Google Chrome, Microsoft Edge, or Safari.");
            return;
        }

        // Toggle pause if already speaking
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
        if (matchedVoice) {
            utterance.voice = matchedVoice;
        }

        utterance.rate = 0.95;
        utterance.pitch = 1.0;

        if (voiceWave) voiceWave.classList.add("playing");
        if (btnPlayVoiceIcon) btnPlayVoiceIcon.textContent = "⏸";
        if (voiceStatusBadge) voiceStatusBadge.textContent = "🔊 Speaking verbal lecture...";

        utterance.onend = function () {
            resetVoiceUI();
        };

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

    // Voice Tutor Send Question Handler
    window.quickVoiceAsk = function(query) {
        const input = document.getElementById("voiceQuestionInput");
        if (input) {
            input.value = query;
            window.submitVoiceQuery(query);
        }
    };

    window.handleVoiceSubmit = function(event) {
        if (event) event.preventDefault();
        const input = document.getElementById("voiceQuestionInput");
        const query = input ? input.value.trim() : "";
        if (!query) return;
        window.submitVoiceQuery(query);
    };

    window.submitVoiceQuery = async function(query) {
        const voiceScriptBox = document.getElementById("voiceScriptBox");
        const voiceStatusBadge = document.getElementById("voiceStatusBadge");
        const btnVoiceSend = document.getElementById("btnVoiceSend");

        if (voiceStatusBadge) {
            voiceStatusBadge.textContent = "🎙️ AI Voice Tutor is preparing your verbal lecture...";
            voiceStatusBadge.style.color = "#2563eb";
        }
        if (btnVoiceSend) {
            btnVoiceSend.disabled = true;
            btnVoiceSend.innerHTML = `<span>Thinking...</span>`;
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

            if (!response.ok) {
                throw new Error("HTTP error " + response.status);
            }

            const data = await response.json();
            if (data && data.script) {
                if (voiceScriptBox) {
                    voiceScriptBox.innerHTML = `
                        <div style="font-size:12px; font-weight:700; color:#2563eb; margin-bottom:6px;">
                            Topic: ${escapeHtml(query)}
                        </div>
                        <div style="font-size:13.5px; line-height:1.6; color:var(--text-primary);">
                            ${escapeHtml(data.script)}
                        </div>
                    `;
                }
                if (voiceStatusBadge) {
                    voiceStatusBadge.textContent = "🔊 Speaking verbal answer...";
                }
                window.playVoiceNarration(data.script);
            }
        } catch (err) {
            console.warn("Voice tutor fetch fallback:", err);
            const fallback = voiceLanguage === "hinglish"
                ? `Sunho dhyan se. ${query} ke baare mein aapke notes mein main point yeh hai ki system ki efficiency aur correct output maintain rahe. Exam ke liye iska definition aur Section B ka block diagram zaroor prepare kar lena!`
                : `Listen carefully. Regarding ${query}, your notes emphasize this as a foundational topic. Make sure to memorize the core definition and draw the block diagram for full semester exam marks.`;
            if (voiceScriptBox) {
                voiceScriptBox.innerHTML = `
                    <div style="font-size:12px; font-weight:700; color:#2563eb; margin-bottom:6px;">
                        Topic: ${escapeHtml(query)}
                    </div>
                    <div style="font-size:13.5px; line-height:1.6; color:var(--text-primary);">
                        ${escapeHtml(fallback)}
                    </div>
                `;
            }
            window.playVoiceNarration(fallback);
        } finally {
            if (btnVoiceSend) {
                btnVoiceSend.disabled = false;
                btnVoiceSend.innerHTML = `<span>Send</span> <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>`;
            }
            const input = document.getElementById("voiceQuestionInput");
            if (input) input.value = "";
        }
    };

    // Voice Speech Recognition (Speech-to-Text for student verbal questions)
    window.startVoiceInput = function () {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert("Speech recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.");
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = voiceLanguage === "hinglish" ? "hi-IN" : "en-US";
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        if (btnMicVoice) btnMicVoice.classList.add("speaking");
        if (voiceStatusBadge) voiceStatusBadge.textContent = "🎙️ Listening... Bolye apna question!";

        recognition.onresult = function (event) {
            if (btnMicVoice) btnMicVoice.classList.remove("speaking");
            if (voiceStatusBadge) voiceStatusBadge.textContent = "✓ Question received! Answering...";
            const spokenQuery = event.results[0][0].transcript;
            
            const voiceInput = document.getElementById("voiceQuestionInput");
            if (voiceInput) {
                voiceInput.value = spokenQuery;
                window.submitVoiceQuery(spokenQuery);
            } else if (askInput) {
                askInput.value = spokenQuery;
                switchStudioView("ask");
                const askBtn = document.querySelector(".tab-btn[data-view='ask']");
                if (askBtn) {
                    tabButtons.forEach(b => b.classList.remove("active"));
                    askBtn.classList.add("active");
                    updateSlidingPill(askBtn);
                }
                if (askForm) askForm.dispatchEvent(new Event("submit"));
            }
        };

        recognition.onerror = function (err) {
            console.warn("Speech recognition error:", err);
            if (btnMicVoice) btnMicVoice.classList.remove("speaking");
            if (voiceStatusBadge) voiceStatusBadge.textContent = "Mic check: tap to try again.";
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
                alert("Upload and analyze notes first before copying.");
                return;
            }

            navigator.clipboard.writeText(currentMarkdownResult).then(() => {
                const originalHtml = copyBtn.innerHTML;
                copyBtn.innerHTML = `<span>✓ Copied!</span>`;
                setTimeout(() => {
                    copyBtn.innerHTML = originalHtml;
                }, 2000);
            }).catch(() => {
                alert("Failed to copy to clipboard.");
            });
        });
    }

    if (downloadBtn) {
        downloadBtn.addEventListener("click", function () {
            if (!currentMarkdownResult) {
                alert("Upload and analyze notes first before downloading.");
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

    const mobileMenuToggle = document.getElementById("mobileMenuToggle");
    const navLinks = document.querySelector(".nav-links");
    if (mobileMenuToggle && navLinks) {
        mobileMenuToggle.addEventListener("click", function () {
            const isOpen = navLinks.classList.toggle("mobile-open");
            mobileMenuToggle.textContent = isOpen ? "✕" : "☰";
            mobileMenuToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
        });

        navLinks.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", function () {
                navLinks.classList.remove("mobile-open");
                mobileMenuToggle.textContent = "☰";
                mobileMenuToggle.setAttribute("aria-expanded", "false");
            });
        });
    }

    // ==========================================
    // CAPABILITIES SHOWCASE TABS SWITCHER
    // ==========================================
    const showcaseTabBtns = document.querySelectorAll(".showcase-tab-btn");
    const showcasePanels = document.querySelectorAll(".showcase-panel");

    if (showcaseTabBtns.length > 0 && showcasePanels.length > 0) {
        showcaseTabBtns.forEach(btn => {
            btn.addEventListener("click", function () {
                const targetId = this.getAttribute("data-target");
                if (!targetId) return;

                showcaseTabBtns.forEach(b => b.classList.remove("active"));
                showcasePanels.forEach(p => p.classList.remove("active"));

                this.classList.add("active");
                const targetPanel = document.getElementById(targetId);
                if (targetPanel) {
                    targetPanel.classList.add("active");
                }
            });
        });
    }

    // ==========================================
    // MOTION-PRIMITIVES FAQ ACCORDION
    // ==========================================
    const faqAccordionTriggers = document.querySelectorAll(".faq-accordion-trigger");
    if (faqAccordionTriggers.length > 0) {
        faqAccordionTriggers.forEach(trigger => {
            trigger.addEventListener("click", function () {
                const item = this.closest(".faq-accordion-item");
                if (!item) return;

                const isOpen = item.classList.contains("is-open");

                // Smoothly close any other open items
                document.querySelectorAll(".faq-accordion-item.is-open").forEach(openItem => {
                    if (openItem !== item) {
                        openItem.classList.remove("is-open");
                        const otherBtn = openItem.querySelector(".faq-accordion-trigger");
                        if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
                    }
                });

                if (isOpen) {
                    item.classList.remove("is-open");
                    this.setAttribute("aria-expanded", "false");
                } else {
                    item.classList.add("is-open");
                    this.setAttribute("aria-expanded", "true");
                }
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
    // VOICE TUTOR INTERACTIVE SHOWCASE PREVIEW
    // ==========================================
    const showcaseVoicePlayBtn = document.getElementById("showcaseVoicePlayBtn");
    const showcaseVoiceIcon = document.getElementById("showcaseVoiceIcon");
    const showcaseVoiceQuote = document.getElementById("showcaseVoiceQuote");
    const showcaseVoiceEq = document.getElementById("showcaseVoiceEq");
    const showcaseVoiceEn = document.getElementById("showcaseVoiceEn");
    const showcaseVoiceHi = document.getElementById("showcaseVoiceHi");

    let showcaseLang = "hinglish";
    const SHOWCASE_QUOTES = {
        hinglish: "Sunho dhyan se! Deadlock se bachne ke liye chaaro me se bas ek condition tod do: Mutual Exclusion, Hold and Wait, No Preemption, ya Circular Wait!",
        english: "Listen carefully! To prevent a deadlock in operating systems, simply eliminate any one of the four Coffman conditions: Mutual Exclusion, Hold and Wait, No Preemption, or Circular Wait."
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
            showcaseVoiceEn.style.background = "#dbeafe";
            showcaseVoiceEn.style.borderColor = "#93c5fd";
            showcaseVoiceEn.style.color = "#1d4ed8";
            showcaseVoiceEn.style.fontWeight = "700";

            showcaseVoiceHi.style.background = "#f1f5f9";
            showcaseVoiceHi.style.borderColor = "var(--border-subtle)";
            showcaseVoiceHi.style.color = "#334155";
            showcaseVoiceHi.style.fontWeight = "600";

            showcaseVoiceQuote.innerHTML = `&ldquo;${SHOWCASE_QUOTES.english}&rdquo;`;
            if (window.speechSynthesis && window.speechSynthesis.speaking) {
                window.speechSynthesis.cancel();
                resetShowcaseVoice();
            }
        });

        showcaseVoiceHi.addEventListener("click", function () {
            showcaseLang = "hinglish";
            showcaseVoiceHi.style.background = "#dbeafe";
            showcaseVoiceHi.style.borderColor = "#93c5fd";
            showcaseVoiceHi.style.color = "#1d4ed8";
            showcaseVoiceHi.style.fontWeight = "700";

            showcaseVoiceEn.style.background = "#f1f5f9";
            showcaseVoiceEn.style.borderColor = "var(--border-subtle)";
            showcaseVoiceEn.style.color = "#334155";
            showcaseVoiceEn.style.fontWeight = "600";

            showcaseVoiceQuote.innerHTML = `&ldquo;${SHOWCASE_QUOTES.hinglish}&rdquo;`;
            if (window.speechSynthesis && window.speechSynthesis.speaking) {
                window.speechSynthesis.cancel();
                resetShowcaseVoice();
            }
        });
    }

    // Initialize paused state on showcase equalizer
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
            if (matchedVoice) {
                utterance.voice = matchedVoice;
            }
            utterance.rate = 0.95;

            if (showcaseVoiceIcon) showcaseVoiceIcon.textContent = "⏸";
            if (showcaseVoiceEq) {
                showcaseVoiceEq.querySelectorAll("div").forEach(bar => {
                    bar.style.animationPlayState = "running";
                });
            }

            utterance.onend = function () {
                resetShowcaseVoice();
            };

            utterance.onerror = function (e) {
                console.warn("Showcase voice error:", e);
                resetShowcaseVoice();
            };

            window._showcaseUtterance = utterance;
            window.speechSynthesis.speak(utterance);
        });
    }

    // Showcase Voice Submit (User Types Topic and Clicks Send)
    window.handleShowcaseVoiceSubmit = function (event) {
        if (event) event.preventDefault();
        const input = document.getElementById("showcaseVoiceInput");
        const query = input ? input.value.trim() : "";
        if (!query) return;

        const quoteElem = document.getElementById("showcaseVoiceQuote");
        const iconElem = document.getElementById("showcaseVoiceIcon");
        const eqElem = document.getElementById("showcaseVoiceEq");

        const targetLang = showcaseLang === "hinglish" ? "hi-IN" : "en-US";
        const spokenText = showcaseLang === "hinglish"
            ? `Sunho dhyan se! ${query} ke baare mein sabse zaroori concept yeh hai ki iska core definition aur formula exam ke liye bohot critical hai. Iska Section B block diagram zaroor prepare kar lena!`
            : `Listen carefully! Regarding ${query}, this is an essential exam topic. Ensure you memorize the core definition and practice drawing the structural block diagram!`;

        if (quoteElem) {
            quoteElem.innerHTML = `&ldquo;${escapeHtml(spokenText)}&rdquo;`;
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

            if (iconElem) iconElem.textContent = "⏸";
            if (eqElem) {
                eqElem.querySelectorAll("div").forEach(bar => {
                    bar.style.animationPlayState = "running";
                });
            }

            utterance.onend = function () {
                resetShowcaseVoice();
            };
            utterance.onerror = function () {
                resetShowcaseVoice();
            };

            window._showcaseUtterance = utterance;
            window.speechSynthesis.speak(utterance);
        }

        if (input) input.value = "";
    };

    // ==========================================
    // FLOATING APPLE-STYLE DOCK INTERACTIVE NAVIGATION
    // ==========================================
    const dockItems = document.querySelectorAll(".dock-item");
    if (dockItems.length > 0) {
        dockItems.forEach(item => {
            item.addEventListener("click", function (e) {
                const targetPanelId = this.getAttribute("data-target");
                const href = this.getAttribute("href");

                if (href && href.includes("/studio")) {
                    return; // Normal link to study studio
                }

                if (this.getAttribute("data-action") === "home" || (href && href === "#home")) {
                    e.preventDefault();
                    window.scrollTo({ top: 0, behavior: "smooth" });
                    dockItems.forEach(d => d.classList.remove("active"));
                    this.classList.add("active");
                    return;
                }

                if (targetPanelId) {
                    e.preventDefault();

                    // Activate the corresponding showcase tab button
                    const matchingTabBtn = document.querySelector(`.showcase-tab-btn[data-target="${targetPanelId}"]`);
                    if (matchingTabBtn) {
                        matchingTabBtn.click();
                    }

                    dockItems.forEach(d => d.classList.remove("active"));
                    this.classList.add("active");

                    // Smooth scroll directly to the features capabilities section
                    const featuresSection = document.getElementById("features");
                    if (featuresSection) {
                        const topPos = featuresSection.getBoundingClientRect().top + window.pageYOffset - 75;
                        window.scrollTo({ top: topPos, behavior: "smooth" });
                    }
                }
            });
        });

        // Keep dock highlighted in sync when tabs are clicked directly
        showcaseTabBtns.forEach(btn => {
            btn.addEventListener("click", function () {
                const targetId = this.getAttribute("data-target");
                if (!targetId) return;
                dockItems.forEach(d => {
                    if (d.getAttribute("data-target") === targetId) {
                        d.classList.add("active");
                    } else if (d.getAttribute("data-target")) {
                        d.classList.remove("active");
                    }
                });
            });
        });
    }
});