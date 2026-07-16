const APP_CONFIG = {
    sessionSizes: {
        multipleChoice: 10,
        open: 6
    },

    examStructure: {
        open: 4,
        multipleChoice: 10
    },

    sources: {
        lectures: {
            title: "שאלות מההרצאות",
            description:
                "הרצאות 1–10, כל ההרצאות לפי הסדר או מיקס מכל ההרצאות.",

            icon: "📘",
            itemLabel: "הרצאה",
            amount: 10,

            availableModes: [
                "OPEN",
                "MC",
                "EXAM"
            ]
        },

        homework: {
            title: "שאלות משיעורי הבית",
            description:
                "שיעורי בית 1–5. כל השאלות משיעורי הבית הן שאלות פתוחות.",

            icon: "📝",
            itemLabel: "שיעורי בית",
            amount: 5,

            availableModes: [
                "OPEN"
            ]
        },

        sampleExam: {
            title: "מבחן לדוגמה",
            description:
                "שאלות פתוחות, שאלות אמריקאיות או המבחן המלא.",

            icon: "⏱️",
            itemLabel: "מבחן",
            amount: 1,

            availableModes: [
                "OPEN",
                "MC",
                "SAMPLE_EXAM"
            ]
        },

        flow: {
            title: "שאלות לפי Flow הקורס",
            description:
                "Flow לפי הרצאות 1–10, הכול לפי הסדר או מיקס.",

            icon: "🧭",
            itemLabel: "Flow הרצאה",
            amount: 10,

            availableModes: [
                "OPEN",
                "MC",
                "EXAM"
            ]
        },

        mix: {
            title: "מיקס מכל החומר",
            description:
                "שילוב שאלות מההרצאות, שיעורי הבית, ה־Flow והמבחן לדוגמה.",

            icon: "🎛️",
            itemLabel: "מיקס",
            amount: 1,

            availableModes: [
                "OPEN",
                "MC",
                "EXAM"
            ]
        }
    }
};

const QUESTION_TYPE_NAMES = {
    OPEN: "שאלות פתוחות",
    MC: "שאלות אמריקאיות",
    EXAM: "מבנה מבחן",
    SAMPLE_EXAM: "מבחן מלא"
};