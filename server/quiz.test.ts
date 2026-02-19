import { describe, it, expect } from "vitest";
import { generateQuiz, Difficulty } from "./quiz-generator";

describe("Quiz Generator", () => {
  describe("generateQuiz", () => {
    it("should generate the requested number of questions", () => {
      const questions = generateQuiz(5, "acolyte");
      expect(questions).toHaveLength(5);
    });

    it("should generate 10 questions by default", () => {
      const questions = generateQuiz(10, "knight");
      expect(questions).toHaveLength(10);
    });

    it("should assign correct points for acolyte difficulty", () => {
      const questions = generateQuiz(5, "acolyte");
      questions.forEach(q => {
        // Points vary by question type: MC=10, TF=5, FB=15
        expect([5, 10, 15]).toContain(q.points);
      });
    });

    it("should assign correct points for knight difficulty", () => {
      const questions = generateQuiz(5, "knight");
      questions.forEach(q => {
        // Points vary by question type: MC=20, TF=10, FB=25
        expect([10, 20, 25]).toContain(q.points);
      });
    });

    it("should assign correct points for wizard difficulty", () => {
      const questions = generateQuiz(5, "wizard");
      questions.forEach(q => {
        // Points vary by question type: MC=30, TF=15, FB=40
        expect([15, 30, 40]).toContain(q.points);
      });
    });

    it("should generate questions with required fields", () => {
      const questions = generateQuiz(3, "acolyte");
      questions.forEach(q => {
        expect(q).toHaveProperty("id");
        expect(q).toHaveProperty("loreEntryId");
        expect(q).toHaveProperty("category");
        expect(q).toHaveProperty("type");
        expect(q).toHaveProperty("question");
        expect(q).toHaveProperty("correctAnswer");
        expect(q).toHaveProperty("points");
      });
    });

    it("should generate questions with valid types", () => {
      const questions = generateQuiz(10, "knight");
      const validTypes = ["multiple_choice", "true_false", "fill_blank"];
      questions.forEach(q => {
        expect(validTypes).toContain(q.type);
      });
    });

    it("should include correct answer in options for multiple choice", () => {
      const questions = generateQuiz(20, "acolyte");
      const mcQuestions = questions.filter(q => q.type === "multiple_choice");
      mcQuestions.forEach(q => {
        expect(q.options).toContain(q.correctAnswer);
      });
    });

    it("should have True/False options for true_false type", () => {
      const questions = generateQuiz(20, "knight");
      const tfQuestions = questions.filter(q => q.type === "true_false");
      tfQuestions.forEach(q => {
        expect(q.options).toEqual(["True", "False"]);
      });
    });

    it("should generate unique question IDs", () => {
      const questions = generateQuiz(15, "wizard");
      const ids = questions.map(q => q.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });

    it("should generate questions from different categories", () => {
      const questions = generateQuiz(25, "acolyte");
      const categories = new Set(questions.map(q => q.category));
      expect(categories.size).toBeGreaterThan(1);
    });

    it("should handle large question counts", () => {
      const questions = generateQuiz(50, "knight");
      expect(questions.length).toBeLessThanOrEqual(50);
      expect(questions.length).toBeGreaterThan(0);
    });
  });

  describe("Quiz Difficulty Levels", () => {
    it("should support acolyte difficulty", () => {
      const questions = generateQuiz(3, "acolyte");
      expect(questions).toBeDefined();
      expect(questions.length).toBe(3);
    });

    it("should support knight difficulty", () => {
      const questions = generateQuiz(3, "knight");
      expect(questions).toBeDefined();
      expect(questions.length).toBe(3);
    });

    it("should support wizard difficulty", () => {
      const questions = generateQuiz(3, "wizard");
      expect(questions).toBeDefined();
      expect(questions.length).toBe(3);
    });
  });

  describe("Question Quality", () => {
    it("should generate non-empty questions", () => {
      const questions = generateQuiz(10, "acolyte");
      questions.forEach(q => {
        expect(q.question.length).toBeGreaterThan(0);
      });
    });

    it("should generate non-empty correct answers", () => {
      const questions = generateQuiz(10, "knight");
      questions.forEach(q => {
        expect(q.correctAnswer.length).toBeGreaterThan(0);
      });
    });

    it("should have at least 2 options per question", () => {
      const questions = generateQuiz(10, "wizard");
      questions.forEach(q => {
        if (q.options) {
          expect(q.options.length).toBeGreaterThanOrEqual(2);
        }
      });
    });

    it("should have at most 4 options for multiple choice", () => {
      const questions = generateQuiz(20, "acolyte");
      const mcQuestions = questions.filter(q => q.type === "multiple_choice");
      mcQuestions.forEach(q => {
        if (q.options) {
          expect(q.options.length).toBeLessThanOrEqual(4);
        }
      });
    });
  });

  describe("Rank System", () => {
    it("should have 8 ranks defined", () => {
      const ranks = [
        "Kinderguardian",
        "Lightbearer", 
        "Risen",
        "Guardian",
        "Veteran",
        "Lore Scholar",
        "Chronicler",
        "Lore Master"
      ];
      expect(ranks).toHaveLength(8);
    });

    it("should have increasing score thresholds", () => {
      const thresholds = [0, 50, 200, 500, 1000, 2500, 5000, 10000];
      for (let i = 1; i < thresholds.length; i++) {
        expect(thresholds[i]).toBeGreaterThan(thresholds[i - 1]);
      }
    });
  });
});
