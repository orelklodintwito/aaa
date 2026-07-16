const QUESTION_DATABASE = {
    lectures: [],
    homework: [],
    flow: [],
    sampleExam: [],
    mix: []
};

function extractMultipleChoiceData(question) {
    if (question.type !== "MCQ" && question.type !== "MC") {
        return {
            ...question
        };
    }

    const fullText = String(
        question.question || ""
    ).trim();

    const optionPattern =
        /(?:^|\n)\s*([אבגד])\.\s*([\s\S]*?)(?=\n\s*[אבגד]\.\s*|$)/g;

    const options = [];
    let match;

    while (
        (
            match =
                optionPattern.exec(fullText)
        ) !== null
    ) {
        options.push(
            `${match[1]}. ${match[2].trim()}`
        );
    }

    const questionOnly =
        fullText
            .split(
                /\n\s*א\.\s*/
            )[0]
            .trim();

    return {
        ...question,
        type: "MC",
        question: questionOnly,
        options: options
    };
}

function normalizeQuestions(questions) {
    return questions.map(
        extractMultipleChoiceData
    );
}

async function loadJSONFile(path) {
    const response = await fetch(path);

    if (!response.ok) {
        throw new Error(
            `לא ניתן לטעון את הקובץ: ${path}`
        );
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
        throw new Error(
            `הקובץ ${path} חייב להכיל מערך שאלות`
        );
    }

    return normalizeQuestions(data);
}

async function loadLectureQuestions() {
    const files = [];

    for (
        let lecture = 1;
        lecture <= 10;
        lecture += 1
    ) {
        files.push(
            loadJSONFile(
                `data/lectures/lecture-${lecture}.json`
            )
        );
    }

    const lectureFiles =
        await Promise.all(files);

    QUESTION_DATABASE.lectures =
        lectureFiles.flat();
}

async function loadHomeworkQuestions() {
    const files = [];

    for (
        let homework = 1;
        homework <= 5;
        homework += 1
    ) {
        files.push(
            loadJSONFile(
                `data/homework/homework-${homework}.json`
            )
        );
    }

    const homeworkFiles =
        await Promise.all(files);

    QUESTION_DATABASE.homework =
        homeworkFiles.flat();
}

async function loadFlowQuestions() {
    const files = [];

    for (
        let flow = 1;
        flow <= 10;
        flow += 1
    ) {
        files.push(
            loadJSONFile(
                `data/flow/flow-${flow}.json`
            )
        );
    }

    const flowFiles =
        await Promise.all(files);

    QUESTION_DATABASE.flow =
        flowFiles.flat();
}

async function loadSampleExamQuestions() {
    QUESTION_DATABASE.sampleExam =
        await loadJSONFile(
            "data/sample-exam.json"
        );
}

async function loadMixQuestions() {
    QUESTION_DATABASE.mix =
        await loadJSONFile(
            "data/mix.json"
        );
}

async function loadAllQuestions() {
    await Promise.all([
        loadLectureQuestions(),
        loadHomeworkQuestions(),
        loadFlowQuestions(),
        loadSampleExamQuestions(),
        loadMixQuestions()
    ]);
}