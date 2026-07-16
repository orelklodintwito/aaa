const STORAGE_KEYS = {
    history: "os-exam-system-history",
    questionStatistics: "os-exam-system-question-statistics"
};

function readStorage(key, fallbackValue) {
    try {
        const savedValue = localStorage.getItem(key);

        if (!savedValue) {
            return fallbackValue;
        }

        return JSON.parse(savedValue);
    } catch (error) {
        console.error("Failed reading localStorage:", error);
        return fallbackValue;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(
            key,
            JSON.stringify(value)
        );
    } catch (error) {
        console.error("Failed writing localStorage:", error);
    }
}

function getHistory() {
    return readStorage(
        STORAGE_KEYS.history,
        []
    );
}

function saveHistory(history) {
    writeStorage(
        STORAGE_KEYS.history,
        history
    );
}

function addHistorySession(session) {
    const history = getHistory();

    history.unshift(session);

    saveHistory(history);
}

function getQuestionStatistics() {
    return readStorage(
        STORAGE_KEYS.questionStatistics,
        {}
    );
}

function saveQuestionStatistics(statistics) {
    writeStorage(
        STORAGE_KEYS.questionStatistics,
        statistics
    );
}

function updateQuestionStatistics(result) {
    const statistics = getQuestionStatistics();

    const currentStatistics =
        statistics[result.questionId] || {
            questionId: result.questionId,

            timesShown: 0,

            correctCount: 0,
            wrongCount: 0,
            partialCount: 0,
            didNotKnowCount: 0,

            isHard: false,

            lastSeen: null,
            lastAnswer: ""
        };

    currentStatistics.timesShown += 1;

    if (result.result === "correct") {
        currentStatistics.correctCount += 1;
    }

    if (result.result === "wrong") {
        currentStatistics.wrongCount += 1;
    }

    if (result.result === "partial") {
        currentStatistics.partialCount += 1;
    }

    if (result.result === "dontKnow") {
        currentStatistics.didNotKnowCount += 1;
    }

    currentStatistics.lastSeen = result.date;
    currentStatistics.lastAnswer = result.userAnswer;

    statistics[result.questionId] = currentStatistics;

    saveQuestionStatistics(statistics);
}

function toggleQuestionHardStatus(questionId) {
    const statistics = getQuestionStatistics();

    const currentStatistics =
        statistics[questionId] || {
            questionId: questionId,

            timesShown: 0,

            correctCount: 0,
            wrongCount: 0,
            partialCount: 0,
            didNotKnowCount: 0,

            isHard: false,

            lastSeen: null,
            lastAnswer: ""
        };

    currentStatistics.isHard =
        !currentStatistics.isHard;

    statistics[questionId] =
        currentStatistics;

    saveQuestionStatistics(statistics);

    return currentStatistics.isHard;
}

function clearAllSavedData() {
    localStorage.removeItem(
        STORAGE_KEYS.history
    );

    localStorage.removeItem(
        STORAGE_KEYS.questionStatistics
    );
}