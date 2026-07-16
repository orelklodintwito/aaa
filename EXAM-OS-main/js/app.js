const appElement =
    document.getElementById("app");

const modalContainer =
    document.getElementById("modal-container");


const topbarElement =
    document.querySelector(".topbar");

const backButton = document.createElement("button");

backButton.id = "global-back-button";
backButton.type = "button";
backButton.className = "button button-secondary global-back-button";
backButton.textContent = "→ חזרה";
backButton.setAttribute("aria-label", "חזרה למסך הקודם");

if (topbarElement) {
    const actions =
        topbarElement.querySelector(".topbar-actions");

    if (actions) {
        actions.prepend(backButton);
    } else {
        topbarElement.appendChild(backButton);
    }
}

const appState = {
    currentView: "loading",

    selectedSource: null,
    selectedSourceNumber: null,
    selectedSourceMode: null,
    selectedQuestionMode: null,

    settings: {
        showScore: true,
        showAnswer: true
    },

    fullPool: [],
    remainingQuestions: [],
    currentBatch: [],

    currentQuestionIndex: 0,
    currentBatchNumber: 0,

    currentBatchResults: [],
    overallResults: [],

    selectedAnswer: null,
    openAnswer: "",
    openPartAnswers: {},
    openPartResults: {},
    questionAnswered: false,

    sessionStartTime: null,
    sessionSaved: false
};

/* Utility functions */

function escapeHTML(value = "") {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function shuffleArray(array) {
    const shuffled = [...array];

    for (
        let index = shuffled.length - 1;
        index > 0;
        index -= 1
    ) {
        const randomIndex =
            Math.floor(
                Math.random() * (index + 1)
            );

        [
            shuffled[index],
            shuffled[randomIndex]
        ] = [
            shuffled[randomIndex],
            shuffled[index]
        ];
    }

    return shuffled;
}

function createId() {
    if (
        window.crypto &&
        typeof window.crypto.randomUUID === "function"
    ) {
        return window.crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random()}`;
}

function getSourceConfiguration(source) {
    return APP_CONFIG.sources[source];
}

function getSourceTitle(source) {
    return getSourceConfiguration(source)?.title || source;
}

function getQuestionModeTitle(mode) {
    return QUESTION_TYPE_NAMES[mode] || mode;
}


function updateGlobalBackButton() {
    if (!backButton) {
        return;
    }

    const shouldHide =
        appState.currentView === "home" ||
        appState.currentView === "loading";

    backButton.classList.toggle(
        "hidden",
        shouldHide
    );
}

function goBack() {
    if (
        appState.currentView ===
        "source-selection"
    ) {
        goHome();
        return;
    }

    if (
        appState.currentView ===
        "mode-selection"
    ) {
        if (
            appState.selectedSource ===
                "sampleExam" ||
            appState.selectedSource ===
                "mix"
        ) {
            goHome();
        } else {
            appState.currentView =
                "source-selection";

            renderCurrentView();
        }

        return;
    }

    if (
        appState.currentView ===
        "settings"
    ) {
        appState.currentView =
            "mode-selection";

        renderCurrentView();
        return;
    }

    if (
        appState.currentView ===
        "question"
    ) {
        if (
            appState.currentQuestionIndex >
            0
        ) {
            appState.currentQuestionIndex -=
                1;

            appState.selectedAnswer = null;
            appState.openAnswer = "";
            appState.openPartAnswers = {};
            appState.questionAnswered = false;

            renderCurrentView();
        } else {
            showModal(`
                <h2>
                    לצאת מהתרגול?
                </h2>

                <p class="description">
                    חזרה למסך ההגדרות תפסיק
                    את הסשן הנוכחי.
                </p>

                <div class="actions">

                    <button
                        id="confirm-leave-session-button"
                        type="button"
                        class="button button-danger"
                    >
                        כן, לחזור להגדרות
                    </button>

                    <button
                        type="button"
                        class="button button-secondary"
                        data-action="close-modal"
                    >
                        להישאר בתרגול
                    </button>

                </div>
            `);

            document
                .getElementById(
                    "confirm-leave-session-button"
                )
                .addEventListener(
                    "click",
                    () => {
                        closeModal();
                        resetSessionState();

                        appState.currentView =
                            "settings";

                        renderCurrentView();
                    }
                );
        }

        return;
    }

    if (
        appState.currentView ===
        "batch-summary"
    ) {
        appState.currentView =
            "question";

        appState.currentQuestionIndex =
            Math.max(
                0,
                appState.currentBatch.length -
                    1
            );

        renderCurrentView();
        return;
    }

    if (
        appState.currentView ===
            "overall-summary" ||
        appState.currentView ===
            "history"
    ) {
        goHome();
        return;
    }

    goHome();
}

function resetSessionState() {
    appState.fullPool = [];
    appState.remainingQuestions = [];
    appState.currentBatch = [];

    appState.currentQuestionIndex = 0;
    appState.currentBatchNumber = 0;

    appState.currentBatchResults = [];
    appState.overallResults = [];

    appState.selectedAnswer = null;
    appState.openAnswer = "";
    appState.openPartAnswers = {};
    appState.openPartResults = {};
    appState.questionAnswered = false;

    appState.sessionStartTime = null;
    appState.sessionSaved = false;
}

function resetNavigationState() {
    appState.selectedSource = null;
    appState.selectedSourceNumber = null;
    appState.selectedSourceMode = null;
    appState.selectedQuestionMode = null;
}

function goHome() {
    resetSessionState();
    resetNavigationState();

    appState.currentView = "home";

    renderCurrentView();
}

function createBreadcrumb(items) {
    return `
        <div class="breadcrumb">

            <button
                type="button"
                data-action="go-home"
            >
                ראשי
            </button>

            ${items.map(item => `
                <span>›</span>
                <span>${escapeHTML(item)}</span>
            `).join("")}

        </div>
    `;
}

function connectHomeButtons() {
    document
        .querySelectorAll('[data-action="go-home"]')
        .forEach(button => {
            button.addEventListener(
                "click",
                goHome
            );
        });
}

/* Modal */

function showModal(content) {
    modalContainer.innerHTML = `
        <section class="modal">
            ${content}
        </section>
    `;

    modalContainer.classList.remove("hidden");

    modalContainer
        .querySelectorAll('[data-action="close-modal"]')
        .forEach(button => {
            button.addEventListener(
                "click",
                closeModal
            );
        });
}

function closeModal() {
    modalContainer.classList.add("hidden");
    modalContainer.innerHTML = "";
}

/* Main render */

function renderCurrentView() {
    updateGlobalBackButton();

    switch (appState.currentView) {
        case "loading":
            renderLoadingScreen();
            break;

        case "home":
            renderHomeScreen();
            break;

        case "source-selection":
            renderSourceSelectionScreen();
            break;

        case "mode-selection":
            renderModeSelectionScreen();
            break;

        case "settings":
            renderSettingsScreen();
            break;

        case "question":
            renderQuestionScreen();
            break;

        case "batch-summary":
            renderBatchSummaryScreen();
            break;

        case "overall-summary":
            renderOverallSummaryScreen();
            break;

        case "history":
            renderHistoryScreen();
            break;

        default:
            renderHomeScreen();
    }
}

/* Loading */

function renderLoadingScreen() {
    appElement.innerHTML = `
        <section class="panel empty-state">
            <h2>טוען את מאגרי השאלות...</h2>
            <p>
                המערכת מסדרת את כל ההרצאות,
                שיעורי הבית וה־Flow במקום אחד.
            </p>
        </section>
    `;
}

/* Home */

function renderHomeScreen() {
    const history = getHistory();

    const questionStatistics =
        getQuestionStatistics();

    const statisticsValues =
        Object.values(questionStatistics);

    const totalAnswers =
        statisticsValues.reduce(
            (sum, item) =>
                sum + item.timesShown,
            0
        );

    const correctAnswers =
        statisticsValues.reduce(
            (sum, item) =>
                sum + item.correctCount,
            0
        );

    const accuracy =
        totalAnswers > 0
            ? Math.round(
                correctAnswers /
                totalAnswers *
                100
            )
            : 0;

    appElement.innerHTML = `
        <section class="hero">

            <div class="hero-main">

                <span class="eyebrow">
                    Operating Systems Exam
                </span>

                <h1>
                    לומדים למבחן
                    בלי ללכת לאיבוד.
                </h1>

                <p>
                    תרגול לפי הרצאות, שיעורי בית,
                    Flow הקורס, מבחן לדוגמה או מיקס
                    מכל החומר.
                </p>

            </div>

            <aside class="hero-statistics">

                <div class="statistic-box">
                    <strong>${history.length}</strong>
                    <span>סשנים גדולים שהושלמו</span>
                </div>

                <div class="statistic-box">
                    <strong>${totalAnswers}</strong>
                    <span>תשובות שנשמרו</span>
                </div>

                <div class="statistic-box">
                    <strong>${accuracy}%</strong>
                    <span>אחוז הצלחה כולל</span>
                </div>

            </aside>

        </section>

        <section>

            <div class="section-heading">

                <span class="eyebrow">
                    בחירת מסלול
                </span>

                <h2>
                    מאיפה מתחילים?
                </h2>

            </div>

            <div class="source-grid">

                ${Object.entries(
                    APP_CONFIG.sources
                ).map(([sourceKey, source]) => `
                    <button
                        type="button"
                        class="source-card"
                        data-source="${sourceKey}"
                    >

                        <span class="card-icon">
                            ${source.icon}
                        </span>

                        <h3>
                            ${source.title}
                        </h3>

                        <p>
                            ${source.description}
                        </p>

                    </button>
                `).join("")}

            </div>

        </section>
    `;

    document
        .querySelectorAll("[data-source]")
        .forEach(button => {
            button.addEventListener(
                "click",
                () => selectSource(
                    button.dataset.source
                )
            );
        });
}

function selectSource(source) {
    appState.selectedSource = source;

    if (source === "sampleExam") {
        appState.selectedSourceMode =
            "single";

        appState.selectedSourceNumber = 1;

        appState.currentView =
            "mode-selection";
    } else if (source === "mix") {
        appState.selectedSourceMode =
            "mixed";

        appState.selectedSourceNumber =
            null;

        appState.currentView =
            "mode-selection";
    } else {
        appState.currentView =
            "source-selection";
    }

    renderCurrentView();
}

/* Source selection */

function renderSourceSelectionScreen() {
    const source =
        getSourceConfiguration(
            appState.selectedSource
        );

    appElement.innerHTML = `
        <section class="panel">

            ${createBreadcrumb([
                source.title
            ])}

            <span class="eyebrow">
                שלב 1 מתוך 3
            </span>

            <h2>
                איזה חלק לתרגל?
            </h2>

            <p class="description">
                אפשר לבחור פריט אחד,
                לעבור על הכול לפי הסדר
                או לערבב את כולם.
            </p>

            <div class="number-grid">

                ${Array.from(
                    { length: source.amount },
                    (_, index) => index + 1
                ).map(number => `
                    <button
                        type="button"
                        class="number-button"
                        data-source-number="${number}"
                    >
                        ${source.itemLabel} ${number}
                    </button>
                `).join("")}

            </div>

            <div class="actions">

                <button
                    type="button"
                    class="button button-secondary"
                    data-source-mode="ordered"
                >
                    הכול לפי הסדר
                </button>

                <button
                    type="button"
                    class="button button-primary"
                    data-source-mode="mixed"
                >
                    מיקס מכולם
                </button>

            </div>

        </section>
    `;

    connectHomeButtons();

    document
        .querySelectorAll("[data-source-number]")
        .forEach(button => {
            button.addEventListener(
                "click",
                () => {
                    appState.selectedSourceNumber =
                        Number(
                            button.dataset.sourceNumber
                        );

                    appState.selectedSourceMode =
                        "single";

                    appState.currentView =
                        "mode-selection";

                    renderCurrentView();
                }
            );
        });

    document
        .querySelectorAll("[data-source-mode]")
        .forEach(button => {
            button.addEventListener(
                "click",
                () => {
                    appState.selectedSourceNumber =
                        null;

                    appState.selectedSourceMode =
                        button.dataset.sourceMode;

                    appState.currentView =
                        "mode-selection";

                    renderCurrentView();
                }
            );
        });
}

/* Mode selection */

function getModeDescription(mode) {
    if (mode === "MC") {
        return `
            10 שאלות בכל סשן קטן.
            לאחר מכן ניתן להמשיך
            ל־10 שאלות נוספות.
        `;
    }

    if (mode === "OPEN") {
        return `
            6 שאלות בכל סשן קטן.
            לאחר מכן ניתן להמשיך
            ל־6 שאלות נוספות.
        `;
    }

    if (mode === "EXAM") {
        return `
            כל מבחן כולל 4 שאלות פתוחות
            ו־10 שאלות אמריקאיות.
            ניתן להמשיך למבחן נוסף
            כל עוד נשארו מספיק שאלות.
        `;
    }

    return `
        מבחן אחד קבוע הכולל
        4 שאלות פתוחות
        ו־10 שאלות אמריקאיות.
    `;
}

function getSelectedLocationName() {
    const source =
        getSourceConfiguration(
            appState.selectedSource
        );

    if (
        appState.selectedSource ===
        "sampleExam"
    ) {
        return "המבחן לדוגמה";
    }

    if (
        appState.selectedSource ===
        "mix"
    ) {
        return "כל החומר";
    }

    if (
        appState.selectedSourceMode ===
        "single"
    ) {
        return `
            ${source.itemLabel}
            ${appState.selectedSourceNumber}
        `;
    }

    if (
        appState.selectedSourceMode ===
        "ordered"
    ) {
        return "הכול לפי הסדר";
    }

    return "מיקס מכולם";
}

function renderModeSelectionScreen() {
    const source =
        getSourceConfiguration(
            appState.selectedSource
        );

    appElement.innerHTML = `
        <section class="panel">

            ${createBreadcrumb([
                source.title,
                getSelectedLocationName()
            ])}

            <span class="eyebrow">
                שלב 2 מתוך 3
            </span>

            <h2>
                איזה סוג שאלות?
            </h2>

            <p class="description">
                הסשנים הקטנים מצטברים
                לסשן גדול אחד.
            </p>

            <div class="option-grid">

                ${source.availableModes.map(mode => `
                    <button
                        type="button"
                        class="option-card"
                        data-question-mode="${mode}"
                    >

                        <span class="card-icon">
                            ${
                                mode === "OPEN"
                                    ? "✍️"
                                    : mode === "MC"
                                        ? "🔘"
                                        : "🧪"
                            }
                        </span>

                        <h3>
                            ${getQuestionModeTitle(mode)}
                        </h3>

                        <p>
                            ${getModeDescription(mode)}
                        </p>

                    </button>
                `).join("")}

            </div>

        </section>
    `;

    connectHomeButtons();

    document
        .querySelectorAll("[data-question-mode]")
        .forEach(button => {
            button.addEventListener(
                "click",
                () => {
                    appState.selectedQuestionMode =
                        button.dataset.questionMode;

                    appState.currentView =
                        "settings";

                    renderCurrentView();
                }
            );
        });
}

/* Settings */

function renderSettingsScreen() {
    const source =
        getSourceConfiguration(
            appState.selectedSource
        );

    appElement.innerHTML = `
        <section class="panel">

            ${createBreadcrumb([
                source.title,
                getQuestionModeTitle(
                    appState.selectedQuestionMode
                ),
                "הגדרות"
            ])}

            <span class="eyebrow">
                שלב 3 מתוך 3
            </span>

            <h2>
                הגדרות תרגול
            </h2>

            <p class="description">
                אפשר לבחור בנפרד
                אם להציג ציון
                ואם להציג את התשובה הנכונה.
            </p>

            <div class="settings-grid">

                <div class="setting-card">

                    <label>
                        הצגת ציון
                    </label>

                    <div class="segmented-control">

                        <button
                            type="button"
                            data-setting="showScore"
                            data-value="true"
                            class="${
                                appState.settings.showScore
                                    ? "active"
                                    : ""
                            }"
                        >
                            כן
                        </button>

                        <button
                            type="button"
                            data-setting="showScore"
                            data-value="false"
                            class="${
                                !appState.settings.showScore
                                    ? "active"
                                    : ""
                            }"
                        >
                            לא
                        </button>

                    </div>

                </div>

                <div class="setting-card">

                    <label>
                        הצגת התשובה הנכונה
                    </label>

                    <div class="segmented-control">

                        <button
                            type="button"
                            data-setting="showAnswer"
                            data-value="true"
                            class="${
                                appState.settings.showAnswer
                                    ? "active"
                                    : ""
                            }"
                        >
                            כן
                        </button>

                        <button
                            type="button"
                            data-setting="showAnswer"
                            data-value="false"
                            class="${
                                !appState.settings.showAnswer
                                    ? "active"
                                    : ""
                            }"
                        >
                            לא
                        </button>

                    </div>

                </div>

            </div>

            <div class="information-box">

                <strong>
                    מבנה התרגול
                </strong>

                <p>
                    ${getModeDescription(
                        appState.selectedQuestionMode
                    )}
                </p>

            </div>

            <div class="actions">

                <button
                    id="start-session-button"
                    type="button"
                    class="button button-primary"
                >
                    התחלת התרגול
                </button>

                <button
                    id="back-to-modes-button"
                    type="button"
                    class="button button-secondary"
                >
                    חזרה
                </button>

            </div>

        </section>
    `;

    connectHomeButtons();

    document
        .querySelectorAll("[data-setting]")
        .forEach(button => {
            button.addEventListener(
                "click",
                () => {
                    const setting =
                        button.dataset.setting;

                    const value =
                        button.dataset.value ===
                        "true";

                    appState.settings[setting] =
                        value;

                    renderSettingsScreen();
                }
            );
        });

    document
        .getElementById(
            "start-session-button"
        )
        .addEventListener(
            "click",
            startSession
        );

    document
        .getElementById(
            "back-to-modes-button"
        )
        .addEventListener(
            "click",
            () => {
                appState.currentView =
                    "mode-selection";

                renderCurrentView();
            }
        );
}

/* Pool creation */

function getAllQuestionsForMix() {
    return [
        ...QUESTION_DATABASE.lectures,
        ...QUESTION_DATABASE.homework,
        ...QUESTION_DATABASE.flow,
        ...QUESTION_DATABASE.sampleExam,
        ...QUESTION_DATABASE.mix
    ];
}

function getBasePool() {
    let pool = [];

    if (
        appState.selectedSource ===
        "mix"
    ) {
        pool = getAllQuestionsForMix();
    } else {
        pool = [
            ...QUESTION_DATABASE[
                appState.selectedSource
            ]
        ];
    }

    if (
        appState.selectedSourceNumber !==
        null &&
        appState.selectedSource !==
        "sampleExam"
    ) {
        pool = pool.filter(
            question =>
                question.sourceNumber ===
                appState.selectedSourceNumber
        );
    }

    if (
        appState.selectedSourceMode ===
        "ordered"
    ) {
        pool.sort(
            (first, second) =>
                first.sourceNumber -
                    second.sourceNumber ||
                first.id.localeCompare(second.id)
        );
    } else {
        pool = shuffleArray(pool);
    }

    return pool;
}

function createQuestionPool() {
    let pool = getBasePool();

    if (
        appState.selectedQuestionMode ===
        "OPEN"
    ) {
        pool = pool.filter(
            question =>
                question.type === "OPEN"
        );
    }

    if (
        appState.selectedQuestionMode ===
        "MC"
    ) {
        pool = pool.filter(
            question =>
                question.type === "MC"
        );
    }

    if (
        appState.selectedQuestionMode ===
        "SAMPLE_EXAM"
    ) {
        pool = [
            ...QUESTION_DATABASE.sampleExam
        ];
    }

    return pool;
}

/* Session */

function startSession() {
    resetSessionState();

    appState.fullPool =
        createQuestionPool();

    appState.remainingQuestions = [
        ...appState.fullPool
    ];

    appState.sessionStartTime =
        Date.now();

    if (
        appState.remainingQuestions.length ===
        0
    ) {
        showModal(`
            <h2>
                אין שאלות במסלול הזה
            </h2>

            <p class="description">
                לא נמצאו שאלות מתאימות
                בקובצי הנתונים.
            </p>

            <div class="actions">
                <button
                    type="button"
                    class="button button-primary"
                    data-action="close-modal"
                >
                    סגירה
                </button>
            </div>
        `);

        return;
    }

    createNextBatch();
}

function takeRegularBatch(amount) {
    return appState.remainingQuestions.splice(
        0,
        amount
    );
}

function takeExamBatch() {
    const openQuestions =
        appState.remainingQuestions
            .filter(
                question =>
                    question.type === "OPEN"
            )
            .slice(
                0,
                APP_CONFIG.examStructure.open
            );

    const multipleChoiceQuestions =
        appState.remainingQuestions
            .filter(
                question =>
                    question.type === "MC"
            )
            .slice(
                0,
                APP_CONFIG.examStructure
                    .multipleChoice
            );

    if (
        openQuestions.length <
            APP_CONFIG.examStructure.open ||
        multipleChoiceQuestions.length <
            APP_CONFIG.examStructure
                .multipleChoice
    ) {
        return [];
    }

    const selectedIds =
        new Set(
            [
                ...openQuestions,
                ...multipleChoiceQuestions
            ].map(question => question.id)
        );

    appState.remainingQuestions =
        appState.remainingQuestions.filter(
            question =>
                !selectedIds.has(question.id)
        );

    return shuffleArray([
        ...openQuestions,
        ...multipleChoiceQuestions
    ]);
}

function createNextBatch() {
    appState.currentBatchNumber += 1;

    appState.currentQuestionIndex = 0;
    appState.currentBatchResults = [];

    appState.selectedAnswer = null;
    appState.openAnswer = "";
    appState.openPartAnswers = {};
    appState.openPartResults = {};
    appState.questionAnswered = false;

    if (
        appState.selectedQuestionMode ===
        "MC"
    ) {
        appState.currentBatch =
            takeRegularBatch(
                APP_CONFIG.sessionSizes
                    .multipleChoice
            );
    } else if (
        appState.selectedQuestionMode ===
        "OPEN"
    ) {
        appState.currentBatch =
            takeRegularBatch(
                APP_CONFIG.sessionSizes.open
            );
    } else {
        appState.currentBatch =
            takeExamBatch();
    }

    if (
        appState.currentBatch.length ===
        0
    ) {
        finishOverallSession();
        return;
    }

    appState.currentView = "question";

    renderCurrentView();
}

function getCurrentQuestion() {
    return appState.currentBatch[
        appState.currentQuestionIndex
    ];
}

/* Question rendering */

function renderQuestionScreen() {
    const question =
        getCurrentQuestion();

    const completedBeforeBatch =
        appState.overallResults.length;

    const currentProgress =
        completedBeforeBatch +
        appState.currentQuestionIndex;

    const progressPercentage =
        appState.fullPool.length > 0
            ? Math.round(
                currentProgress /
                appState.fullPool.length *
                100
            )
            : 0;

    const correctInBatch =
        appState.currentBatchResults.filter(
            result =>
                result.result === "correct"
        ).length;

    appElement.innerHTML = `
        <section class="panel">

            <div class="session-header">

                <div>

                    <span class="eyebrow">
                        ${getSourceTitle(
                            appState.selectedSource
                        )}
                        • סשן
                        ${appState.currentBatchNumber}
                    </span>

                    <h2>
                        ${getQuestionModeTitle(
                            appState.selectedQuestionMode
                        )}
                    </h2>

                    <div class="progress-container">

                        <div class="progress-track">
                            <div
                                class="progress-bar"
                                style="
                                    width:
                                    ${progressPercentage}%
                                "
                            ></div>
                        </div>

                        <div class="progress-text">

                            שאלה
                            ${
                                appState.currentQuestionIndex +
                                1
                            }
                            מתוך
                            ${appState.currentBatch.length}

                            בסשן הנוכחי

                            • נשארו
                            ${
                                appState.remainingQuestions
                                    .length
                            }
                            שאלות במאגר

                        </div>

                    </div>

                </div>

                ${
                    appState.settings.showScore
                        ? `
                            <div class="score-box">

                                <strong>
                                    ${correctInBatch}
                                </strong>

                                <span>
                                    נכונות בסשן
                                </span>

                            </div>
                        `
                        : ""
                }

            </div>

            <article class="question-card">

                <div class="question-tags">

                    <span class="tag">
                        ${
                            question.type === "MC"
                                ? "אמריקאית"
                                : "פתוחה"
                        }
                    </span>

                    <span class="tag">
                        ${escapeHTML(
                            question.topic || ""
                        )}
                    </span>

                </div>

                <h3 class="question-title">
                    ${escapeHTML(
                        question.question
                    )}
                </h3>

                ${
                    question.type === "MC"
                        ? renderMultipleChoiceQuestion(
                            question
                        )
                        : renderOpenQuestion(
                            question
                        )
                }

            </article>

            <div class="actions">

                <button
                    id="hard-question-button"
                    type="button"
                    class="button button-ghost"
                >
                    ☆ סימון כשאלה קשה
                </button>

                <button
                    id="finish-session-button"
                    type="button"
                    class="button button-danger"
                >
                    סיום הסשן הגדול
                </button>

            </div>

        </section>
    `;

    connectQuestionEvents(question);
}

function renderMultipleChoiceQuestion(
    question
) {
    if (!question.shuffledOptions) {
        question.shuffledOptions =
            shuffleArray(question.options);
    }

    return `
        <div class="answers-list">

            ${question.shuffledOptions.map(
                (option, index) => {

                    const isCorrect =
                        appState.questionAnswered &&
                        option === question.answer;

                    const isSelectedWrong =
                        appState.questionAnswered &&
                        option ===
                            appState.selectedAnswer &&
                        option !== question.answer;

                    let answerClass = "";

                    if (
                        appState.settings.showAnswer
                    ) {
                        if (isCorrect) {
                            answerClass = "correct";
                        } else if (
                            isSelectedWrong
                        ) {
                            answerClass = "wrong";
                        }
                    }

                    return `
                        <button
                            type="button"
                            class="
                                answer-button
                                ${answerClass}
                            "
                            data-answer="${
                                escapeHTML(option)
                            }"
                            ${
                                appState.questionAnswered
                                    ? "disabled"
                                    : ""
                            }
                        >

                            <span class="answer-letter">
                                ${
                                    String.fromCharCode(
                                        1488 + index
                                    )
                                }
                            </span>

                            <span>
                                ${escapeHTML(option)}
                            </span>

                        </button>
                    `;
                }
            ).join("")}

        </div>

        ${
            appState.questionAnswered &&
            appState.settings.showAnswer
                ? `
                    <div class="answer-feedback">

                        <strong>
                            התשובה הנכונה
                        </strong>

                        <p>
                            ${escapeHTML(
                                question.answer
                            )}
                        </p>

                        ${
                            question.explanation
                                ? `
                                    <p>
                                        ${escapeHTML(
                                            question.explanation
                                        )}
                                    </p>
                                `
                                : ""
                        }

                    </div>
                `
                : ""
        }

        ${
            appState.questionAnswered
                ? `
                    <div class="actions">

                        <button
                            id="next-question-button"
                            type="button"
                            class="button button-primary"
                        >
                            לשאלה הבאה
                        </button>

                    </div>
                `
                : ""
        }
    `;
}

function renderOpenQuestion(question) {
    const hasParts =
        question.hasParts === true &&
        Array.isArray(question.parts) &&
        question.parts.length > 0;

    if (hasParts) {
        return renderOpenQuestionWithParts(question);
    }

    return renderRegularOpenQuestion(question);
}

function renderRegularOpenQuestion(question) {
    return `
        <textarea
            id="open-answer-input"
            class="open-answer"
            placeholder="כתבי כאן את התשובה שלך..."
            ${
                appState.questionAnswered
                    ? "disabled"
                    : ""
            }
        >${escapeHTML(
            appState.openAnswer
        )}</textarea>

        ${
            !appState.questionAnswered
                ? `
                    <div class="actions">

                        <button
                            id="submit-open-answer-button"
                            type="button"
                            class="button button-primary"
                        >
                            סיימתי לענות
                        </button>

                        <button
                            id="open-dont-know-button"
                            type="button"
                            class="button button-secondary"
                        >
                            לא ידעתי
                        </button>

                    </div>
                `
                : ""
        }

        ${
            appState.questionAnswered &&
            appState.settings.showAnswer
                ? `
                    <div class="answer-feedback">

                        <strong>
                            התשובה שלך
                        </strong>

                        <p>
                            ${
                                escapeHTML(
                                    appState.openAnswer
                                ) ||
                                "לא נכתבה תשובה"
                            }
                        </p>

                        <strong>
                            התשובה המלאה
                        </strong>

                        <p>
                            ${escapeHTML(
                                question.answer
                            )}
                        </p>

                        ${
                            question.explanation
                                ? `
                                    <p>
                                        ${escapeHTML(
                                            question.explanation
                                        )}
                                    </p>
                                `
                                : ""
                        }

                    </div>
                `
                : ""
        }

        ${
            appState.questionAnswered
                ? `
                    <div class="rating-buttons">

                        <button
                            type="button"
                            class="button button-primary"
                            data-open-result="correct"
                        >
                            ידעתי
                        </button>

                        <button
                            type="button"
                            class="button button-secondary"
                            data-open-result="partial"
                        >
                            ידעתי חלקית
                        </button>

                        <button
                            type="button"
                            class="button button-danger"
                            data-open-result="dontKnow"
                        >
                            לא ידעתי
                        </button>

                    </div>
                `
                : ""
        }
    `;
}

function renderOpenQuestionWithParts(question) {
    return `
        <div class="open-parts-list">

            ${question.parts.map((part, index) => `
                <section class="open-part-card">

                    <div class="open-part-heading">
                        סעיף ${escapeHTML(
                            part.label || String(index + 1)
                        )}
                    </div>

                    <p class="open-part-question">
                        ${escapeHTML(part.question)}
                    </p>

                    <textarea
                        class="open-answer open-part-answer"
                        data-part-index="${index}"
                        placeholder="כתבי כאן את התשובה לסעיף..."
                        ${
                            appState.questionAnswered
                                ? "disabled"
                                : ""
                        }
                    >${escapeHTML(
                        appState.openPartAnswers[index] || ""
                    )}</textarea>

                    ${
                        appState.questionAnswered &&
                        appState.settings.showAnswer
                            ? `
                                <div class="answer-feedback">

                                    <strong>
                                        התשובה שלך לסעיף
                                    </strong>

                                    <p>
                                        ${
                                            escapeHTML(
                                                appState.openPartAnswers[index] || ""
                                            ) ||
                                            "לא נכתבה תשובה"
                                        }
                                    </p>

                                    <strong>
                                        התשובה המלאה לסעיף
                                    </strong>

                                    <p>
                                        ${escapeHTML(part.answer)}
                                    </p>

                                </div>
                            `
                            : ""
                    }

                    ${
                        appState.questionAnswered
                            ? `
                                <div class="rating-buttons">

                                    <button
                                        type="button"
                                        class="button button-primary"
                                        data-part-result="correct"
                                        data-part-result-index="${index}"
                                    >
                                        ידעתי
                                    </button>

                                    <button
                                        type="button"
                                        class="button button-secondary"
                                        data-part-result="partial"
                                        data-part-result-index="${index}"
                                    >
                                        ידעתי חלקית
                                    </button>

                                    <button
                                        type="button"
                                        class="button button-danger"
                                        data-part-result="dontKnow"
                                        data-part-result-index="${index}"
                                    >
                                        לא ידעתי
                                    </button>

                                </div>
                            `
                            : ""
                    }

                </section>
            `).join("")}

        </div>

        ${
            !appState.questionAnswered
                ? `
                    <div class="actions">

                        <button
                            id="submit-open-parts-button"
                            type="button"
                            class="button button-primary"
                        >
                            סיימתי לענות על כל הסעיפים
                        </button>

                        <button
                            id="open-parts-dont-know-button"
                            type="button"
                            class="button button-secondary"
                        >
                            לא ידעתי את השאלה
                        </button>

                    </div>
                `
                : `
                    <div class="actions">

                        <button
                            id="finish-open-parts-button"
                            type="button"
                            class="button button-primary"
                        >
                            לשאלה הבאה
                        </button>

                    </div>
                `
        }

        ${
            question.explanation &&
            appState.questionAnswered &&
            appState.settings.showAnswer
                ? `
                    <div class="information-box">
                        <strong>הסבר כללי</strong>
                        <p>
                            ${escapeHTML(
                                question.explanation
                            )}
                        </p>
                    </div>
                `
                : ""
        }
    `;
}

/* Question events */

function connectQuestionEvents(question) {
    if (question.type === "MC") {
        document
            .querySelectorAll("[data-answer]")
            .forEach(button => {
                button.addEventListener(
                    "click",
                    () => answerMultipleChoice(
                        question,
                        button.dataset.answer
                    )
                );
            });

        const nextButton =
            document.getElementById(
                "next-question-button"
            );

        if (nextButton) {
            nextButton.addEventListener(
                "click",
                advanceToNextQuestion
            );
        }
    } else {
        const hasParts =
            question.hasParts === true &&
            Array.isArray(question.parts) &&
            question.parts.length > 0;

        if (hasParts) {
            connectOpenPartsEvents(question);
        } else {
            connectRegularOpenQuestionEvents(question);
        }
    }

    document
        .getElementById(
            "hard-question-button"
        )
        .addEventListener(
            "click",
            () => markQuestionAsHard(
                question.id
            )
        );

    document
        .getElementById(
            "finish-session-button"
        )
        .addEventListener(
            "click",
            finishOverallSession
        );
}

function connectRegularOpenQuestionEvents(question) {
    const openInput =
        document.getElementById(
            "open-answer-input"
        );

    if (openInput) {
        openInput.addEventListener(
            "input",
            event => {
                appState.openAnswer =
                    event.target.value;
            }
        );
    }

    const submitButton =
        document.getElementById(
            "submit-open-answer-button"
        );

    if (submitButton) {
        submitButton.addEventListener(
            "click",
            () => {
                appState.openAnswer =
                    openInput.value.trim();

                appState.questionAnswered =
                    true;

                renderQuestionScreen();
            }
        );
    }

    const dontKnowButton =
        document.getElementById(
            "open-dont-know-button"
        );

    if (dontKnowButton) {
        dontKnowButton.addEventListener(
            "click",
            () => {
                appState.openAnswer = "";
                appState.questionAnswered =
                    true;

                renderQuestionScreen();
            }
        );
    }

    document
        .querySelectorAll(
            "[data-open-result]"
        )
        .forEach(button => {
            button.addEventListener(
                "click",
                () => recordOpenResult(
                    question,
                    button.dataset.openResult
                )
            );
        });
}

function connectOpenPartsEvents(question) {
    document
        .querySelectorAll(
            "[data-part-index]"
        )
        .forEach(textarea => {
            textarea.addEventListener(
                "input",
                event => {
                    const partIndex =
                        Number(
                            event.target.dataset
                                .partIndex
                        );

                    appState.openPartAnswers[
                        partIndex
                    ] = event.target.value;
                }
            );
        });

    const submitPartsButton =
        document.getElementById(
            "submit-open-parts-button"
        );

    if (submitPartsButton) {
        submitPartsButton.addEventListener(
            "click",
            () => {
                document
                    .querySelectorAll(
                        "[data-part-index]"
                    )
                    .forEach(textarea => {
                        const partIndex =
                            Number(
                                textarea.dataset
                                    .partIndex
                            );

                        appState.openPartAnswers[
                            partIndex
                        ] = textarea.value.trim();
                    });

                appState.questionAnswered =
                    true;

                renderQuestionScreen();
            }
        );
    }

    const dontKnowPartsButton =
        document.getElementById(
            "open-parts-dont-know-button"
        );

    if (dontKnowPartsButton) {
        dontKnowPartsButton.addEventListener(
            "click",
            () => {
                question.parts.forEach(
                    (_, index) => {
                        appState.openPartAnswers[
                            index
                        ] = "";

                        appState.openPartResults[
                            index
                        ] = "dontKnow";
                    }
                );

                appState.questionAnswered =
                    true;

                renderQuestionScreen();
            }
        );
    }

    document
        .querySelectorAll(
            "[data-part-result]"
        )
        .forEach(button => {
            button.addEventListener(
                "click",
                () => {
                    const partIndex =
                        Number(
                            button.dataset
                                .partResultIndex
                        );

                    appState.openPartResults[
                        partIndex
                    ] =
                        button.dataset.partResult;

                    renderQuestionScreen();
                }
            );
        });

    const finishPartsButton =
        document.getElementById(
            "finish-open-parts-button"
        );

    if (finishPartsButton) {
        finishPartsButton.addEventListener(
            "click",
            () => recordOpenPartsResult(
                question
            )
        );
    }
}

function recordOpenPartsResult(question) {
    const allPartsRated =
        question.parts.every(
            (_, index) =>
                appState.openPartResults[
                    index
                ]
        );

    if (!allPartsRated) {
        showModal(`
            <h2>
                חסר דירוג לחלק מהסעיפים
            </h2>

            <p class="description">
                יש לסמן עבור כל סעיף:
                ידעתי, ידעתי חלקית
                או לא ידעתי.
            </p>

            <div class="actions">
                <button
                    type="button"
                    class="button button-primary"
                    data-action="close-modal"
                >
                    סגירה
                </button>
            </div>
        `);

        return;
    }

    const partResults =
        question.parts.map(
            (part, index) => ({
                label:
                    part.label ||
                    String(index + 1),

                question:
                    part.question,

                correctAnswer:
                    part.answer,

                userAnswer:
                    appState.openPartAnswers[
                        index
                    ] || "",

                result:
                    appState.openPartResults[
                        index
                    ]
            })
        );

    const overallResult =
        calculateOverallOpenPartsResult(
            partResults
        );

    recordResult(
        question,
        overallResult,
        partResults
    );

    advanceToNextQuestion();
}

function calculateOverallOpenPartsResult(
    partResults
) {
    const results =
        partResults.map(
            part => part.result
        );

    if (
        results.every(
            result => result === "correct"
        )
    ) {
        return "correct";
    }

    if (
        results.every(
            result => result === "dontKnow"
        )
    ) {
        return "dontKnow";
    }

    if (
        results.some(
            result => result === "partial"
        ) ||
        results.some(
            result => result === "correct"
        )
    ) {
        return "partial";
    }

    return "dontKnow";
}

function answerMultipleChoice(
    question,
    selectedAnswer
) {
    appState.selectedAnswer =
        selectedAnswer;

    appState.questionAnswered = true;

    const result =
        selectedAnswer === question.answer
            ? "correct"
            : "wrong";

    recordResult(
        question,
        result,
        selectedAnswer
    );

    renderQuestionScreen();
}

function recordOpenResult(
    question,
    result
) {
    recordResult(
        question,
        result,
        appState.openAnswer
    );

    advanceToNextQuestion();
}

function recordResult(
    question,
    result,
    userAnswer
) {
    const resultObject = {
        questionId: question.id,

        source: question.source,
        sourceNumber:
            question.sourceNumber,

        type: question.type,

        question: question.question,
        correctAnswer: question.answer || "",
        userAnswer: userAnswer,

        hasParts:
            question.hasParts === true,

        parts:
            question.hasParts === true &&
            Array.isArray(userAnswer)
                ? userAnswer
                : [],

        result: result,

        date: new Date().toISOString()
    };

    appState.currentBatchResults.push(
        resultObject
    );

    updateQuestionStatistics(
        resultObject
    );
}

function markQuestionAsHard(questionId) {
    const isHard =
        toggleQuestionHardStatus(
            questionId
        );

    showModal(`
        <h2>
            ${
                isHard
                    ? "השאלה סומנה כקשה"
                    : "הסימון הוסר"
            }
        </h2>

        <p class="description">
            ${
                isHard
                    ? `
                        השאלה תופיע
                        ברשימת השאלות הקשות
                        בהיסטוריה.
                    `
                    : `
                        השאלה הוסרה
                        מרשימת השאלות הקשות.
                    `
            }
        </p>

        <div class="actions">
            <button
                type="button"
                class="button button-primary"
                data-action="close-modal"
            >
                סגירה
            </button>
        </div>
    `);
}

function advanceToNextQuestion() {
    appState.selectedAnswer = null;
    appState.openAnswer = "";
    appState.openPartAnswers = {};
    appState.openPartResults = {};
    appState.questionAnswered = false;

    appState.currentQuestionIndex += 1;

    if (
        appState.currentQuestionIndex >=
        appState.currentBatch.length
    ) {
        appState.overallResults.push(
            ...appState.currentBatchResults
        );

        appState.currentView =
            "batch-summary";
    }

    renderCurrentView();
}

/* Results */

function calculateResults(results) {
    return {
        total: results.length,

        correct: results.filter(
            result =>
                result.result === "correct"
        ).length,

        wrong: results.filter(
            result =>
                result.result === "wrong"
        ).length,

        partial: results.filter(
            result =>
                result.result === "partial"
        ).length,

        dontKnow: results.filter(
            result =>
                result.result === "dontKnow"
        ).length
    };
}

function canContinueToNextBatch() {
    if (
        appState.selectedQuestionMode ===
        "SAMPLE_EXAM"
    ) {
        return false;
    }

    if (
        appState.selectedQuestionMode ===
        "EXAM"
    ) {
        const openAmount =
            appState.remainingQuestions.filter(
                question =>
                    question.type === "OPEN"
            ).length;

        const multipleChoiceAmount =
            appState.remainingQuestions.filter(
                question =>
                    question.type === "MC"
            ).length;

        return (
            openAmount >=
                APP_CONFIG.examStructure.open &&
            multipleChoiceAmount >=
                APP_CONFIG.examStructure
                    .multipleChoice
        );
    }

    return (
        appState.remainingQuestions.length >
        0
    );
}

/* Batch summary */

function renderBatchSummaryScreen() {
    const results =
        calculateResults(
            appState.currentBatchResults
        );

    let continueText =
        "המשך לסשן הבא";

    if (
        appState.selectedQuestionMode ===
        "MC"
    ) {
        continueText =
            "המשך ל־10 השאלות הבאות";
    }

    if (
        appState.selectedQuestionMode ===
        "OPEN"
    ) {
        continueText =
            "המשך ל־6 השאלות הבאות";
    }

    if (
        appState.selectedQuestionMode ===
        "EXAM"
    ) {
        continueText =
            "המשך למבחן הבא";
    }

    appElement.innerHTML = `
        <section class="panel">

            <div class="summary-header">

                <span class="eyebrow">
                    סיכום סשן
                    ${appState.currentBatchNumber}
                </span>

                <h2>
                    הסשן הקטן הסתיים
                </h2>

                ${
                    appState.settings.showScore
                        ? `
                            <div class="big-score">
                                ${results.correct}/${
                                    results.total
                                }
                            </div>
                        `
                        : `
                            <div class="big-score">
                                ✓
                            </div>
                        `
                }

                <p class="description">
                    התוצאות נשמרות
                    ומצטברות לסיכום
                    הסשן הגדול.
                </p>

            </div>

            ${
                appState.settings.showScore
                    ? createSummaryGrid(results)
                    : ""
            }

            <div class="actions">

                ${
                    canContinueToNextBatch()
                        ? `
                            <button
                                id="continue-batch-button"
                                type="button"
                                class="button button-primary"
                            >
                                ${continueText}
                            </button>
                        `
                        : ""
                }

                <button
                    id="overall-summary-button"
                    type="button"
                    class="button button-secondary"
                >
                    סיכום הסשן הגדול
                </button>

                <button
                    id="repeat-batch-errors-button"
                    type="button"
                    class="button button-ghost"
                >
                    תרגול טעויות מהסשן
                </button>

                <button
                    id="batch-home-button"
                    type="button"
                    class="button button-ghost"
                >
                    חזרה לראשי
                </button>

            </div>

        </section>
    `;

    const continueButton =
        document.getElementById(
            "continue-batch-button"
        );

    if (continueButton) {
        continueButton.addEventListener(
            "click",
            createNextBatch
        );
    }

    document
        .getElementById(
            "overall-summary-button"
        )
        .addEventListener(
            "click",
            finishOverallSession
        );

    document
        .getElementById(
            "repeat-batch-errors-button"
        )
        .addEventListener(
            "click",
            repeatCurrentBatchErrors
        );

    document
        .getElementById(
            "batch-home-button"
        )
        .addEventListener(
            "click",
            () => {
                saveCurrentSession();
                goHome();
            }
        );
}

function createSummaryGrid(results) {
    return `
        <div class="summary-grid">

            <div class="summary-item">
                <strong>
                    ${results.correct}
                </strong>
                <span>
                    ידעתי / נכון
                </span>
            </div>

            <div class="summary-item">
                <strong>
                    ${results.wrong}
                </strong>
                <span>
                    שגויות
                </span>
            </div>

            <div class="summary-item">
                <strong>
                    ${results.partial}
                </strong>
                <span>
                    ידעתי חלקית
                </span>
            </div>

            <div class="summary-item">
                <strong>
                    ${results.dontKnow}
                </strong>
                <span>
                    לא ידעתי
                </span>
            </div>

        </div>
    `;
}

function repeatCurrentBatchErrors() {
    const incorrectIds =
        new Set(
            appState.currentBatchResults
                .filter(
                    result =>
                        result.result !==
                        "correct"
                )
                .map(
                    result =>
                        result.questionId
                )
        );

    const incorrectQuestions =
        appState.currentBatch.filter(
            question =>
                incorrectIds.has(
                    question.id
                )
        );

    if (
        incorrectQuestions.length === 0
    ) {
        showModal(`
            <h2>
                אין טעויות בסשן הזה
            </h2>

            <p class="description">
                כל השאלות בסשן
                סומנו כנכונות.
            </p>

            <div class="actions">
                <button
                    type="button"
                    class="button button-primary"
                    data-action="close-modal"
                >
                    סגירה
                </button>
            </div>
        `);

        return;
    }

    appState.fullPool = [
        ...incorrectQuestions
    ];

    appState.remainingQuestions = [
        ...incorrectQuestions
    ];

    appState.currentBatchNumber = 0;
    appState.overallResults = [];

    appState.sessionStartTime =
        Date.now();

    appState.sessionSaved = false;

    createNextBatch();
}

/* Overall summary */

function finishOverallSession() {
    if (
        appState.currentBatchResults.length >
            0 &&
        appState.currentView === "question"
    ) {
        appState.overallResults.push(
            ...appState.currentBatchResults
        );
    }

    saveCurrentSession();

    appState.currentView =
        "overall-summary";

    renderCurrentView();
}

function saveCurrentSession() {
    if (
        appState.sessionSaved ||
        appState.overallResults.length === 0
    ) {
        return;
    }

    const results =
        calculateResults(
            appState.overallResults
        );

    const durationSeconds =
        Math.max(
            1,
            Math.round(
                (
                    Date.now() -
                    appState.sessionStartTime
                ) / 1000
            )
        );

    addHistorySession({
        id: createId(),

        date: new Date().toISOString(),

        source:
            appState.selectedSource,

        sourceNumber:
            appState.selectedSourceNumber,

        sourceMode:
            appState.selectedSourceMode,

        questionMode:
            appState.selectedQuestionMode,

        settings: {
            ...appState.settings
        },

        batchAmount:
            appState.currentBatchNumber,

        durationSeconds:
            durationSeconds,

        resultsSummary:
            results,

        questions:
            [...appState.overallResults]
    });

    appState.sessionSaved = true;
}

function renderOverallSummaryScreen() {
    const results =
        calculateResults(
            appState.overallResults
        );

    const durationSeconds =
        Math.max(
            1,
            Math.round(
                (
                    Date.now() -
                    appState.sessionStartTime
                ) / 1000
            )
        );

    const minutes =
        Math.floor(
            durationSeconds / 60
        );

    const seconds =
        durationSeconds % 60;

    appElement.innerHTML = `
        <section class="panel">

            <div class="summary-header">

                <span class="eyebrow">
                    סיכום הסשן הגדול
                </span>

                <h2>
                    כל התרגול הסתיים
                </h2>

                ${
                    appState.settings.showScore
                        ? `
                            <div class="big-score">
                                ${results.correct}/${
                                    results.total
                                }
                            </div>
                        `
                        : `
                            <div class="big-score">
                                ✓
                            </div>
                        `
                }

                <p class="description">
                    ענית על
                    ${results.total}
                    שאלות לאורך
                    ${
                        appState.currentBatchNumber
                    }
                    סשנים קטנים.
                </p>

            </div>

            ${
                appState.settings.showScore
                    ? createSummaryGrid(results)
                    : ""
            }

            <div class="information-box">

                <strong>
                    משך התרגול
                </strong>

                <p>
                    ${minutes} דקות
                    ו־${seconds} שניות
                </p>

            </div>

            <div class="actions">

                <button
                    id="repeat-full-session-button"
                    type="button"
                    class="button button-primary"
                >
                    לעשות שוב את אותו מסלול
                </button>

                <button
                    id="repeat-all-errors-button"
                    type="button"
                    class="button button-secondary"
                >
                    תרגול כל הטעויות
                </button>

                <button
                    id="open-history-button"
                    type="button"
                    class="button button-ghost"
                >
                    פתיחת ההיסטוריה
                </button>

                <button
                    id="overall-home-button"
                    type="button"
                    class="button button-ghost"
                >
                    חזרה למסך הראשי
                </button>

            </div>

        </section>
    `;

    document
        .getElementById(
            "repeat-full-session-button"
        )
        .addEventListener(
            "click",
            startSession
        );

    document
        .getElementById(
            "repeat-all-errors-button"
        )
        .addEventListener(
            "click",
            repeatAllErrors
        );

    document
        .getElementById(
            "open-history-button"
        )
        .addEventListener(
            "click",
            () => {
                appState.currentView =
                    "history";

                renderCurrentView();
            }
        );

    document
        .getElementById(
            "overall-home-button"
        )
        .addEventListener(
            "click",
            goHome
        );
}

function repeatAllErrors() {
    const incorrectIds =
        new Set(
            appState.overallResults
                .filter(
                    result =>
                        result.result !==
                        "correct"
                )
                .map(
                    result =>
                        result.questionId
                )
        );

    const incorrectQuestions =
        appState.fullPool.filter(
            question =>
                incorrectIds.has(
                    question.id
                )
        );

    if (
        incorrectQuestions.length === 0
    ) {
        showModal(`
            <h2>
                אין שאלות לחזרה
            </h2>

            <p class="description">
                לא נשמרו טעויות
                או תשובות חלקיות.
            </p>

            <div class="actions">
                <button
                    type="button"
                    class="button button-primary"
                    data-action="close-modal"
                >
                    סגירה
                </button>
            </div>
        `);

        return;
    }

    appState.fullPool = [
        ...incorrectQuestions
    ];

    appState.remainingQuestions = [
        ...incorrectQuestions
    ];

    appState.currentBatchNumber = 0;
    appState.overallResults = [];

    appState.sessionStartTime =
        Date.now();

    appState.sessionSaved = false;

    createNextBatch();
}

/* History */

function renderHistoryScreen() {
    const history = getHistory();

    const statistics =
        getQuestionStatistics();

    const statisticsValues =
        Object.values(statistics);

    const hardQuestions =
        statisticsValues.filter(
            item => item.isHard
        );

    const didNotKnowAmount =
        statisticsValues.reduce(
            (sum, item) =>
                sum +
                item.didNotKnowCount,
            0
        );

    appElement.innerHTML = `
        <section class="panel">

            ${createBreadcrumb([
                "היסטוריה והתקדמות"
            ])}

            <span class="eyebrow">
                הזיכרון של המערכת
            </span>

            <h2>
                היסטוריה והתקדמות
            </h2>

            <div class="summary-grid">

                <div class="summary-item">
                    <strong>
                        ${history.length}
                    </strong>
                    <span>
                        סשנים גדולים
                    </span>
                </div>

                <div class="summary-item">
                    <strong>
                        ${
                            statisticsValues.length
                        }
                    </strong>
                    <span>
                        שאלות שונות
                    </span>
                </div>

                <div class="summary-item">
                    <strong>
                        ${
                            hardQuestions.length
                        }
                    </strong>
                    <span>
                        שאלות קשות
                    </span>
                </div>

                <div class="summary-item">
                    <strong>
                        ${didNotKnowAmount}
                    </strong>
                    <span>
                        פעמים שלא ידעתי
                    </span>
                </div>

            </div>

            ${
                history.length > 0
                    ? `
                        <div class="
                            history-table-container
                        ">

                            <table class="
                                history-table
                            ">

                                <thead>
                                    <tr>
                                        <th>
                                            תאריך
                                        </th>

                                        <th>
                                            מסלול
                                        </th>

                                        <th>
                                            סוג
                                        </th>

                                        <th>
                                            תוצאה
                                        </th>

                                        <th>
                                            משך
                                        </th>

                                        <th>
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>

                                    ${history.map(
                                        (
                                            session,
                                            index
                                        ) => `
                                            <tr>

                                                <td>
                                                    ${
                                                        new Date(
                                                            session.date
                                                        ).toLocaleString(
                                                            "he-IL"
                                                        )
                                                    }
                                                </td>

                                                <td>
                                                    ${
                                                        getSourceTitle(
                                                            session.source
                                                        )
                                                    }
                                                </td>

                                                <td>
                                                    ${
                                                        getQuestionModeTitle(
                                                            session.questionMode
                                                        )
                                                    }
                                                </td>

                                                <td>
                                                    ${
                                                        session.settings
                                                            .showScore
                                                            ? `
                                                                ${
                                                                    session
                                                                        .resultsSummary
                                                                        .correct
                                                                }/${
                                                                    session
                                                                        .resultsSummary
                                                                        .total
                                                                }
                                                            `
                                                            : "הציון הוסתר"
                                                    }
                                                </td>

                                                <td>
                                                    ${
                                                        Math.ceil(
                                                            session.durationSeconds /
                                                            60
                                                        )
                                                    }
                                                    דקות
                                                </td>

                                                <td>
                                                    <button
                                                        type="button"
                                                        class="
                                                            button
                                                            button-ghost
                                                        "
                                                        data-history-index="${
                                                            index
                                                        }"
                                                    >
                                                        פרטים
                                                    </button>
                                                </td>

                                            </tr>
                                        `
                                    ).join("")}

                                </tbody>

                            </table>

                        </div>
                    `
                    : `
                        <div class="empty-state">
                            עדיין אין היסטוריה.
                        </div>
                    `
            }

            <div class="actions">

                <button
                    id="history-home-button"
                    type="button"
                    class="button button-secondary"
                >
                    חזרה לראשי
                </button>

            </div>

        </section>
    `;

    connectHomeButtons();

    document
        .getElementById(
            "history-home-button"
        )
        .addEventListener(
            "click",
            goHome
        );

    document
        .querySelectorAll(
            "[data-history-index]"
        )
        .forEach(button => {
            button.addEventListener(
                "click",
                () => {
                    const session =
                        history[
                            Number(
                                button.dataset
                                    .historyIndex
                            )
                        ];

                    showHistorySession(
                        session
                    );
                }
            );
        });
}

function showHistorySession(session) {
    const results =
        session.resultsSummary;

    showModal(`
        <span class="eyebrow">
            פרטי סשן
        </span>

        <h2>
            ${getSourceTitle(
                session.source
            )}
        </h2>

        <p class="description">
            ${new Date(
                session.date
            ).toLocaleString("he-IL")}
        </p>

        ${createSummaryGrid(results)}

        <div class="information-box">

            ${session.questions
                .slice(0, 15)
                .map(
                    (question, index) => `
                        <div class="history-question-item">

                            <p>
                                <strong>
                                    ${index + 1}.
                                    ${escapeHTML(
                                        question.question
                                    )}
                                </strong>

                                <br>

                                מצב:
                                ${
                                    question.result ===
                                    "correct"
                                        ? "נכון / ידעתי"
                                        : question.result ===
                                          "partial"
                                            ? "ידעתי חלקית"
                                            : question.result ===
                                              "dontKnow"
                                                ? "לא ידעתי"
                                                : "שגוי"
                                }
                            </p>

                            ${
                                question.hasParts &&
                                Array.isArray(
                                    question.parts
                                )
                                    ? `
                                        <div class="history-parts-list">
                                            ${question.parts.map(
                                                part => `
                                                    <p>
                                                        <strong>
                                                            סעיף
                                                            ${escapeHTML(
                                                                part.label
                                                            )}
                                                        </strong>
                                                        •
                                                        ${
                                                            part.result ===
                                                            "correct"
                                                                ? "ידעתי"
                                                                : part.result ===
                                                                  "partial"
                                                                    ? "ידעתי חלקית"
                                                                    : "לא ידעתי"
                                                        }
                                                    </p>
                                                `
                                            ).join("")}
                                        </div>
                                    `
                                    : ""
                            }

                        </div>
                    `
                )
                .join("")}

            ${
                session.questions.length >
                15
                    ? `
                        <p>
                            ועוד
                            ${
                                session.questions
                                    .length - 15
                            }
                            שאלות.
                        </p>
                    `
                    : ""
            }

        </div>

        <div class="actions">

            <button
                type="button"
                class="button button-primary"
                data-action="close-modal"
            >
                סגירה
            </button>

        </div>
    `);
}

/* Header buttons */

backButton.addEventListener(
    "click",
    goBack
);



document
    .getElementById("home-button")
    .addEventListener(
        "click",
        goHome
    );

document
    .getElementById("history-button")
    .addEventListener(
        "click",
        () => {
            appState.currentView =
                "history";

            renderCurrentView();
        }
    );

document
    .getElementById("reset-button")
    .addEventListener(
        "click",
        () => {
            showModal(`
                <h2>
                    למחוק את כל ההיסטוריה?
                </h2>

                <p class="description">
                    הפעולה תמחק את הציונים,
                    הניסיונות, סטטיסטיקת השאלות
                    וסימוני השאלות הקשות.
                </p>

                <div class="actions">

                    <button
                        id="confirm-reset-button"
                        type="button"
                        class="button button-danger"
                    >
                        כן, למחוק הכול
                    </button>

                    <button
                        type="button"
                        class="button button-secondary"
                        data-action="close-modal"
                    >
                        ביטול
                    </button>

                </div>
            `);

            document
                .getElementById(
                    "confirm-reset-button"
                )
                .addEventListener(
                    "click",
                    () => {
                        clearAllSavedData();
                        closeModal();
                        goHome();
                    }
                );
        }
    );

/* Startup */

async function initializeApplication() {
    appState.currentView = "loading";

    renderCurrentView();

    try {
        await loadAllQuestions();

        appState.currentView = "home";

        renderCurrentView();
    } catch (error) {
        console.error(error);

        appElement.innerHTML = `
            <section class="panel empty-state">

                <h2>
                    לא ניתן לטעון את קובצי השאלות
                </h2>

                <p>
                    ודאי שכל קובצי ה־JSON
                    נמצאים בתיקיית data
                    ושהאתר מופעל דרך Live Server.
                </p>

                <p>
                    ${escapeHTML(
                        error.message
                    )}
                </p>

            </section>
        `;
    }
}

initializeApplication();